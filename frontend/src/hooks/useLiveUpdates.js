import { useEffect, useRef } from 'react';

let sharedSource = null;
const listeners = new Set();

function ensureEventSource() {
  if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
  if (sharedSource && sharedSource.readyState !== EventSource.CLOSED) return;

  sharedSource = new EventSource('/api/events');
  sharedSource.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data);
      if (!payload?.type || payload.type === 'connected') return;
      for (const fn of listeners) {
        fn(payload);
      }
    } catch {
      // ignore malformed messages
    }
  };
  sharedSource.onerror = () => {
    if (sharedSource) {
      sharedSource.close();
      sharedSource = null;
    }
    setTimeout(() => {
      if (listeners.size > 0) ensureEventSource();
    }, 3000);
  };
}

export function useLiveUpdates(topics, onUpdate) {
  const callbackRef = useRef(onUpdate);
  callbackRef.current = onUpdate;

  const topicsKey = Array.isArray(topics) ? topics.join(',') : String(topics || '*');

  useEffect(() => {
    const topicList = topicsKey.split(',').map((s) => s.trim()).filter(Boolean);
    const handler = (payload) => {
      if (topicList.includes('*') || topicList.includes(payload.type)) {
        callbackRef.current(payload);
      }
    };

    listeners.add(handler);
    ensureEventSource();

    return () => {
      listeners.delete(handler);
    };
  }, [topicsKey]);
}
