import { redirect } from "next/navigation";

// Short link for the "Clubs to join" view of the court map. The map starts
// from the visitor's approximate location, so San Diego visitors land on
// San Diego clubs.
export default function ClubsPage() {
  redirect("/courts?view=clubs");
}
