import { useEffect } from 'react';

const SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function useFocusTrap(ref, active = true) {
  useEffect(() => {
    if (!active) return undefined;

    const onKeyDown = (e) => {
      if (e.key !== 'Tab') return;
      const root = ref.current;
      if (!root) return;
      const els = Array.from(root.querySelectorAll(SELECTOR)).filter((el) => el.getClientRects().length > 0);
      if (els.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const current = document.activeElement;
      if (!root.contains(current)) {
        e.preventDefault();
        els[0].focus();
        return;
      }
      const idx = els.indexOf(current);
      if (e.shiftKey && idx <= 0) {
        e.preventDefault();
        els[els.length - 1].focus();
      } else if (!e.shiftKey && idx === els.length - 1) {
        e.preventDefault();
        els[0].focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [ref, active]);
}
