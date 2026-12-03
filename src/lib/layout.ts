/** Restores every adjustable panel to its original size and visibility. */
export const RESET_LAYOUT = 'ts-reset-layout';

export function resetLayout() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('ts-pane:'))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(RESET_LAYOUT));
}
