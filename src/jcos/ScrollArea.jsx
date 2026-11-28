import React, { useEffect, useRef } from 'react';

const MIN_THUMB = 36;

/**
 * Zona con desplazamiento vertical y barra propia.
 * La barra nativa del navegador no acepta cursores personalizados (sobre ella siempre sale el del sistema),
 * así que se oculta y se dibuja una equivalente en el DOM. El desplazamiento sigue siendo el nativo:
 * rueda, teclado y táctil funcionan igual; la barra propia solo lo refleja y permite arrastrar.
 */
export default function ScrollArea({ className = '', viewClassName = '', children }) {
  const viewRef = useRef(null);
  const contentRef = useRef(null);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);

  useEffect(() => {
    const view = viewRef.current;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!view || !track || !thumb) return undefined;

    let frame = 0;
    let thumbH = 0;
    let range = 0; // recorrido del pulgar en px

    // Lecturas primero y escrituras después, una vez por fotograma.
    const measure = () => {
      frame = 0;
      const { clientHeight, scrollHeight, scrollTop } = view;
      // La pista puede estar oculta (mediría 0): su alto se deduce del de la vista, menos sus 3 px de margen arriba y abajo.
      const trackH = clientHeight - 6;
      const overflow = scrollHeight - clientHeight;
      if (overflow <= 1 || trackH <= 0) {
        track.hidden = true;
        return;
      }
      thumbH = Math.max(MIN_THUMB, Math.round((clientHeight / scrollHeight) * trackH));
      range = Math.max(0, trackH - thumbH);
      track.hidden = false;
      thumb.style.height = `${thumbH}px`;
      thumb.style.transform = `translate3d(0, ${Math.round((scrollTop / overflow) * range)}px, 0)`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    const ctrl = new AbortController();
    const { signal } = ctrl;
    view.addEventListener('scroll', schedule, { passive: true, signal });

    const ro = new ResizeObserver(schedule);
    ro.observe(view);
    if (contentRef.current) ro.observe(contentRef.current);

    // Arrastre del pulgar.
    let drag = null;
    thumb.addEventListener(
      'pointerdown',
      (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        thumb.setPointerCapture(e.pointerId);
        drag = { y: e.clientY, top: view.scrollTop };
        thumb.classList.add('jc-sb-dragging');
      },
      { signal }
    );
    thumb.addEventListener(
      'pointermove',
      (e) => {
        if (!drag || range <= 0) return;
        const overflow = view.scrollHeight - view.clientHeight;
        view.scrollTop = drag.top + ((e.clientY - drag.y) / range) * overflow;
      },
      { signal }
    );
    const end = () => {
      drag = null;
      thumb.classList.remove('jc-sb-dragging');
    };
    thumb.addEventListener('pointerup', end, { signal });
    thumb.addEventListener('lostpointercapture', end, { signal });

    // Clic en la pista: avanza o retrocede una página.
    track.addEventListener(
      'pointerdown',
      (e) => {
        if (e.target !== track || e.button !== 0) return;
        const rect = thumb.getBoundingClientRect();
        const dir = e.clientY < rect.top ? -1 : 1;
        view.scrollBy({ top: dir * view.clientHeight * 0.9, behavior: 'smooth' });
      },
      { signal }
    );

    schedule();
    return () => {
      ctrl.abort();
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className={`jc-sa ${className}`}>
      <div ref={viewRef} className={`jc-sa-view ${viewClassName}`}>
        <div ref={contentRef}>{children}</div>
      </div>
      <div ref={trackRef} className="jc-sb-track" aria-hidden="true" hidden>
        <div ref={thumbRef} className="jc-sb-thumb" />
      </div>
    </div>
  );
}
