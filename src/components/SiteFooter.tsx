import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 bg-white px-4 py-3 text-xs text-gray-500">
      <nav className="mx-auto flex max-w-5xl flex-wrap justify-center gap-x-4 gap-y-1">
        <Link href="/privacy" className="hover:text-gray-800">Privacy</Link>
        <Link href="/terms" className="hover:text-gray-800">Terms</Link>
        <a href="https://github.com/brian12346/growthegame" className="hover:text-gray-800" target="_blank" rel="noreferrer">
          Open source on GitHub
        </a>
      </nav>
    </footer>
  );
}
