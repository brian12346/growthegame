import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Grow the Game collects, why, and how to delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <p>
        Grow the Game (growthegame.tennis) is a free, open-source project to help more
        people play tennis. This page explains what we collect, why, and what you can do
        about it. The short version: we collect as little as we can, we never sell your
        data, and we don&apos;t show ads.
      </p>

      <h2>If you just look for courts</h2>
      <p>
        You can use the court map and court pages without an account. We don&apos;t use
        analytics or advertising trackers. Like any website, our host keeps standard
        server logs (such as IP address and browser type) for security and to keep the
        site running. Map tiles are loaded from OpenFreeMap, which sees your IP address
        when your browser requests them. If you use &quot;near me&quot;, your location
        stays in your browser and is only used to move the map. We don&apos;t store it.
      </p>

      <h2>If you make a player account</h2>
      <p>To let you find hitting partners, we store:</p>
      <ul>
        <li>
          <strong>Your email address</strong>, so you can sign in. If you sign in with
          Google, Google also shares your name and profile picture with our sign-in
          provider. Your email is never shown to other players.
        </li>
        <li>
          <strong>Your player profile</strong>: the name you choose, an optional photo, your NTRP level, what
          you like to play, when you&apos;re usually free, and an optional short bio.
        </li>
        <li>
          <strong>Your home courts</strong>: up to five courts you pick, and whether
          you play at each as a member, a guest, or because it&apos;s public. Other
          players see the courts you choose to show; hidden ones are only for you.
        </li>
        <li>
          <strong>Your address, only if you add it</strong>. It&apos;s optional and only
          you can see it. We send it once to the US Census Bureau&apos;s free address
          lookup to turn it into a map point, and use that point to show courts and
          players near you. If you choose to count your home as a playing spot, other
          players see only your city and a distance rounded to the mile, never the
          address. Clear the box on your profile to delete it.
        </li>
        <li>
          <strong>Hit requests and messages</strong> you send or receive. Only you and the
          other player can see them on the site. The people who run Grow the Game can
          look at them to investigate a report or a safety problem.
        </li>
        <li>
          <strong>Safety records</strong>: players you block, and reports you send or that
          are sent about you.
        </li>
        <li>
          <strong>A sign-in cookie</strong>, which keeps you signed in. We don&apos;t use
          cookies for anything else.
        </li>
      </ul>

      <h2>Who can see your profile</h2>
      <ul>
        <li>Only other signed-in players. Search engines and logged-out visitors can&apos;t.</li>
        <li>Players you block, and players who block you, can&apos;t see each other.</li>
        <li>
          You can hide your profile from search at any time with &quot;Show me in partner
          search&quot; on your profile page.
        </li>
        <li>Reports are only seen by the people who run Grow the Game.</li>
      </ul>

      <h2>Services we use</h2>
      <p>We use a few service providers to run the site. They process data only to provide their service to us:</p>
      <ul>
        <li><strong>Supabase</strong>: database and sign in</li>
        <li><strong>Netlify</strong>: website hosting</li>
        <li><strong>Google</strong>: only if you choose &quot;Continue with Google&quot;</li>
        <li><strong>OpenFreeMap</strong>: map tiles</li>
      </ul>
      <p>
        Court information comes from{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>{" "}
        and other public sources. It&apos;s about places, not people.
      </p>

      <h2>What we don&apos;t do</h2>
      <ul>
        <li>We don&apos;t sell or rent your personal information.</li>
        <li>We don&apos;t show ads or share your data with advertisers.</li>
        <li>We don&apos;t send marketing email. We only email you sign-in links you ask for.</li>
      </ul>

      <h2>Your choices</h2>
      <ul>
        <li>Edit or hide your profile at any time on <Link href="/profile">your profile page</Link>.</li>
        <li>
          To delete your account and everything linked to it, or to get a copy of your
          data, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> from the
          address you signed in with. We&apos;ll do it within 30 days.
        </li>
      </ul>

      <h2>Kids</h2>
      <p>
        Player accounts are for people 13 and older. If you&apos;re under 18, please get a
        parent or guardian&apos;s OK first. If you think a child under 13 has made an
        account, email us and we&apos;ll delete it.
      </p>

      <h2>Security</h2>
      <p>
        Access to player data is enforced by rules in the database itself, so each player
        can only see what they&apos;re allowed to see. Our code is public on{" "}
        <a href="https://github.com/brian12346/growthegame" target="_blank" rel="noreferrer">GitHub</a>,
        so anyone can check how it works. No system is perfectly secure, and if something
        goes wrong we&apos;ll tell affected players.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy, we&apos;ll update the date at the top. For big changes,
        we&apos;ll tell signed-in players on the site.
      </p>

      <h2>Contact</h2>
      <p>
        Questions? Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
