import type { Metadata } from "next";
import Logo, { LogoMark, Wordmark } from "@/components/brand/Logo";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Brand kit",
  description: "The Grow the Game logo, colors, type and voice, for contributors and partners.",
};

const COLORS = [
  { name: "Court Green", token: "court", hex: "#0E3B2E", use: "Primary. Dark sections, headings, buttons on light.", dark: true },
  { name: "Optic Yellow", token: "optic", hex: "#DCF34A", use: "The ball. Highlights and the main button on dark." },
  { name: "Sprout", token: "sprout", hex: "#2FA66A", use: "Growth. Small accents, eyebrows, the logo's stem and leaves." },
  { name: "Clay", token: "clay", hex: "#C65D3B", use: "Warm accent. Use sparingly.", dark: true },
  { name: "Chalk", token: "chalk", hex: "#F6F4EC", use: "Warm off-white for alternating sections and cards." },
  { name: "Ink", token: "ink", hex: "#10201A", use: "Body text.", dark: true },
];

const VOICE = [
  {
    is: "Friendly, like the regular at the park who waves you onto the next court.",
    not: "Exclusive, country-club or gatekeepy.",
  },
  { is: "Plain and short. \"Find a court.\" \"Play.\"", not: "Jargon, hype or marketing speak." },
  {
    is: "Encouraging to every level, from first rally to 4.5 league.",
    not: "Assuming everyone already plays.",
  },
  { is: "Open about how it's built and who builds it.", not: "Corporate \"we\" with no faces." },
];

export default function BrandPage() {
  return (
    <main className="flex-1">
      <section className="bg-chalk">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <p className="text-sm font-semibold tracking-widest text-sprout uppercase">Brand kit</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-court md:text-6xl">
            How Grow the Game looks and sounds
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-ink/70">
            For contributors, clubs and anyone spreading the word. The colors are Tailwind tokens in{" "}
            <code className="rounded bg-white px-1.5 py-0.5 text-sm">src/app/globals.css</code> and the
            logo is <code className="rounded bg-white px-1.5 py-0.5 text-sm">src/components/brand/Logo.tsx</code>.
          </p>
        </div>
      </section>

      <Section title="Logo" intro="A young plant whose bloom is a tennis ball: the game, growing. The word “the” is set lighter and in the accent color.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex h-48 items-center justify-center rounded-3xl border border-court/10 bg-white text-3xl">
            <Logo markClassName="h-14 w-14" />
          </div>
          <div className="flex h-48 items-center justify-center rounded-3xl bg-court text-3xl">
            <Logo tone="dark" markClassName="h-14 w-14" />
          </div>
          <div className="flex h-40 items-center justify-center gap-6 rounded-3xl bg-court-700">
            <LogoMark className="h-20 w-20" />
            <span className="text-sm text-white/70">The mark alone, for icons and avatars</span>
          </div>
          <div className="flex h-40 items-center justify-center rounded-3xl border border-court/10 bg-chalk text-4xl">
            <Wordmark />
          </div>
        </div>
        <p className="mt-4 text-sm text-ink/60">
          Give the logo room to breathe, keep the ball yellow and the plant green, and don&apos;t stretch, outline or
          recolor it.
        </p>
      </Section>

      <Section title="Colors" intro="Court Green and Optic Yellow do most of the work. Sprout and Clay are accents.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COLORS.map((c) => (
            <div key={c.token} className="overflow-hidden rounded-2xl border border-court/10">
              <div
                className={`flex h-28 items-end p-4 font-mono text-sm ${c.dark ? "text-white" : "text-court"}`}
                style={{ background: c.hex }}
              >
                {c.hex}
              </div>
              <div className="p-4">
                <p className="font-semibold text-court">{c.name}</p>
                <p className="font-mono text-xs text-sprout">bg-{c.token} · text-{c.token}</p>
                <p className="mt-1 text-sm text-ink/70">{c.use}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Type" intro="Two families, both free on Google Fonts.">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-court/10 p-7">
            <p className="font-mono text-xs text-sprout">font-display · Bricolage Grotesque</p>
            <p className="mt-3 font-display text-5xl font-extrabold tracking-tight text-court">
              Play more tennis.
            </p>
            <p className="mt-2 text-sm text-ink/60">Headlines and big moments. ExtraBold, tight tracking.</p>
          </div>
          <div className="rounded-3xl border border-court/10 p-7">
            <p className="font-mono text-xs text-sprout">font-sans · Geist</p>
            <p className="mt-3 text-xl text-ink">
              Six lighted hard courts, free and first come, first served. Bring your own net strap.
            </p>
            <p className="mt-2 text-sm text-ink/60">Everything else: body, labels, buttons.</p>
          </div>
        </div>
      </Section>

      <Section title="Voice" intro="We sound like a good doubles partner: warm, quick and on your side.">
        <div className="overflow-hidden rounded-3xl border border-court/10">
          <div className="grid grid-cols-2 bg-court text-sm font-semibold text-white">
            <p className="p-4">We are</p>
            <p className="p-4">We aren&apos;t</p>
          </div>
          {VOICE.map((v) => (
            <div key={v.is} className="grid grid-cols-2 border-t border-court/10 text-ink/80">
              <p className="p-4">{v.is}</p>
              <p className="p-4 text-ink/50">{v.not}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-chalk p-5">
            <p className="text-xs font-semibold tracking-widest text-sprout uppercase">Tagline</p>
            <p className="mt-2 font-display text-2xl font-bold text-court">
              Get more people playing tennis.
            </p>
          </div>
          <div className="rounded-2xl bg-chalk p-5">
            <p className="text-xs font-semibold tracking-widest text-sprout uppercase">Mission</p>
            <p className="mt-2 text-court">
              One mission: get more people playing tennis. That means helping them find a partner,
              find a court, get (or give) a lesson, and get gear.
            </p>
          </div>
        </div>
      </Section>
      <SiteFooter />
    </main>
  );
}

function Section({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-14">
      <h2 className="font-display text-3xl font-bold tracking-tight text-court">{title}</h2>
      <p className="mt-2 mb-8 max-w-2xl text-ink/70">{intro}</p>
      {children}
    </section>
  );
}
