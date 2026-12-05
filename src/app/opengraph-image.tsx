import { ImageResponse } from "next/og";

export const alt = "Grow the Game: get more people playing tennis.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0e3b2e",
          color: "white",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 40, fontWeight: 800 }}>
          <svg width="72" height="72" viewBox="0 0 40 40">
            <path d="M20 9.5c0-4 2.6-7 7.8-7.5.3 4.9-2.5 7.6-7.8 7.5Z" fill="#2fa66a" />
            <path d="M20 9.6c-.2-3-2-5-5.4-5.4-.2 3.4 1.7 5.2 5.4 5.4Z" fill="#2fa66a" />
            <circle cx="20" cy="24" r="14" fill="#dcf34a" />
            <path
              d="M8.4 16.4c4.6 4 4.6 11.2 0 15.2M31.6 16.4c-4.6 4-4.6 11.2 0 15.2"
              fill="none"
              stroke="#0e3b2e"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span>Grow the Game</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, fontWeight: 800, lineHeight: 1 }}>
          <span>Get more people</span>
          <span style={{ display: "flex" }}>
            playing&nbsp;<span style={{ color: "#dcf34a" }}>tennis.</span>
          </span>
        </div>
        <div style={{ fontSize: 28, color: "rgba(255,255,255,0.7)" }}>
          Find a partner · Find a court · Lessons · Gear · growthegame.tennis
        </div>
      </div>
    ),
    size,
  );
}
