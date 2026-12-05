import Link from "next/link";
import Logo from "@/components/brand/Logo";

export default function SiteHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-court/10 bg-white px-4">
      <Link href="/" aria-label="Grow the Game home" className="text-lg">
        <Logo markClassName="h-10 w-10" />
      </Link>
      <nav className="flex items-center gap-4 text-sm font-medium text-ink/70">
        <Link href="/courts" className="hover:text-court">
          Find courts
        </Link>
        <Link href="/#mission" className="hidden hover:text-court sm:inline">
          Our mission
        </Link>
        <a
          href="https://github.com/brian12346/growthegame"
          className="hidden hover:text-court sm:inline"
          target="_blank"
          rel="noreferrer"
        >
          Contribute
        </a>
        {/* Sign-in / account menu slots in here once user accounts land. */}
      </nav>
    </header>
  );
}
