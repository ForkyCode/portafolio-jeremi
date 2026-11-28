import React, { useEffect, useRef } from 'react';

/**
 * Texto de una línea con min-width:0: se recorta con puntos suspensivos y, si no cabe, se desplaza
 * suavemente de un extremo a otro. Con prefers-reduced-motion solo queda el recorte (ver player.css).
 */
export default function Marquee({ text, className = '' }) {
  const boxRef = useRef(null);
  const textRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return undefined;
    const measure = () => {
      delete box.dataset.overflow;
      const shift = Math.ceil(box.scrollWidth - box.clientWidth);
      if (shift > 2) {
        box.style.setProperty('--jc-shift', `${-shift}px`);
        box.style.setProperty('--jc-dur', `${Math.max(5, shift / 16 + 3)}s`);
        box.dataset.overflow = '';
      }
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [text]);

  return (
    <div ref={boxRef} className={`jc-marquee min-w-0 ${className}`} title={text}>
      <span ref={textRef}>{text}</span>
    </div>
  );
}

export function formatTime(sec) {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const s = Math.floor(sec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
