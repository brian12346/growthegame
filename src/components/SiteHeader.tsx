import Link from "next/link";

export default function SiteHeader() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 bg-white px-4">
      <Link href="/" className="flex items-center gap-2 font-bold tracking-tight text-gray-900">
        <span aria-hidden className="text-xl">🎾</span>
        <span>Grow the Game</span>
      </Link>
      <nav className="flex items-center gap-4 text-sm text-gray-600">
        <Link href="/" className="hover:text-gray-900">
          Find courts
        </Link>
        <a
          href="https://github.com/brian12346/growthegame"
          className="hover:text-gray-900"
          target="_blank"
          rel="noreferrer"
        >
          Contribute
        </a>
      </nav>
    </header>
  );
}
