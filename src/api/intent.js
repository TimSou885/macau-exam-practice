const API_BASE = import.meta.env.VITE_API_BASE ?? ''

/**
 * Fire-and-forget aggregate intent event. Never throws to the UI.
 * Payload is limited to a whitelist event name and optional pick value.
 */
export async function recordIntentEvent(event, value) {
  try {
    const body = value == null ? { event } : { event, value }
    await fetch(`${API_BASE}/api/intent/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    })
  } catch {
    // Counting must never block practice or the intent card.
  }
}
