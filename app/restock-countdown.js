'use client';

import { useEffect, useState } from 'react';
import { restockAt } from './restock.mjs';

const TARGET = Date.parse(restockAt);
const FLIP_MS = 560;

function FlipUnit({ value, label }) {
  const [previous, setPrevious] = useState(value);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (value === previous) return undefined;
    setFlipping(true);
    const timer = setTimeout(() => {
      setPrevious(value);
      setFlipping(false);
    }, FLIP_MS);
    return () => clearTimeout(timer);
  }, [value, previous]);

  return (
    <div className="flip-unit">
      <div className="flip-card" aria-hidden="true">
        <div className="flip-half flip-top"><span>{value}</span></div>
        <div className="flip-half flip-bottom"><span>{flipping ? previous : value}</span></div>
        {flipping && (
          <>
            <div className="flip-half flip-top flip-flap-top"><span>{previous}</span></div>
            <div className="flip-half flip-bottom flip-flap-bottom"><span>{value}</span></div>
          </>
        )}
      </div>
      <span className="flip-label">{label}</span>
    </div>
  );
}

export default function RestockCountdown() {
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  const remaining = now === null ? null : Math.max(0, TARGET - now);
  const parts = remaining === null ? null : {
    days: Math.floor(remaining / 86400000),
    hours: Math.floor(remaining / 3600000) % 24,
    minutes: Math.floor(remaining / 60000) % 60,
    seconds: Math.floor(remaining / 1000) % 60,
  };
  const pad = (n) => String(n ?? 0).padStart(2, '0');

  return (
    <section className="restock" aria-labelledby="restock-heading">
      <h2 className="restock-title" id="restock-heading">the restock</h2>
      {remaining !== null && remaining <= 0 ? (
        <p className="restock-live">The restock is live — order while stock lasts.</p>
      ) : (
        <>
          <div className="flip-row">
            <FlipUnit value={parts ? pad(parts.days) : '--'} label="days" />
            <span className="flip-sep" aria-hidden="true">:</span>
            <FlipUnit value={parts ? pad(parts.hours) : '--'} label="hrs" />
            <span className="flip-sep" aria-hidden="true">:</span>
            <FlipUnit value={parts ? pad(parts.minutes) : '--'} label="min" />
            <span className="flip-sep" aria-hidden="true">:</span>
            <FlipUnit value={parts ? pad(parts.seconds) : '--'} label="sec" />
          </div>
          {parts && <p className="sr-only" role="timer">{parts.days} days {parts.hours} hours {parts.minutes} minutes until the restock</p>}
          <p className="restock-note">New stock lands 4 January 2027 at 8:00am. Orders placed now are preorders.</p>
        </>
      )}
    </section>
  );
}
