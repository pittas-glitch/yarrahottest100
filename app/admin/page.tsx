"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type UserSummary = {
  id: string;
  email: string;
  displayName: string;
  role: "USER" | "ADMIN";
  createdAt: string;
  completed: number;
  incomplete: number;
  totalArtists: number;
  percentComplete: number;
};

type SummaryResponse = {
  totalArtists: number;
  users: UserSummary[];
};

type ResultRow = {
  rank: number;
  songId: string;
  songTitle: string;
  artistId: string;
  artistName: string;
  voteCount: number;
  averageRating: number;
  ratingPoints: number;
  artistScore: number;
  averageComponent: number;
  voteComponent: number;
  artistComponent: number;
  averageBonus: number;
  overallScore: number;
};

type ResultsResponse = {
  generatedAt: string;
  totalSongsWithVotes: number;
  totalArtistsWithVotes: number;
  results: ResultRow[];
  artistScores: {
    artistId: string;
    artistName: string;
    artistScore: number;
  }[];
};

export default function AdminPage() {
  const [artistName, setArtistName] = useState("");
  const [songsText, setSongsText] = useState("");

  const [summary, setSummary] = useState<SummaryResponse | null>(null);
  const [results, setResults] = useState<ResultsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [savingArtist, setSavingArtist] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadSummary() {
    const res = await fetch("/api/admin/users-summary");
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not load admin summary.");
      setSummary(null);
      return;
    }

    setSummary(data);
  }

  async function loadResults() {
    const res = await fetch("/api/admin/results");
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not load results.");
      setResults(null);
      return;
    }

    setResults(data);
  }

  async function loadAdminData() {
    setLoading(true);
    setError("");

    await Promise.all([loadSummary(), loadResults()]);

    setLoading(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  const sortedUsers = useMemo(() => {
    return [...(summary?.users || [])].sort((a, b) => {
      if (a.percentComplete !== b.percentComplete) {
        return b.percentComplete - a.percentComplete;
      }

      return a.displayName.localeCompare(b.displayName);
    });
  }, [summary]);

  const topResults = results?.results.slice(0, 20) || [];
  const topArtistScores = results?.artistScores.slice(0, 10) || [];

  async function addArtist(e: React.FormEvent) {
    e.preventDefault();

    setSavingArtist(true);
    setMessage("");
    setError("");

    const songs = songsText
      .split("\n")
      .map((song) => song.trim())
      .filter(Boolean);

    const res = await fetch("/api/admin/artists", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: artistName.trim(),
        songs,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setError(data.error || "Could not add artist.");
      setSavingArtist(false);
      return;
    }

    setMessage(data.message || "Artist saved.");
    setArtistName("");
    setSongsText("");
    setSavingArtist(false);

    await loadAdminData();
  }

  return (
    <main className="admin-page">
      <div className="admin-shell">
        <header className="admin-top">
          <div>
            <p className="admin-kicker">Private admin</p>
            <h1 className="admin-title">Yarra Control Room</h1>
          </div>

          <Link href="/dashboard" className="admin-back">
            Dashboard
          </Link>
        </header>

        {error && <p className="admin-error">{error}</p>}
        {message && <p className="admin-message">{message}</p>}

        <section className="admin-hero">
          <div>
            <p className="admin-hero-kicker">Voting overview</p>
            <h2>
              {summary ? summary.totalArtists : "—"} artists in the countdown.
            </h2>
            <p>
              Add artists, seed their starting song list, track voting progress,
              and preview the current hidden results.
            </p>
          </div>

          <div className="admin-hero-stat">
            <strong>{summary?.users.length || 0}</strong>
            <span>registered voters</span>
          </div>
        </section>

        <form onSubmit={addArtist} className="admin-panel">
          <p className="admin-section-kicker">Add artist</p>
          <h2 className="admin-section-title">New artist + starting songs</h2>

          <label className="field">
            Artist name
            <input
              className="input"
              value={artistName}
              onChange={(e) => setArtistName(e.target.value)}
              placeholder="Example: The Killers"
            />
          </label>

          <label className="field">
            Initial songs
            <textarea
              className="textarea"
              value={songsText}
              onChange={(e) => setSongsText(e.target.value)}
              placeholder={`Mr. Brightside\nSomebody Told Me\nWhen You Were Young`}
              rows={8}
            />
          </label>

          <p className="admin-help">
            Add one song per line. If the artist already exists, only missing
            songs will be added.
          </p>

          <button className="primary-button" disabled={savingArtist}>
            {savingArtist ? "Saving..." : "Save artist"}
          </button>
        </form>

        <section className="admin-panel">
          <div className="admin-section-head">
            <div>
              <p className="admin-section-kicker">Current results</p>
              <h2 className="admin-section-title">Hidden leaderboard preview</h2>
            </div>

            <button onClick={loadAdminData} className="admin-refresh">
              Refresh
            </button>
          </div>

          {loading && <p className="admin-loading">Loading results...</p>}

          {!loading && results && (
            <>
              <div className="admin-score-explainer">
                <p>
                  <strong>Artist Score rule:</strong> each voter contributes the
                  sum of their song ratings for that artist. If they rated more
                  than 2 songs, their contribution is capped at 20.
                </p>
              </div>

              <div className="admin-result-summary">
                <div>
                  <strong>{results.totalSongsWithVotes}</strong>
                  <span>songs with votes</span>
                </div>

                <div>
                  <strong>{results.totalArtistsWithVotes}</strong>
                  <span>artists with votes</span>
                </div>
              </div>

              <div className="admin-result-list">
                {topResults.map((row) => (
                  <article key={row.songId} className="admin-result-card">
                    <div className="admin-result-rank">#{row.rank}</div>

                    <div className="admin-result-main">
                      <h3>{row.songTitle}</h3>
                      <p>{row.artistName}</p>

                      <div className="admin-result-metrics">
                        <span>{row.overallScore} score</span>
                        <span>{row.voteCount} votes</span>
                        <span>{row.averageRating}/10 avg</span>
                        <span>{row.artistScore} artist score</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="admin-panel">
          <div className="admin-section-head">
            <div>
              <p className="admin-section-kicker">Artist scores</p>
              <h2 className="admin-section-title">Top artist strength</h2>
            </div>
          </div>

          <div className="admin-artist-score-list">
            {topArtistScores.map((artist, index) => (
              <article key={artist.artistId} className="admin-artist-score-card">
                <span>#{index + 1}</span>
                <strong>{artist.artistName}</strong>
                <em>{artist.artistScore}</em>
              </article>
            ))}
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-section-head">
            <div>
              <p className="admin-section-kicker">User progress</p>
              <h2 className="admin-section-title">Who has done what?</h2>
            </div>

            <button onClick={loadAdminData} className="admin-refresh">
              Refresh
            </button>
          </div>

          {loading && <p className="admin-loading">Loading summary...</p>}

          {!loading && sortedUsers.length === 0 && (
            <p className="admin-loading">No users yet.</p>
          )}

          <div className="admin-user-list">
            {sortedUsers.map((user) => (
              <article key={user.id} className="admin-user-card">
                <div className="admin-user-top">
                  <div>
                    <h3>{user.displayName}</h3>
                    <p>{user.email}</p>
                  </div>

                  <span
                    className={
                      user.role === "ADMIN"
                        ? "admin-role admin-role-admin"
                        : "admin-role"
                    }
                  >
                    {user.role}
                  </span>
                </div>

                <div className="admin-progress-bar">
                  <div
                    style={{ width: `${user.percentComplete}%` }}
                    className="admin-progress-fill"
                  />
                </div>

                <div className="admin-user-stats">
                  <div>
                    <strong>{user.completed}</strong>
                    <span>complete</span>
                  </div>

                  <div>
                    <strong>{user.incomplete}</strong>
                    <span>incomplete</span>
                  </div>

                  <div>
                    <strong>{user.percentComplete}%</strong>
                    <span>done</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}