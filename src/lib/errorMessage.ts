export const errorMessage = (err: unknown, fallback = "Unknown error") => {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null) {
    const value = err as { message?: unknown };
    if (typeof value.message === "string" && value.message) return value.message;
    try { return JSON.stringify(err); } catch { return fallback; }
  }
  return typeof err === "string" && err ? err : String(err ?? fallback);
};
