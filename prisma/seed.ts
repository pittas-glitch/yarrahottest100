import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import seedData from "./seed-data.json";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is missing from .env");
}

const adapter = new PrismaPg({ connectionString });

const prisma = new PrismaClient({
  adapter,
});

type SeedArtist = {
  name: string;
  songs: string[];
};

async function main() {
  const artists = seedData as SeedArtist[];

  console.log("Starting seed...");
  console.log(`Found ${artists.length} artists to seed.`);

  for (const item of artists) {
    const artist = await prisma.artist.upsert({
      where: {
        name: item.name,
      },
      update: {},
      create: {
        name: item.name,
      },
    });

    for (const title of item.songs) {
      await prisma.song.upsert({
        where: {
          artistId_title: {
            artistId: artist.id,
            title,
          },
        },
        update: {},
        create: {
          artistId: artist.id,
          title,
          userAdded: false,
        },
      });
    }

    console.log(`Seeded: ${item.name}`);
  }

  console.log(`Done. Seeded ${artists.length} artists.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:");
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });