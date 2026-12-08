export const errorMessage = (err: unknown, fallback = "Unknown error") => {
  if (err instanceof Error) return err.message;
  if (typeof err === "object" && err !== null) {
    const value = err as { message?: unknown; code?: unknown; status?: unknown; statusCode?: unknown; details?: unknown; hint?: unknown };
    const message = typeof value.message === "string" && value.message ? value.message : "";
    const details = [
      typeof value.code === "string" && `code ${value.code}`,
      (typeof value.statusCode === "string" || typeof value.statusCode === "number") && `status ${value.statusCode}`,
      (typeof value.status === "string" || typeof value.status === "number") && !value.statusCode && `HTTP ${value.status}`,
      typeof value.details === "string" && value.details,
      typeof value.hint === "string" && `Hint: ${value.hint}`,
    ].filter(Boolean).join(" · ");
    if (message) return `${message}${details ? ` (${details})` : ""}`;
    try { return JSON.stringify(err); } catch { return fallback; }
  }
  return typeof err === "string" && err ? err : String(err ?? fallback);
};
