import CourtFinder from "@/components/CourtFinder";
import { usingSampleData } from "@/lib/data";

const USA = { lat: 39.5, lng: -98.35, zoom: 3.6 };
const RHODE_ISLAND = { lat: 41.7, lng: -71.5, zoom: 9 };

export default function Home() {
  const sampleMode = usingSampleData();
  return (
    <main className="flex h-[calc(100dvh-3.5rem)] flex-col">
      <h1 className="sr-only">Find tennis courts near you</h1>
      <CourtFinder initialView={sampleMode ? RHODE_ISLAND : USA} sampleMode={sampleMode} />
    </main>
  );
}
