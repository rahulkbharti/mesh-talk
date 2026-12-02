type Level = "debug" | "info" | "warn" | "error";
const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

export type Logger = {
  [L in Level]: (event: string, fields?: Record<string, unknown>) => void;
};

/** Minimal JSON-lines logger: one object per line, easy to ship to any log service. */
export function createLogger(minLevel: Level = "info", silent = false): Logger {
  const write = (level: Level, event: string, fields?: Record<string, unknown>) => {
    if (silent || ORDER[level] < ORDER[minLevel]) return;
    const line = JSON.stringify({ time: new Date().toISOString(), level, event, ...fields });
    if (level === "error" || level === "warn") process.stderr.write(line + "\n");
    else process.stdout.write(line + "\n");
  };
  return {
    debug: (e, f) => write("debug", e, f),
    info: (e, f) => write("info", e, f),
    warn: (e, f) => write("warn", e, f),
    error: (e, f) => write("error", e, f),
  };
}
