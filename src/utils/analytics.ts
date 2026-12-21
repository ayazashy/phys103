declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

/** Push structured SPA interaction events to Google Tag Manager dataLayer. */
export function trackEvent(event: string, params?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...(params ?? {}),
  });
}
