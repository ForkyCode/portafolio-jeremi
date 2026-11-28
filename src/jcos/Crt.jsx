import React from 'react';

// Scanlines + viñeta, decorativas.
export default function Crt() {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.12) 0 1px, transparent 1px 3px)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.45) 100%)' }}
      />
    </>
  );
}
