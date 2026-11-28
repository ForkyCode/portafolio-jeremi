// Ejecuta `fn` cuando el hilo principal queda libre (o, como mucho, tras `timeout` ms).
// Devuelve la función que cancela la espera.
export function whenIdle(fn, timeout = 1500) {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(fn, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(fn, 200);
  return () => window.clearTimeout(id);
}
