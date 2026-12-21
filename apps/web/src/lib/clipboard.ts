export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function appBaseUrl(): string {
  const configured = import.meta.env.VITE_PUBLIC_APP_URL;
  if (configured?.trim()) return configured.replace(/\/+$/, "");
  if (typeof window !== "undefined") {
    return new URL(import.meta.env.BASE_URL, document.baseURI).toString().replace(/\/+$/, "");
  }
  return "";
}

export function appRouteUrl(path: string, search = ""): string {
  const route = path.replace(/^\/+/, "");
  const query = search && !search.startsWith("?") ? `?${search}` : search;
  const url = import.meta.env.BASE_URL === "/"
    ? `${appBaseUrl()}/${route}`
    : `${appBaseUrl()}/#/${route}`;
  return `${url}${query}`;
}
