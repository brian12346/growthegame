"use client";

import { useRef, useState, useTransition } from "react";
import { uploadCourtPhoto } from "@/app/courts/community-actions";
import { LIMITS, PHOTO_MAX_BYTES, PHOTO_MAX_SIDE } from "@/lib/review-options";

/**
 * Shrinks the photo so its longest side is at most 1600px and re-encodes it
 * in the browser. Redrawing it drops the photo's metadata, such as the GPS
 * location phones save in pictures (the server strips it again to be sure).
 */
async function shrink(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  // imageOrientation: "from-image" keeps phone photos the right way up.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const encode = (type: string, q: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
  for (const q of [0.82, 0.7, 0.55]) {
    // Safari can't make WebP and hands back a PNG instead; use JPEG there.
    let blob = await encode("image/webp", q);
    if (blob?.type !== "image/webp") blob = await encode("image/jpeg", q);
    if (!blob) throw new Error("encode failed");
    if (blob.size <= PHOTO_MAX_BYTES) return { blob, width, height };
  }
  throw new Error("too big");
}

export default function PhotoUpload({ facilityId, slug }: { facilityId: number; slug: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [pending, start] = useTransition();

  function choose(f: File | undefined) {
    setMessage(null);
    if (preview) URL.revokeObjectURL(preview);
    setFile(f ?? null);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  function upload() {
    if (!file) return;
    start(async () => {
      let shrunk: Awaited<ReturnType<typeof shrink>>;
      try {
        shrunk = await shrink(file);
      } catch {
        setMessage({ text: "We couldn't read that photo. Try a JPG or PNG.", error: true });
        return;
      }
      const form = new FormData();
      form.append("facility_id", String(facilityId));
      form.append("slug", slug);
      form.append("caption", caption);
      form.append("width", String(shrunk.width));
      form.append("height", String(shrunk.height));
      form.append("photo", shrunk.blob, "photo");
      const res = await uploadCourtPhoto(form);
      if (res.error) {
        setMessage({ text: res.error, error: true });
        return;
      }
      choose(undefined);
      setCaption("");
      if (input.current) input.current.value = "";
      setMessage({ text: "Thanks! Your photo will show here once someone has checked it." });
    });
  }

  return (
    <div className="rounded-xl border border-dashed border-gray-300 p-4 text-sm">
      {file && preview ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          {/* A local preview (blob: URL), so next/image doesn't apply. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="h-28 w-40 rounded-lg object-cover" />
          <div className="flex-1 space-y-2">
            <input
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              maxLength={LIMITS.caption}
              placeholder="Caption (optional), e.g. Courts 3 and 4 after resurfacing"
              className="block w-full rounded-lg border border-gray-300 px-3 py-2"
            />
            <div className="flex gap-3">
              <button
                type="button"
                disabled={pending}
                onClick={upload}
                className="rounded-full bg-court px-4 py-1.5 font-semibold text-white hover:bg-court-700 disabled:opacity-50"
              >
                {pending ? "Uploading…" : "Add photo"}
              </button>
              <button type="button" disabled={pending} onClick={() => choose(undefined)} className="text-gray-500 hover:underline">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="rounded-full border border-court px-4 py-1.5 font-semibold text-court hover:bg-court/5"
        >
          Add a photo of these courts
        </button>
      )}
      <p className={`mt-2 text-xs ${message?.error ? "text-red-700" : "text-gray-500"}`} aria-live="polite">
        {message?.text ??
          "Photos of the courts, not people, please. We remove location data from every photo, and a person checks each one before it shows."}
      </p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => choose(e.target.files?.[0])}
      />
    </div>
  );
}
