/** Prefix an app path with Vite `base` (e.g. `/gameNights` on GitHub Pages). */
export function withBase(path: string): string {
  if (!path || path.startsWith("#") || path.startsWith("http")) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${base}${normalized}`;
}
