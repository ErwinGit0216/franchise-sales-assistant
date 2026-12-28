/** One structured log line per request. No keys, no personal data. */
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/g;
const PHONE = /(\+?63|0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}/g;

export function redact(text: string, max = 200): string {
  return text.replace(EMAIL, '[email]').replace(PHONE, '[phone]').slice(0, max);
}

export function logEvent(event: Record<string, unknown>): void {
  console.log(JSON.stringify({ at: new Date().toISOString(), app: 'franchise-sales-assistant', ...event }));
}
