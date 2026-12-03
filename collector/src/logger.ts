const stamp = () =>
  new Date().toLocaleTimeString("id-ID", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const log = {
  info: (...args: unknown[]) => console.log(`[${stamp()}]`, ...args),
  warn: (...args: unknown[]) => console.warn(`[${stamp()}] WARN`, ...args),
  error: (...args: unknown[]) => console.error(`[${stamp()}] ERROR`, ...args),
};

export const errorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);
