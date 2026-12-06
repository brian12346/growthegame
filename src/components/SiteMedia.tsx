"use client";

import { useEffect, useState } from "react";

interface Media {
  photo: string | null;
  logo: string | null;
  source: string | null;
  pageUrl: string | null;
}

/**
 * A facility's photo and logo from its own website, shown at the top of the
 * map popup with a credit link back to the site. Shows nothing when the site
 * has neither, or while they load, so the popup never waits on it.
 */
export default function SiteMedia({ slug, name }: { slug: string; name: string }) {
  const [state, setState] = useState<{ slug: string; media: Media | null } | null>(null);
  const [photoOk, setPhotoOk] = useState(true);
  const [logoOk, setLogoOk] = useState(true);
  const media = state?.slug === slug ? state.media : null;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/facilities/${encodeURIComponent(slug)}/media`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { media: null }))
      .then((body: { media: Media | null }) => {
        setPhotoOk(true);
        setLogoOk(true);
        setState({ slug, media: body.media });
      })
      .catch(() => {});
    return () => controller.abort();
  }, [slug]);

  if (!media) return null;
  const photo = photoOk ? media.photo : null;
  const logo = logoOk ? media.logo : null;
  if (!photo && !logo) return null;

  const credit = media.source && media.pageUrl && (
    <a
      href={media.pageUrl}
      target="_blank"
      rel="noreferrer nofollow"
      className="truncate hover:underline"
    >
      From {media.source}
    </a>
  );

  /* eslint-disable @next/next/no-img-element -- images stay on the facility's own site */
  return photo ? (
    <div className="relative h-36 shrink-0 bg-gray-100">
      <img
        src={photo}
        alt={`${name}, from its website`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setPhotoOk(false)}
        className="h-full w-full object-cover"
      />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/60 to-transparent px-3 pt-6 pb-1.5 text-[11px] text-white/90">
        {logo ? (
          <img
            src={logo}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setLogoOk(false)}
            className="h-9 w-9 rounded-lg bg-white object-contain p-0.5 shadow"
          />
        ) : (
          <span />
        )}
        {credit}
      </div>
    </div>
  ) : (
    <div className="flex shrink-0 items-center gap-2 border-b border-gray-100 bg-chalk px-4 py-2 text-xs text-gray-600">
      <img
        src={logo!}
        alt=""
        referrerPolicy="no-referrer"
        onError={() => setLogoOk(false)}
        className="h-8 w-8 rounded-md bg-white object-contain p-0.5"
      />
      {credit}
    </div>
  );
  /* eslint-enable @next/next/no-img-element */
}
