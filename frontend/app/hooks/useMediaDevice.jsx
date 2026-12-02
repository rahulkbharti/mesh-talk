import { useCallback, useEffect, useState } from "react";

const CONSTRAINTS = {
  audio: {
    // Echo cancellation stops the other person's voice (from your speakers)
    // being sent back to them. Mono and voice isolation help it work better.
    echoCancellation: { ideal: true },
    noiseSuppression: { ideal: true },
    autoGainControl: { ideal: true },
    voiceIsolation: { ideal: true },
    channelCount: { ideal: 1 },
  },
  video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
};

/** Maps getUserMedia failures to something we can explain to the user. */
function classify(error) {
  switch (error?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "not-found";
    case "NotReadableError":
    case "AbortError":
      return "in-use";
    default:
      return "unknown";
  }
}

/** False only when the browser reports it could not enable echo cancellation. */
function echoCancellationOn(stream) {
  const settings = stream.getAudioTracks()[0]?.getSettings?.() ?? {};
  return settings.echoCancellation !== false;
}

/**
 * Requests camera + microphone while `enabled` is true and releases them when it
 * turns false or the component unmounts.
 *
 * @returns {{ stream: MediaStream|null, error: null|"denied"|"not-found"|"in-use"|"insecure"|"unknown", loading: boolean, echoCancellation: boolean, retry: () => void }}
 */
const useMediaDevice = (enabled = true) => {
  const [state, setState] = useState({ stream: null, error: null, loading: enabled, echoCancellation: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setState({ stream: null, error: null, loading: false, echoCancellation: true });
      return undefined;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      // Camera access needs HTTPS (or localhost).
      setState({ stream: null, error: "insecure", loading: false, echoCancellation: true });
      return undefined;
    }

    let cancelled = false;
    let acquired = null;
    setState((s) => ({ ...s, loading: true, error: null }));

    navigator.mediaDevices
      .getUserMedia(CONSTRAINTS)
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        acquired = stream;
        setState({ stream, error: null, loading: false, echoCancellation: echoCancellationOn(stream) });
      })
      .catch((error) => {
        if (cancelled) return;
        console.warn("[media] getUserMedia failed:", error);
        setState({ stream: null, error: classify(error), loading: false, echoCancellation: true });
      });

    return () => {
      cancelled = true;
      acquired?.getTracks().forEach((t) => t.stop());
    };
  }, [enabled, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, retry };
};

export default useMediaDevice;
