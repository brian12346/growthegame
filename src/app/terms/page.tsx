import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/legal/LegalPage";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The rules for using Grow the Game.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <p>
        Grow the Game (growthegame.tennis) is a free, community-built site for finding
        tennis courts and people to play with. By using it you agree to these terms. If
        you don&apos;t agree, please don&apos;t use the site.
      </p>

      <h2>Accounts</h2>
      <ul>
        <li>You need to be at least 13 to make a player account. If you&apos;re under 18, get a parent or guardian&apos;s OK first.</li>
        <li>One account per person, and be yourself: no fake profiles or pretending to be someone else.</li>
        <li>You&apos;re responsible for what happens on your account. Keep your email account secure.</li>
      </ul>

      <h2>Be a good partner</h2>
      <p>Grow the Game only works if people feel welcome. Don&apos;t:</p>
      <ul>
        <li>harass, threaten, bully or discriminate against anyone</li>
        <li>post anything sexual, hateful, violent or illegal</li>
        <li>use the site to sell things, advertise or spam</li>
        <li>collect other players&apos; information, scrape the site, or try to get around its privacy and blocking features</li>
        <li>post anyone else&apos;s personal information</li>
      </ul>
      <p>
        If someone breaks these rules, please use &quot;Block or report&quot; on their
        profile. We may remove content or suspend accounts that break these terms, with or
        without notice.
      </p>

      <h2>Playing with people you meet here</h2>
      <p>
        We don&apos;t run background checks or verify who players are, levels included.
        Use good judgment: meet at public courts, tell someone where you&apos;re going, and
        leave if anything feels wrong. You&apos;re responsible for your own safety and for
        your interactions with other players. Grow the Game isn&apos;t responsible for
        what players do on or off the site.
      </p>

      <h2>Court information</h2>
      <p>
        Court details come from OpenStreetMap and other public sources, and may be wrong
        or out of date. Courts can be private, closed, or need a reservation or fee. Check
        with the court before you go, and follow its rules.
      </p>

      <h2>Your content</h2>
      <p>
        You own what you put in your profile. You give us permission to store it and show
        it to other signed-in players so the site can work. You can change or hide it at
        any time.
      </p>
      <p>
        You also own the reviews and photos you add to courts. You give us permission to
        store them, resize them and show them to everyone on Grow the Game. Only post photos
        you took yourself, of the courts rather than people. You can delete them at any time.
      </p>

      <h2>The code</h2>
      <p>
        The site&apos;s code is open source under the{" "}
        <a href="https://github.com/brian12346/growthegame/blob/main/LICENSE" target="_blank" rel="noreferrer">
          Apache 2.0 license
        </a>
        . That license covers the code, not player data. Court data from OpenStreetMap is
        available under the{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">ODbL</a>.
      </p>

      <h2>No warranty</h2>
      <p>
        Grow the Game is provided &quot;as is&quot;, without warranties of any kind. To the
        fullest extent the law allows, Grow the Game and the people who build it are not
        liable for any damages arising from your use of the site, including injuries or
        disputes with other players.
      </p>

      <h2>Changes</h2>
      <p>
        We may update these terms as the site grows. We&apos;ll change the date at the top,
        and tell signed-in players about big changes. See also our{" "}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>Contact</h2>
      <p>
        Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </LegalPage>
  );
}
