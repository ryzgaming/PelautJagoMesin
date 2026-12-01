/** Expand the existing owner review without remounting its private iframe. */
export async function enterCandidateFullscreen(host: HTMLElement): Promise<boolean> {
  if (typeof host.requestFullscreen !== 'function') return false;
  try {
    await host.requestFullscreen();
    return document.fullscreenElement === host;
  } catch {
    return false; // Denied/unsupported browser: caller uses viewport expansion.
  }
}
export async function leaveCandidateFullscreen(host: HTMLElement | null): Promise<void> {
  if (host && document.fullscreenElement === host && document.exitFullscreen) {
    try { await document.exitFullscreen(); } catch { /* Browser retains control of native fullscreen. */ }
  }
}
