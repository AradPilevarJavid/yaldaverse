export function getOnlineServerUrl(): string {
  const configured = import.meta.env.VITE_SERVER_URL;
  if (configured?.trim()) return configured.replace(/\/+$/, "");
  return import.meta.env.DEV ? "http://localhost:8787" : "";
}

export function isOnlineAvailable(): boolean {
  return getOnlineServerUrl().length > 0;
}
