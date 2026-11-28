export function originalDebug(message: string, details?: unknown): void {
  if (!import.meta.env.DEV) return;

  console.info(`[OriginalLookup] ${message}`, details ?? "");
  void fetch(`${import.meta.env.BASE_URL}__original-debug`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, details, timestamp: new Date().toISOString() })
  }).catch(() => undefined);
}

