"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const LOCK_ISO =
  process.env.NEXT_PUBLIC_VOTING_LOCK_ISO || "2026-12-20T21:00:00+11:00";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function LandingCountdown() {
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
      <div className="landing-countdown">
        <p className="landing-countdown-kicker">Voting status</p>
        <div className="landing-lock">🔒</div>
        <h2 className="landing-countdown-title">Voting Complete</h2>
        <p className="landing-countdown-copy">
          The vault is sealed. The Yarra Crew countdown has ended.
        </p>
      </div>
    );
  }

  return (
    <div className="landing-countdown">
      <p className="landing-countdown-kicker">Voting closes in</p>

      <div className="landing-time">
        {days}:{pad(hours)}:{pad(minutes)}:{pad(seconds)}
      </div>

      <div className="landing-time-labels">
        <span>Days</span>
        <span>Hours</span>
        <span>Mins</span>
        <span>Secs</span>
      </div>

      <p className="landing-countdown-date">
        20 Dec 2026 · 9pm Melbourne time
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing-page">
      <div className="landing-shell">
        <section className="landing-hero">
          <div className="landing-logo-row">
            <div className="landing-logo">100</div>

            <div>
              <p className="landing-kicker">Yarra Crew Edition</p>
              <h1 className="landing-title">Hottest 100</h1>
            </div>
          </div>

          <p className="landing-lead">
            The private crew countdown where everyone picks their favourite songs,
            rates them out of 10, and waits for the final reveal.
          </p>

          <div className="landing-actions">
            <Link href="/dashboard" className="landing-primary">
              Enter voting
            </Link>

            <a href="#how-it-works" className="landing-secondary">
              How it works
            </a>
          </div>

          <div className="landing-mini-note">
            One account = one voting entry. Couples welcome. Extra votes not included.
          </div>
        </section>

        <LandingCountdown />

        <section className="landing-stats">
          <div className="landing-stat-card">
            <p className="landing-stat-number">280+</p>
            <p className="landing-stat-label">Artists to judge</p>
          </div>

          <div className="landing-stat-card">
            <p className="landing-stat-number">2</p>
            <p className="landing-stat-label">Songs per artist</p>
          </div>

          <div className="landing-stat-card">
            <p className="landing-stat-number">5</p>
            <p className="landing-stat-label">If you really love them</p>
          </div>
        </section>

        <section id="how-it-works" className="landing-panel">
          <p className="landing-section-kicker">How it works</p>
          <h2 className="landing-section-title">Simple, secret, slightly dramatic.</h2>

          <div className="landing-steps">
            <div className="landing-step">
              <div className="landing-step-number">1</div>
              <div>
                <h3>Pick your artists</h3>
                <p>
                  Work through the list one artist at a time. Skip the ones you do
                  not care about.
                </p>
              </div>
            </div>

            <div className="landing-step">
              <div className="landing-step-number">2</div>
              <div>
                <h3>Choose your songs</h3>
                <p>
                  Pick up to 2 favourites, or unlock up to 5 if the artist is truly
                  elite.
                </p>
              </div>
            </div>

            <div className="landing-step">
              <div className="landing-step-number">3</div>
              <div>
                <h3>Rate them out of 10</h3>
                <p>
                  Every vote stays secret until the countdown ends and voting is
                  locked.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-panel landing-preview">
          <div>
            <p className="landing-section-kicker">Voting portal</p>
            <h2 className="landing-section-title">Ready when you are.</h2>
            <p className="landing-preview-copy">
              Jump in, create your account, and start moving artists from
              Incomplete to Complete. You can come back and edit anytime before
              the lock.
            </p>
          </div>

          <Link href="/dashboard" className="landing-primary landing-wide">
            Start voting
          </Link>
        </section>
      </div>
    </main>
  );
}