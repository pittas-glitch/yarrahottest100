import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

type SongScoreBucket = {
  songId: string;
  songTitle: string;
  artistId: string;
  artistName: string;
  ratings: number[];
  ratingPoints: number;
};

type ArtistUserContribution = {
  sum: number;
  count: number;
};

function averageBonus(average: number) {
  if (average <= 6) return -8;
  if (average <= 7) return -4;
  if (average <= 8) return 0;
  if (average <= 9) return 3;
  return 5;
}

function roundScore(value: number) {
  return Math.round(value * 100) / 100;
}

export async function GET() {
  try {
    await requireAdmin();

    const votes = await prisma.vote.findMany({
      select: {
        userId: true,
        rating: true,
        song: {
          select: {
            id: true,
            title: true,
            artistId: true,
            artist: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    const songBuckets = new Map<string, SongScoreBucket>();

    const artistUserTotals = new Map<
      string,
      Map<string, ArtistUserContribution>
    >();

    const artistNames = new Map<string, string>();

    for (const vote of votes) {
      const artistId = vote.song.artist.id;
      const artistName = vote.song.artist.name;
      const songId = vote.song.id;

      artistNames.set(artistId, artistName);

      const existingSongBucket = songBuckets.get(songId);

      if (existingSongBucket) {
        existingSongBucket.ratings.push(vote.rating);
        existingSongBucket.ratingPoints += vote.rating;
      } else {
        songBuckets.set(songId, {
          songId,
          songTitle: vote.song.title,
          artistId,
          artistName,
          ratings: [vote.rating],
          ratingPoints: vote.rating,
        });
      }

      let userTotalsForArtist = artistUserTotals.get(artistId);

      if (!userTotalsForArtist) {
        userTotalsForArtist = new Map<string, ArtistUserContribution>();
        artistUserTotals.set(artistId, userTotalsForArtist);
      }

      const existingUserContribution = userTotalsForArtist.get(vote.userId);

      if (existingUserContribution) {
        existingUserContribution.sum += vote.rating;
        existingUserContribution.count += 1;
      } else {
        userTotalsForArtist.set(vote.userId, {
          sum: vote.rating,
          count: 1,
        });
      }
    }

    const artistScoreMap = new Map<string, number>();

    for (const [artistId, userTotalsForArtist] of artistUserTotals.entries()) {
      let artistScore = 0;

      for (const contribution of userTotalsForArtist.values()) {
        const cappedContribution =
          contribution.count > 2
            ? Math.min(contribution.sum, 20)
            : contribution.sum;

        artistScore += cappedContribution;
      }

      artistScoreMap.set(artistId, artistScore);
    }

    const rawResults = Array.from(songBuckets.values()).map((bucket) => {
      const voteCount = bucket.ratings.length;
      const averageRating =
        voteCount === 0 ? 0 : bucket.ratingPoints / voteCount;

      const artistScore = artistScoreMap.get(bucket.artistId) || 0;

      const averageComponent = averageRating * 1.5;
      const voteComponent = voteCount * 0.2;
      const artistComponent = artistScore * 0.05;
      const bonus = averageBonus(averageRating);

      const overallScore =
        averageComponent * voteComponent + artistComponent + bonus;

      return {
        songId: bucket.songId,
        songTitle: bucket.songTitle,
        artistId: bucket.artistId,
        artistName: bucket.artistName,
        voteCount,
        averageRating,
        ratingPoints: bucket.ratingPoints,
        artistScore,
        averageComponent,
        voteComponent,
        artistComponent,
        averageBonus: bonus,
        overallScore,
      };
    });

    rawResults.sort((a, b) => {
      if (b.overallScore !== a.overallScore) {
        return b.overallScore - a.overallScore;
      }

      if (b.averageRating !== a.averageRating) {
        return b.averageRating - a.averageRating;
      }

      if (b.voteCount !== a.voteCount) {
        return b.voteCount - a.voteCount;
      }

      return `${a.artistName} ${a.songTitle}`.localeCompare(
        `${b.artistName} ${b.songTitle}`
      );
    });

    const results = rawResults.map((row, index) => ({
      rank: index + 1,
      songId: row.songId,
      songTitle: row.songTitle,
      artistId: row.artistId,
      artistName: row.artistName,
      voteCount: row.voteCount,
      averageRating: roundScore(row.averageRating),
      ratingPoints: roundScore(row.ratingPoints),
      artistScore: roundScore(row.artistScore),
      averageComponent: roundScore(row.averageComponent),
      voteComponent: roundScore(row.voteComponent),
      artistComponent: roundScore(row.artistComponent),
      averageBonus: row.averageBonus,
      overallScore: roundScore(row.overallScore),
    }));

    const artistScores = Array.from(artistScoreMap.entries())
      .map(([artistId, artistScore]) => ({
        artistId,
        artistName: artistNames.get(artistId) || "Unknown artist",
        artistScore: roundScore(artistScore),
      }))
      .sort((a, b) => b.artistScore - a.artistScore);

    return NextResponse.json({
      generatedAt: new Date().toISOString(),
      totalSongsWithVotes: results.length,
      totalArtistsWithVotes: artistScores.length,
      results,
      artistScores,
      scoring: {
        averageMultiplier: 1.5,
        voteMultiplier: 0.2,
        artistMultiplier: 0.05,
        artistScoreRule:
          "Artist Score is the sum of each user's ratings for that artist, capped at 20 per user if they rated more than 2 songs.",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Admin access required." },
      { status: 403 }
    );
  }
}