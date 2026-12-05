/** Only allow redirects to paths on this site ("/profile", not "//evil.com"). */
export function safeNext(next: unknown, fallback = "/players"): string {
  return typeof next === "string" && /^\/(?![/\\])/.test(next) ? next : fallback;
}
