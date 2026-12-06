"use client";

import { useRef, useState, useTransition } from "react";
import { removePhoto, uploadPhoto } from "@/app/profile/actions";
import { Avatar } from "./PlayerCard";

const SIZE = 256;

/**
 * Crops the chosen photo to a centered square and shrinks it to 256x256 in the
 * browser before upload. Redrawing it also drops the photo's metadata, such as
 * the GPS location phones save in pictures.
 */
async function toSquare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE,
  );
  bitmap.close();
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Safari can't make WebP and hands back a PNG instead; use JPEG there.
  const webp = await encode("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("encode failed");
  return jpeg;
}

export default function PhotoPicker({ name, url }: { name: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function pick(file: File | undefined) {
    if (!file) return;
    setMessage(null);
    start(async () => {
      let blob: Blob;
      try {
        blob = await toSquare(file);
      } catch {
        setMessage("We couldn't read that photo. Try a JPG or PNG.");
        return;
      }
      setPreview(URL.createObjectURL(blob));
      const form = new FormData();
      form.append("photo", blob, "photo");
      const res = await uploadPhoto(form);
      if (res.error) {
        setPreview(null);
        setMessage(res.error);
      }
      if (input.current) input.current.value = "";
    });
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar name={name || "?"} url={preview ?? url} size="lg" />
      <div className="space-y-1 text-sm">
        <div className="flex gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="rounded-full border border-gray-300 px-3 py-1.5 font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            {pending ? "Uploading…" : url ? "Change photo" : "Add a photo"}
          </button>
          {url && !pending && (
            <button
              type="button"
              onClick={() => {
                setPreview(null);
                start(() => removePhoto());
              }}
              className="text-gray-500 hover:text-red-700"
            >
              Remove
            </button>
          )}
        </div>
        <p className="text-xs text-gray-500" aria-live="polite">
          {message ?? "Optional. Only signed-in players can see it."}
        </p>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
