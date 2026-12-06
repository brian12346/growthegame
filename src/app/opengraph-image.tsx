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
          <svg width="84" height="84" viewBox="0 0 48 48">
            <path d="M24 46.5C24 39 23 33 24 27" fill="none" stroke="#2fa66a" strokeWidth="2.8" strokeLinecap="round"/>
            <path d="M23.6 39.5C22.6 33.6 17.6 30.6 11 31.6c1.4 5.8 6.2 8.6 12.6 7.9Z" fill="#2fa66a"/>
            <path d="M24 34.2c1-4.6 5.2-7 10.8-6.2-1.2 4.8-5.2 7-10.8 6.2Z" fill="#2fa66a"/>
            <circle cx="24" cy="14.5" r="12.5" fill="#dcf34a"/>
            <path d="M14.6 6.6c3.9 3.4 3.9 12.4 0 15.8M33.4 6.6c-3.9 3.4-3.9 12.4 0 15.8" fill="none" stroke="#0e3b2e" strokeWidth="2.4" strokeLinecap="round"/>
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
