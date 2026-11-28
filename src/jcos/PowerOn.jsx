import React, { useEffect } from 'react';

export default function PowerOn({ reduced, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, reduced ? 200 : 900);
    return () => clearTimeout(t);
  }, [reduced, onDone]);

  if (reduced) {
    return (
      <div
        aria-hidden="true"
        className="jc-keep pointer-events-none fixed inset-0 z-[100] bg-black"
        style={{ animation: 'jcOut 200ms ease-out both' }}
      />
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100] overflow-hidden">
      <div className="absolute inset-0 bg-black" style={{ animation: 'jcPowerFade 900ms linear both' }} />
      <div
        className="absolute inset-0 bg-[#EAF6FF]"
        style={{
          transformOrigin: 'center',
          animation: 'jcCrt 900ms cubic-bezier(.2,.9,.2,1) both, jcPowerFade 900ms linear both',
          willChange: 'transform, filter, opacity'
        }}
      />
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: 0, animation: 'jcNoise 250ms 650ms linear forwards' }}>
        <filter id="jcos-noise">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#jcos-noise)" />
      </svg>
    </div>
  );
}
