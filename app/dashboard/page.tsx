"use client";

import { useEffect, useMemo, useState } from "react";

type User = {
  id: string;
  email: string;
  displayName: string;
  role: "USER" | "ADMIN";
};

type ArtistSummary = {
  id: string;
  name: string;
  songCount: number;
  completed: boolean;
};

type Song = {
  id: string;
  title: string;
  userAdded: boolean;
};

type ArtistDetail = {
  id: string;
  name: string;
  songs: Song[];
  submission: null | {
    lovesArtist: boolean;
    completedAt: string;
  };
  votes: {
    songId: string;
    rating: number;
  }[];
};

type DraftVote = {
  songId?: string;
  otherTitle?: string;
  rating: number;
};

const LOCK_ISO =
  process.env.NEXT_PUBLIC_VOTING_LOCK_ISO || "2026-12-20T21:00:00+11:00";

const PAGE_SIZE = 20;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function getInitials(name: string) {
  return name
    .split(/[\s&+]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function Countdown() {
  const [now, setNow] = useState(Date.now());
  const lockTime = new Date(LOCK_ISO).getTime();
  const ms = Math.max(0, lockTime - now);
  const locked = ms <= 0;

  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (locked) {
    return (
      <section className="countdown-card">
        <div className="countdown-content">
          <div className="lock-icon">🔒</div>
          <h2 className="lock-title">Voting Complete</h2>
          <p className="lock-copy">The countdown has ended. The vault is sealed.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="countdown-card">
      <div className="countdown-content">
        <p className="countdown-kicker">Voting closes in</p>

        <div className="countdown-time">
          {days}:{pad(hours)}:{pad(minutes)}:{pad(seconds)}
        </div>

        <div className="countdown-labels">
          <span>Days</span>
          <span>Hours</span>
          <span>Mins</span>
          <span>Secs</span>
        </div>

        <p className="countdown-date">20 Dec 2026 · 9pm Melbourne time</p>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");

  const [artists, setArtists] = useState<ArtistSummary[]>([]);
  const [tab, setTab] = useState<"incomplete" | "complete">("incomplete");
  const [page, setPage] = useState(1);

  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ArtistDetail | null>(null);
  const [lovesArtist, setLovesArtist] = useState(false);
  const [draftVotes, setDraftVotes] = useState<DraftVote[]>([{ rating: 10 }]);
  const [message, setMessage] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  async function loadMe() {
    const res = await fetch("/api/me");

    if (res.ok) {
      const data = await res.json();
      setUser(data.user);
    }
  }

  async function loadArtists() {
    const res = await fetch("/api/artists");

    if (res.ok) {
      const data = await res.json();
      setArtists(data.artists);
    }
  }

  useEffect(() => {
    loadMe();
  }, []);

  useEffect(() => {
    if (user) {
      loadArtists();
    }
  }, [user]);

  useEffect(() => {
    setPage(1);
  }, [tab]);

  useEffect(() => {
  if (!toast) return;

  const id = setTimeout(() => {
    setToast(null);
  }, 3600);

  return () => clearTimeout(id);
}, [toast]);

  async function authSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");

    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";

    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        displayName,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      setMessage(data.error || "Something went wrong.");
      return;
    }

    setUser(data.user);
  }

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    setUser(null);
    setArtists([]);
    setSelectedArtistId(null);
    setDetail(null);
  }

  async function openArtist(id: string) {
    setSelectedArtistId(id);
    setMessage("");

    const res = await fetch(`/api/artists/${id}`);
    const data = await res.json();

    setDetail(data.artist);
    setLovesArtist(Boolean(data.artist.submission?.lovesArtist));

    const existing = data.artist.votes.map(
      (v: { songId: string; rating: number }) => ({
        songId: v.songId,
        rating: v.rating,
      })
    );

    setDraftVotes(existing.length ? existing : [{ rating: 10 }]);
  }

  const completeCount = artists.filter((a) => a.completed).length;
  const progress = artists.length
    ? Math.round((completeCount / artists.length) * 100)
    : 0;

  const visibleArtists = useMemo(
    () => artists.filter((a) => (tab === "complete" ? a.completed : !a.completed)),
    [artists, tab]
  );

  const pageCount = Math.max(1, Math.ceil(visibleArtists.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, visibleArtists.length);
  const pagedArtists = visibleArtists.slice(startIndex, endIndex);

  const maxVotes = lovesArtist ? 5 : 2;

  function updateDraft(index: number, patch: Partial<DraftVote>) {
    setDraftVotes((current) =>
      current.map((v, i) => (i === index ? { ...v, ...patch } : v))
    );
  }

  function addVoteRow() {
    if (draftVotes.length < maxVotes) {
      setDraftVotes((v) => [...v, { rating: 10 }]);
    }
  }

  function removeVoteRow(index: number) {
    setDraftVotes((v) => v.filter((_, i) => i !== index));
  }

async function submitArtist(skip = false) {
  if (!detail) return;

  const submittedArtistName = detail.name;

  setMessage("");

  const votes = skip
    ? []
    : draftVotes
        .map((v) => ({
          songId: v.songId,
          otherTitle: v.otherTitle?.trim(),
          rating: Number(v.rating),
        }))
        .filter((v) => v.songId || v.otherTitle);

  const res = await fetch(`/api/artists/${detail.id}/submit`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      lovesArtist,
      votes,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    setMessage(data.error || "Could not save votes.");
    return;
  }

  await loadArtists();

  setSelectedArtistId(null);
  setDetail(null);
  setMessage("");
  setToast(`${submittedArtistName} submitted. Thanks!`);
}

  if (!user) {
    return (
      <main className="auth-page">
        <form onSubmit={authSubmit} className="auth-card">
          <div className="auth-hero">
            <p className="auth-kicker">Yarra Crew</p>
            <h1 className="auth-title">
              {mode === "login" ? "Welcome back" : "Create account"}
            </h1>
            <p className="auth-copy">
              One account. One voting entry. No peeking until the countdown ends.
            </p>
          </div>

          {mode === "register" && (
            <label className="field">
              Name / names
              <input
                className="input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Tom or Tom & Laura"
              />
            </label>
          )}

          <label className="field">
            Email
            <input
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
            />
          </label>

          <label className="field">
            Password
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
            />
          </label>

          {message && <p className="message">{message}</p>}

          <button className="primary-button">
            {mode === "login" ? "Log in" : "Register"}
          </button>

          <button
            type="button"
            className="text-button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setMessage("");
            }}
          >
            {mode === "login"
              ? "Need an account? Register"
              : "Already have an account? Log in"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="app-page">
        {toast && (
  <div className="success-toast-wrap">
    <div className="success-toast">
      <div className="success-toast-face">🙂</div>
      <div>
        <p className="success-toast-title">{toast}</p>
        <p className="success-toast-copy">Locked in for now. You can still edit before voting closes.</p>
      </div>
    </div>
  </div>
)}
      <div className="mobile-shell dashboard-stack">
        {!selectedArtistId && (
          <>
            <header className="top-header">
              <div className="brand-wrap">
                <div className="logo-badge">100</div>

                <div>
                  <h1 className="brand-title">Hottest 100</h1>
                  <p className="brand-subtitle">Yarra Crew Edition</p>
                </div>
              </div>

              <button onClick={logout} className="avatar-button" title="Log out">
                {getInitials(user.displayName) || "U"}
              </button>
            </header>

            <Countdown />

            <section className="tabs">
              <button
                onClick={() => setTab("incomplete")}
                className={`tab-button ${tab === "incomplete" ? "active" : ""}`}
              >
                Incomplete
              </button>

              <button
                onClick={() => setTab("complete")}
                className={`tab-button ${tab === "complete" ? "active" : ""}`}
              >
                Complete
              </button>
            </section>

            <section className="progress-card">
              <div className="progress-top">
                <div className="progress-left">
                  <div className="progress-count">{completeCount}</div>

                  <div>
                    <p className="progress-label">Artists completed</p>
                    <p className="progress-value">
                      {completeCount} / {artists.length}
                    </p>
                  </div>
                </div>

                <div className="progress-divider" />

                <div className="progress-right">
                  <p className="per-page">20</p>
                  <p className="per-page-label">artists per page</p>
                </div>
              </div>

              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="progress-meta">
                {progress}% complete · Showing{" "}
                {visibleArtists.length === 0 ? 0 : startIndex + 1}–{endIndex} of{" "}
                {visibleArtists.length}{" "}
                {tab === "complete" ? "completed" : "incomplete"} artists
              </p>
            </section>

            <section className="artist-list">
              {pagedArtists.length === 0 && (
                <div className="empty-card">
                  <h2 className="empty-title">Nothing here yet</h2>
                  <p className="empty-copy">
                    {tab === "complete"
                      ? "Completed artists will show here once you submit them."
                      : "All artists in this tab have been completed."}
                  </p>
                </div>
              )}

              {pagedArtists.map((artist) => (
                <button
                  key={artist.id}
                  onClick={() => openArtist(artist.id)}
                  className="artist-card"
                >
                  <div
                    className={`artist-letter ${
                      artist.completed ? "complete" : ""
                    }`}
                  >
                    {artist.name.slice(0, 1)}
                  </div>

                  <div className="artist-info">
                    <h3 className="artist-name">{artist.name}</h3>

                    <div className="artist-status">
                      <span
                        className={`status-dot ${
                          artist.completed ? "complete" : ""
                        }`}
                      />
                      <p className="status-text">
                        {artist.completed
                          ? "Complete"
                          : `${artist.songCount} songs available`}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`artist-action ${
                      artist.completed ? "complete" : ""
                    }`}
                  >
                    {artist.completed ? "Edit" : "Vote"}
                  </span>
                </button>
              ))}
            </section>

            <section className="pagination-card">
              <div className="pagination-row">
                <button
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="page-button"
                >
                  Prev
                </button>

                <div className="page-numbers">
                  {Array.from({ length: pageCount }).map((_, index) => {
                    const pageNumber = index + 1;

                    const isVisible =
                      pageNumber === 1 ||
                      pageNumber === pageCount ||
                      Math.abs(pageNumber - safePage) <= 1;

                    const showDotsAfter =
                      pageNumber === 1 && safePage > 3;

                    const showDotsBefore =
                      pageNumber === pageCount && safePage < pageCount - 2;

                    return (
                      <div key={pageNumber} className="page-number-wrap">
                        {showDotsAfter && (
                          <span className="page-dots">…</span>
                        )}

                        {isVisible && (
                          <button
                            onClick={() => setPage(pageNumber)}
                            className={`page-number ${
                              safePage === pageNumber ? "active" : ""
                            }`}
                          >
                            {pageNumber}
                          </button>
                        )}

                        {showDotsBefore && (
                          <span className="page-dots">…</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  disabled={safePage >= pageCount}
                  onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                  className="page-button"
                >
                  Next
                </button>
              </div>

              <p className="pagination-meta">
                Page {safePage} of {pageCount} · Showing {PAGE_SIZE} artists per
                page
              </p>
            </section>
          </>
        )}

        {selectedArtistId && detail && (
          <>
            <header className="voting-header">
              <button
                onClick={() => {
                  setSelectedArtistId(null);
                  setDetail(null);
                  setMessage("");
                }}
                className="small-button"
              >
                ← Artists
              </button>

              <button onClick={logout} className="small-button">
                Log out
              </button>
            </header>

            <section className="voting-card">
              <p className="voting-kicker">Now voting</p>

              <h1 className="voting-title">{detail.name}</h1>

              <p className="voting-copy">
                Pick 0–2 songs, or tick love artist to pick up to 5. You can use
                “Other” more than once if your favourites are missing.
              </p>

              <label className="love-box">
                <input
                  type="checkbox"
                  checked={lovesArtist}
                  onChange={(e) => {
                    setLovesArtist(e.target.checked);

                    if (!e.target.checked) {
                      setDraftVotes((v) => v.slice(0, 2));
                    }
                  }}
                />
                <span>I love this artist and want to rate up to 5 songs.</span>
              </label>

              <div className="vote-list">
                {draftVotes.map((vote, index) => (
                  <div key={index} className="vote-card">
                    <div className="vote-card-top">
                      <p className="vote-title">Song {index + 1}</p>

                      {draftVotes.length > 1 && (
                        <button
                          onClick={() => removeVoteRow(index)}
                          className="remove-button"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <select
                      className="select"
                      value={vote.songId || (vote.otherTitle !== undefined ? "OTHER" : "")}
                      onChange={(e) => {
                        if (e.target.value === "OTHER") {
                          updateDraft(index, {
                            songId: undefined,
                            otherTitle: "",
                          });
                        } else {
                          updateDraft(index, {
                            songId: e.target.value,
                            otherTitle: undefined,
                          });
                        }
                      }}
                    >
                      <option value="">Choose a song</option>

                      {detail.songs.map((song) => (
                        <option key={song.id} value={song.id}>
                          {song.title}
                          {song.userAdded ? " *" : ""}
                        </option>
                      ))}

                      <option value="OTHER">Other / add missing song</option>
                    </select>

                    {vote.otherTitle !== undefined && (
                      <input
                        className="input"
                        placeholder="Type missing song title"
                        value={vote.otherTitle}
                        onChange={(e) =>
                          updateDraft(index, {
                            otherTitle: e.target.value,
                          })
                        }
                      />
                    )}

                    <label className="rating-label">
                      Rating: {vote.rating}/10
                      <input
                        type="range"
                        min="1"
                        max="10"
                        step="1"
                        value={vote.rating}
                        onChange={(e) =>
                          updateDraft(index, {
                            rating: Number(e.target.value),
                          })
                        }
                        className="range"
                      />
                    </label>
                  </div>
                ))}
              </div>

              {draftVotes.length < maxVotes && (
                <button onClick={addVoteRow} className="secondary-button">
                  + Add another song
                </button>
              )}

              {message && <p className="message">{message}</p>}

              <button
                onClick={() => submitArtist(false)}
                className="primary-button"
              >
                Submit artist
              </button>

              <button
                onClick={() => submitArtist(true)}
                className="ghost-button"
              >
                Give this artist no votes
              </button>
            </section>
          </>
        )}
      </div>
    </main>
  );
}