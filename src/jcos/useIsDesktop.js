import { useEffect, useState } from 'react';

const QUERY = '(min-width: 768px)';

function get() {
  try {
    return window.matchMedia(QUERY).matches;
  } catch {
    return true;
  }
}

// true en >= 768 px (ventanas flotantes); false en móvil (pantalla completa).
export default function useIsDesktop() {
  const [desktop, setDesktop] = useState(get);
  useEffect(() => {
    let mq;
    try {
      mq = window.matchMedia(QUERY);
    } catch {
      return undefined;
    }
    const onChange = () => setDesktop(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return desktop;
}
