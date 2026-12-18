/**
 * HCI: "Help users recognise, diagnose and recover from errors" (Nielsen #9)
 * and "Speak the user's language" (Nielsen #2).
 * Turns technical error text (e.g. "fetch failed") into plain English
 * that says what happened and what to do next.
 */
export function friendlyError(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const msg = raw.toLowerCase();
  if (!raw) return fallback;
  if (
    msg.includes('fetch failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed')
  ) {
    return "We can't reach the server right now. Check your internet connection and try again.";
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid email or password')) {
    return 'That email and password don\u2019t match. Check them and try again, or reset your password.';
  }
  if (msg.includes('unauthorized') || msg === '401') {
    return 'Your session has ended. Please sign in again.';
  }
  if (msg.includes('forbidden') || msg === '403') {
    return 'You don\u2019t have permission to do that. Ask a manager if you need access.';
  }
  if (msg.includes('unexpected token') || msg.includes('json')) {
    return 'The server sent an unexpected reply. Please try again in a moment.';
  }
  return raw;
}

/**
 * fetch + JSON that throws a readable Error when the request fails or the
 * server answers with an error status. Lets every screen show a real error
 * state instead of silently showing an empty list.
 */
export async function fetchJson<T = unknown>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(input, init);
  } catch (err) {
    throw new Error(friendlyError(err));
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(friendlyError(data?.error ?? `Request failed (${res.status})`));
  }
  // Some older API routes answer "200 OK" but put the failure in `error`
  // (e.g. /api/menu returns empty lists when the database is unreachable).
  // Treat that as a failure too, so the screen shows an error instead of "nothing found".
  if (typeof data?.error === 'string' && data.error) {
    throw new Error(friendlyError(data.error));
  }
  return data;
}

/** Loose JSON type for older screens that read many fields from one response. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any;
