// Lightweight EventBus for decoupled cross-module communication

const listeners = new Map();

export function onEvent(event, handler) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(handler);
  return () => listeners.get(event)?.delete(handler);
}

export function emitEvent(event, payload) {
  const set = listeners.get(event);
  if (!set) return;
  for (const handler of set) {
    try {
      handler(payload);
    } catch {
      // Isolate listener errors
    }
  }
}
