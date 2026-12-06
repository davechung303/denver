import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { NEIGHBORHOODS, CATEGORIES } from "@/lib/neighborhoods";
import { EVENT_GUIDES } from "@/lib/eventGuides";
import { COMPARISONS } from "@/lib/stayComparisons";

// Static one-off routes. ISR cache survives a deploy, so anything whose copy
// changed has to be revalidated explicitly or it keeps serving the old build.
const HOTEL_PAGES = [
  "great-american-beer-festival", "best-value-denver", "near-anschutz", "near-ball-arena", "near-botanic-gardens",
  "near-cherry-creek", "near-convention-center", "near-coors-field",
  "near-denver-airport", "near-denver-zoo", "near-elitch-gardens", "near-empower-field",
  "near-fiddlers-green", "near-mission-ballroom", "near-national-western", "near-red-rocks", "near-union-station",
  "hilton-denver", "marriott-denver", "hyatt-denver", "denver-airport-park-and-fly",
];
const EVENT_PAGES = [
  "ball-arena", "coors-field", "dicks-sporting-goods-park", "empower-field",
  "fiddlers-green", "mission-ballroom", "ogden-theatre", "paramount-theatre", "red-rocks",
];

export async function GET(req: Request) {
  const auth = req.headers.get("Authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidatePath("/");
  revalidatePath("/denver");
  revalidatePath("/denver/hidden-gems");
  revalidatePath("/denver/experiences");
  revalidatePath("/denver/best-things-to-do");
  revalidatePath("/denver/where-to-stay");
  revalidatePath("/denver/best-steakhouses");
  revalidatePath("/denver/best-pizza");
  revalidatePath("/denver/best-sushi");
  revalidatePath("/denver/best-burgers");
  revalidatePath("/denver/best-bars");
  revalidatePath("/denver/best-coffee");
  revalidatePath("/denver/best-mexican-food");
  revalidatePath("/denver/for-foodies");
  revalidatePath("/denver/airport-train");
  revalidatePath("/denver/hotel-costs");
  revalidatePath("/denver/altitude");
  revalidatePath("/denver/denver-airport-shuttle");
  revalidatePath("/denver/red-rocks-shuttle");
  revalidatePath("/denver/coors-field-parking");
  revalidatePath("/denver/things-to-do");
  revalidatePath("/denver/is-downtown-denver-safe");
  revalidatePath("/denver/hotel-parking");
  revalidatePath("/denver/hotel-free-parking");
  revalidatePath("/denver/bachelorette-party-hotels");
  revalidatePath("/denver/mountain-view-hotels");
  revalidatePath("/denver/pet-friendly-hotels");
  revalidatePath("/denver/new-hotels-in-denver");
  revalidatePath("/denver/hotels-near-light-rail");
  revalidatePath("/denver/resort-fees");
  revalidatePath("/denver/ski-basecamp");
  revalidatePath("/denver/den-layover");
  revalidatePath("/denver/red-rocks-what-to-know");
  // Derived so a new stay comparison is covered the moment it ships.
  for (const c of COMPARISONS) revalidatePath(`/denver/where-to-stay/${c.slug}`);
  // Derived so a new event guide is covered the moment it ships.
  for (const e of EVENT_GUIDES) revalidatePath(`/hotels/${e.slug}`);
  revalidatePath("/hotels");
  for (const slug of HOTEL_PAGES) revalidatePath(`/hotels/${slug}`);
  for (const slug of EVENT_PAGES) revalidatePath(`/events/${slug}`);
  revalidatePath("/articles");
  revalidatePath("/articles/page/[page]", "page");
  revalidatePath("/articles/[slug]", "page");
  revalidatePath("/videos");
  revalidatePath("/events");
  // Every page of the dynamic neighborhood routes, whatever its URL. This is
  // what reaches compound-category URLs (/restaurants-mexican_restaurant/...)
  // and the old URLs of places that moved neighborhoods: without it they keep
  // serving their cached page instead of redirecting to the new one.
  revalidatePath("/denver/[neighborhood]", "page");
  revalidatePath("/denver/[neighborhood]/[category]", "page");
  revalidatePath("/denver/[neighborhood]/[category]/[slug]", "page");
  for (const n of NEIGHBORHOODS) {
    revalidatePath(`/denver/${n.slug}`);
    for (const c of CATEGORIES) {
      revalidatePath(`/denver/${n.slug}/${c.slug}`);
      // Revalidate all place detail pages under this neighborhood+category
      revalidatePath(`/denver/${n.slug}/${c.slug}/[slug]`, "page");
    }
  }

  return NextResponse.json({ ok: true });
}
