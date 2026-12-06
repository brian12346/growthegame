// A facility's own logo and photo, read from its website (server only).
//
// We read only the page the facility lists as its website, and only the
// images the site itself offers for sharing: its link-preview image
// (og:image / twitter:image) and its icon. The images stay on the facility's
// site; we link to them and credit the site, like a link preview does.
// Results are cached for days, so each site is fetched rarely.
import "server-only";
import { cacheLife } from "next/cache";

export interface SiteMedia {
  /** The site's link-preview photo, if it has one. */
  photo: string | null;
  /** The site's logo or icon, if it has one. */
  logo: string | null;
  /** Hostname to credit, e.g. "morleyfieldtennis.com". */
  source: string;
  /** The page the images came from. */
  pageUrl: string;
}

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 4000;
const USER_AGENT = "GrowTheGameBot/0.1 (+https://growthegame.tennis; link previews for court pages)";

/** Only public http(s) sites: no IP literals, localhost or internal names. */
export function safeUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password || (u.port && u.port !== "80" && u.port !== "443")) return null;
    const host = u.hostname.toLowerCase();
    if (!host.includes(".") || host.endsWith(".local") || host.endsWith(".internal") || host === "localhost") {
      return null;
    }
    if (/^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return null;
    return u;
  } catch {
    return null;
  }
}

/** Read up to MAX_BYTES of a page's HTML. */
async function fetchHtml(url: URL): Promise<{ html: string; finalUrl: URL } | null> {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const finalUrl = safeUrl(res.url) ?? url;
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html") || !res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    // Everything we need lives in <head>.
    if (new TextDecoder().decode(value).includes("</head>")) break;
  }
  reader.cancel().catch(() => {});
  return { html: new TextDecoder().decode(Buffer.concat(chunks)), finalUrl };
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? (m[2] ?? m[3] ?? m[4] ?? null) : null;
}

function decodeEntities(s: string): string {
  return s.replace(/&amp;/g, "&").replace(/&#x2F;/gi, "/").replace(/&#47;/g, "/").replace(/&quot;/g, '"');
}

/** Pull og:image and the best icon out of a page's <head>. Exported for tests. */
export function parseHead(html: string, base: URL): { photo: string | null; logo: string | null } {
  const end = html.search(/<\/head>/i);
  const head = end >= 0 ? html.slice(0, end) : html;
  const resolve = (href: string | null): string | null => {
    if (!href) return null;
    try {
      const u = new URL(decodeEntities(href.trim()), base);
      // Our pages are https, so an http image would be blocked as mixed content.
      if (u.protocol === "http:") u.protocol = "https:";
      return u.protocol === "https:" ? u.toString() : null;
    } catch {
      return null;
    }
  };

  let photo: string | null = null;
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = (attr(tag, "property") ?? attr(tag, "name") ?? "").toLowerCase();
    if (["og:image", "og:image:url", "og:image:secure_url", "twitter:image", "twitter:image:src"].includes(key)) {
      photo = resolve(attr(tag, "content"));
      if (photo) break;
    }
  }

  // Prefer a big touch icon, then any sized icon, then the favicon.
  let logo: string | null = null;
  let best = -1;
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attr(tag, "rel") ?? "").toLowerCase();
    if (!/(^|\s)(icon|apple-touch-icon|apple-touch-icon-precomposed)(\s|$)/.test(rel)) continue;
    const size = Number((attr(tag, "sizes") ?? "").split("x")[0]) || (rel.includes("apple") ? 180 : 16);
    if (size > best) {
      const href = resolve(attr(tag, "href"));
      if (href) {
        best = size;
        logo = href;
      }
    }
  }
  // A 16px favicon looks bad scaled up; only keep icons 64px and bigger.
  if (best < 64) logo = null;
  return { photo, logo };
}

/** The logo and preview photo from a facility's website, or null. Cached for days. */
export async function getSiteMedia(website: string): Promise<SiteMedia | null> {
  "use cache";
  cacheLife("days");

  const url = safeUrl(website);
  if (!url) return null;
  try {
    const page = await fetchHtml(url);
    if (!page) return null;
    const { photo, logo } = parseHead(page.html, page.finalUrl);
    if (!photo && !logo) return null;
    return {
      photo,
      logo,
      source: page.finalUrl.hostname.replace(/^www\./, ""),
      pageUrl: page.finalUrl.toString(),
    };
  } catch {
    // Slow, down, or blocking bots: no media for this court.
    return null;
  }
}
