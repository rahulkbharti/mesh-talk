import { useEffect, useState } from "react";

const BACKEND = import.meta.env.VITE_BACKEND;

/**
 * Polls the backend's public stats. Returns null until the first answer.
 * Polling also wakes a sleeping free-tier backend early, so it is ready by the
 * time the visitor presses Start.
 */
export default function useOnlineCount(intervalMs = 20_000) {
  const [online, setOnline] = useState(null);

  useEffect(() => {
    if (!BACKEND) return undefined;
    let cancelled = false;
    const load = () =>
      fetch(`${BACKEND}/api/stats`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((stats) => {
          if (!cancelled && stats) setOnline(Number(stats.online) || 0);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, intervalMs);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [intervalMs]);

  return online;
}
