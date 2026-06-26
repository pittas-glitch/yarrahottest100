import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

type AddArtistBody = {
  name?: unknown;
  songs?: unknown;
};

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const body = (await req.json()) as AddArtistBody;

    const name = String(body.name || "").trim();

    const rawSongs: unknown[] = Array.isArray(body.songs) ? body.songs : [];

    const songs: string[] = rawSongs
      .map((song: unknown) => String(song || "").trim())
      .filter((song: string) => song.length > 0);

    if (!name) {
      return NextResponse.json(
        { error: "Artist name is required." },
        { status: 400 }
      );
    }

    if (songs.length === 0) {
      return NextResponse.json(
        { error: "Add at least one initial song." },
        { status: 400 }
      );
    }

    const uniqueSongs: string[] = Array.from(
      new Map<string, string>(
        songs.map((song: string) => [song.toLowerCase(), song])
      ).values()
    );

    const artist = await prisma.artist.upsert({
      where: {
        name,
      },
      update: {},
      create: {
        name,
      },
    });

    const existingSongs = await prisma.song.findMany({
      where: {
        artistId: artist.id,
        title: {
          in: uniqueSongs,
        },
      },
      select: {
        title: true,
      },
    });

    const existingSongSet = new Set<string>(
      existingSongs.map((existingSong: { title: string }) =>
        existingSong.title.toLowerCase()
      )
    );

    const songsToCreate: string[] = uniqueSongs.filter((song: string) => {
      return !existingSongSet.has(song.toLowerCase());
    });

    if (songsToCreate.length > 0) {
      await prisma.song.createMany({
        data: songsToCreate.map((title: string) => ({
          title,
          artistId: artist.id,
          userAdded: false,
        })),
        skipDuplicates: true,
      });
    }

    return NextResponse.json({
      artist,
      addedSongs: songsToCreate.length,
      skippedSongs: uniqueSongs.length - songsToCreate.length,
      message:
        songsToCreate.length > 0
          ? `${artist.name} saved with ${songsToCreate.length} new song${
              songsToCreate.length === 1 ? "" : "s"
            }.`
          : `${artist.name} already had those songs.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }
}