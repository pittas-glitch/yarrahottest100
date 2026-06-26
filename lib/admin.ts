import { requireUser } from "@/lib/auth";

export async function requireAdmin() {
  const user = await requireUser();

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

  if (user.role !== "ADMIN") {
    throw new Error("Forbidden");
  }

  if (adminEmail && user.email.toLowerCase() !== adminEmail) {
    throw new Error("Forbidden");
  }

  return user;
}