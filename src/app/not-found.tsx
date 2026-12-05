import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl flex-1 px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">We couldn&apos;t find that court</h1>
      <p className="mt-2 text-gray-600">It may have moved or been merged with another listing.</p>
      <Link
        href="/courts"
        className="mt-6 inline-block rounded-full bg-green-700 px-5 py-2 font-semibold text-white hover:bg-green-800"
      >
        Find courts near you
      </Link>
    </main>
  );
}
