import Link from "next/link";
import CourtLines from "@/components/brand/CourtLines";
import { LogoMark } from "@/components/brand/Logo";
import HeroSearch from "@/components/HeroSearch";
import { accountsEnabled } from "@/lib/supabase-server";

const GITHUB = "https://github.com/brian12346/growthegame";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <WhatYouCanDo />
      <Mission />
      <Principles />
      <BuildWithUs />
    </main>
  );
}

function Hero() {
  return (
    <section className="relative isolate bg-court text-white">
      {/* Court lines + ball, purely decorative */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_40%,#1f7a5c_0%,transparent_60%)] opacity-60" />
        <CourtLines className="absolute top-1/2 left-1/2 w-[160%] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-12 text-white/10 md:left-[72%] md:w-[95%]" />
        <LogoMark className="absolute top-[14%] right-[10%] hidden h-32 w-32 rotate-6 drop-shadow-2xl md:block lg:right-[16%] lg:h-44 lg:w-44" />
      </div>

      <div className="mx-auto max-w-6xl px-6 pt-16 pb-20 md:pt-24 md:pb-28">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium tracking-wide text-white/80 uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-optic" aria-hidden />
          Free · Open source · Built by players
        </p>
        <h1 className="mt-6 font-display text-5xl leading-[0.95] font-extrabold tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
          Get more people
          <br />
          playing <span className="text-optic">tennis.</span>
        </h1>
        <p className="mt-6 max-w-xl text-lg text-white/75 md:text-xl">
          Find a partner. Find a court. Get a lesson, or give one. Get the gear. Grow the Game is
          free, open source and built by the tennis community. Start with a court near you.
        </p>
        <div className="mt-8">
          <HeroSearch />
        </div>
      </div>
    </section>
  );
}

const PILLARS: {
  eyebrow: string;
  live: boolean;
  title: string;
  body: string;
  cta?: { label: string; href: string };
}[] = [
  {
    eyebrow: "Coming soon",
    live: false,
    title: "Find a partner",
    body: "Make a profile with your level and when you like to play, and find people nearby who want to rally.",
  },
  {
    eyebrow: "Live now",
    live: true,
    title: "Find a court",
    body: "Public parks, schools and clubs on one map, with lights, surfaces, fees and how to book.",
    cta: { label: "Open the map", href: "/courts" },
  },
  {
    eyebrow: "Coming soon",
    live: false,
    title: "Get a lesson, or give one",
    body: "Find a coach or clinic near you. Teaching pros and volunteers can list their sessions.",
  },
  {
    eyebrow: "Coming soon",
    live: false,
    title: "Get gear",
    body: "Racquets, balls and shoes for every budget, including used and donated gear for new players.",
  },
];

function WhatYouCanDo() {
  // Partner finding is live wherever player accounts are configured.
  const pillars = accountsEnabled()
    ? PILLARS.map((p) =>
        p.title === "Find a partner"
          ? { ...p, eyebrow: "Live now", live: true, cta: { label: "Find players", href: "/players" } }
          : p,
      )
    : PILLARS;
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <h2 className="max-w-2xl font-display text-3xl font-bold tracking-tight text-court md:text-4xl">
          Everything it takes to get on court
        </h2>
        {/* Wire each "coming soon" card to its page as it ships. */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <Card
              key={p.title}
              eyebrow={p.eyebrow}
              title={p.title}
              body={p.body}
              cta={p.cta}
              accent={p.live ? "bg-optic text-court" : "bg-sprout/15 text-court"}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function Card({
  eyebrow,
  title,
  body,
  cta,
  accent,
}: {
  eyebrow: string;
  title: string;
  body: string;
  cta?: { label: string; href: string; external?: boolean };
  accent: string;
}) {
  return (
    <div className="flex flex-col rounded-3xl border border-court/10 bg-chalk p-7">
      <span className={`self-start rounded-full px-2.5 py-1 text-xs font-semibold ${accent}`}>
        {eyebrow}
      </span>
      <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-court">{title}</h2>
      <p className="mt-2 flex-1 text-ink/70">{body}</p>
      {cta &&
        (cta.external ? (
          <a href={cta.href} className="mt-6 font-semibold text-court-500 hover:text-court">
            {cta.label} →
          </a>
        ) : (
          <Link href={cta.href} className="mt-6 font-semibold text-court-500 hover:text-court">
            {cta.label} →
          </Link>
        ))}
    </div>
  );
}

function Mission() {
  return (
    <section id="mission" className="scroll-mt-14 bg-chalk">
      <div className="mx-auto max-w-4xl px-6 py-20 md:py-28">
        <p className="text-sm font-semibold tracking-widest text-sprout uppercase">Our mission</p>
        <p className="mt-5 font-display text-4xl leading-tight font-bold tracking-tight text-court md:text-6xl">
          One mission: get more people playing tennis.
        </p>
        <div className="mt-8 max-w-2xl space-y-4 text-lg text-ink/75">
          <p>
            Tennis is a sport for life. It&apos;s cheap to start, there are public courts in
            nearly every town, and a good rally feels great at any level. But people drop off
            before they ever get going, because they need four things and none of them are easy
            to find: someone to play with, somewhere to play, someone to learn from, and the gear.
          </p>
          <p>
            Grow the Game puts all four in one place, for free. It&apos;s open source and built by
            the people who play, so every player who joins makes it better for the next one.
          </p>
        </div>
      </div>
    </section>
  );
}

const PRINCIPLES = [
  {
    title: "Free for everyone",
    body: "No paywalls and no ads in the way of finding a court. Tennis should be easy to start.",
  },
  {
    title: "Open source",
    body: "The whole site is Apache 2.0 licensed. Anyone can read it, improve it or run it.",
  },
  {
    title: "Open data",
    body: "Courts come from OpenStreetMap, so a fix made by one player helps every map.",
  },
  {
    title: "Every level welcome",
    body: "First-timers, comeback players and 4.5s alike. Everyone was a beginner once.",
  },
];

function Principles() {
  return (
    <section className="bg-white">
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-24">
        <h2 className="font-display text-3xl font-bold tracking-tight text-court md:text-4xl">
          How we play
        </h2>
        <dl className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map((p, i) => (
            <div key={p.title} className="border-t-2 border-court pt-4">
              <span className="font-mono text-xs text-sprout">0{i + 1}</span>
              <dt className="mt-1 text-lg font-semibold text-court">{p.title}</dt>
              <dd className="mt-1 text-ink/70">{p.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function BuildWithUs() {
  return (
    <section className="bg-white px-6 pb-16 md:pb-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-optic px-8 py-12 md:px-14 md:py-16">
        <CourtLines
          className="pointer-events-none absolute -right-24 -bottom-24 w-[640px] max-w-none text-court/15"
        />
        <div className="relative max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-court md:text-5xl">
            Know a court we&apos;re missing?
          </h2>
          <p className="mt-4 text-lg text-court/80">
            Add it on OpenStreetMap and it shows up here. Developers, designers and data nerds:
            grab an issue on GitHub and help grow the game.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={GITHUB}
              className="rounded-full bg-court px-6 py-3 font-semibold text-white hover:bg-court-700"
            >
              Contribute on GitHub
            </a>
            <a
              href="https://www.openstreetmap.org"
              className="rounded-full border-2 border-court px-6 py-3 font-semibold text-court hover:bg-court hover:text-white"
            >
              Add a court
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
