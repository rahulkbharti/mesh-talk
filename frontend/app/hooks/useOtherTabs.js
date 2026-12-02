import { useEffect, useState } from "react";

const CHANNEL = "meshtalk-chat-tabs";
const PING_MS = 2_000;
const STALE_MS = 5_000;

/**
 * Counts other MeshTalk chat tabs open in this browser.
 *
 * Two tabs on one device hear each other through the speakers and mic, which
 * causes loud echo/feedback that echo cancellation cannot remove. This is the
 * usual cause of "echo" when testing alone, so the chat screen warns about it.
 */
export default function useOtherTabs(active = true) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active || typeof BroadcastChannel === "undefined") return undefined;
    const id = Math.random().toString(36).slice(2);
    const channel = new BroadcastChannel(CHANNEL);
    const seen = new Map();

    const refresh = () => {
      const now = Date.now();
      for (const [other, at] of seen) if (now - at > STALE_MS) seen.delete(other);
      setCount(seen.size);
    };

    channel.onmessage = ({ data }) => {
      if (!data || data.id === id) return;
      if (data.type === "bye") {
        seen.delete(data.id);
      } else {
        seen.set(data.id, Date.now());
        if (data.type === "hello") channel.postMessage({ type: "here", id });
      }
      refresh();
    };

    channel.postMessage({ type: "hello", id });
    const timer = setInterval(() => {
      channel.postMessage({ type: "here", id });
      refresh();
    }, PING_MS);

    const bye = () => channel.postMessage({ type: "bye", id });
    window.addEventListener("pagehide", bye);
    return () => {
      bye();
      window.removeEventListener("pagehide", bye);
      clearInterval(timer);
      channel.close();
      setCount(0);
    };
  }, [active]);

  return count;
}
