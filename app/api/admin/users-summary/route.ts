import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

export async function GET() {
  try {
    await requireAdmin();

    const [totalArtists, users] = await Promise.all([
      prisma.artist.count(),
      prisma.user.findMany({
        orderBy: {
          displayName: "asc",
        },
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          createdAt: true,
          _count: {
            select: {
              submissions: true,
            },
          },
        },
      }),
    ]);

    const summary = users.map((user) => {
      const completed = user._count.submissions;
      const incomplete = Math.max(0, totalArtists - completed);
      const percentComplete =
        totalArtists === 0 ? 0 : Math.round((completed / totalArtists) * 100);

      return {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        createdAt: user.createdAt,
        completed,
        incomplete,
        totalArtists,
        percentComplete,
      };
    });

    return NextResponse.json({
      totalArtists,
      users: summary,
    });
  } catch {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }
}