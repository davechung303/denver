import type { Metadata } from "next";
import Link from "next/link";
import { getPlaces, isRealHotel, photoUrl } from "@/lib/places";
import BookYourTrip from "@/components/BookYourTrip";
import { fitTitle, fitDescription } from "@/lib/seo";

export const revalidate = 86400;

export const metadata: Metadata = {
  // Deliberately NOT "Where to Stay in Denver" — that is the pillar's query.
  // This page is the directory that feeds it.
  title: fitTitle("Denver Hotel Guides by Venue & Neighborhood"),
  description:
    fitDescription("Every Denver hotel guide on the site: one for each major venue, from Coors Field and Ball Arena to Red Rocks and the airport, plus neighborhood guides."),
  alternates: { canonical: "https://davelovesdenver.com/hotels" },
  openGraph: {
    title: "Denver Hotel Guides by Venue & Neighborhood",
    description: "Every Denver hotel guide on the site, indexed by venue and by neighborhood.",
    url: "https://davelovesdenver.com/hotels",
  },
};

type Venue = { href: string; name: string; blurb: string; nb: string };
type Group = { title: string; venues: Venue[] };

const GROUPS: Group[] = [
  {
    title: "Sports & Big Events",
    venues: [
      { href: "/hotels/great-american-beer-festival", name: "Great American Beer Festival", blurb: "GABF 2026 moved to Ruby Hill — new venue, new plan.", nb: "baker" },
      { href: "/hotels/national-western-stock-show", name: "National Western Stock Show", blurb: "Sixteen days each January. The free shuttle nobody finds.", nb: "five-points" },
      { href: "/hotels/colfax-marathon", name: "Colfax Marathon", blurb: "6am City Park start, 5am road closures. Book accordingly.", nb: "uptown" },
      { href: "/hotels/denver-march-powwow", name: "Denver March Powwow", blurb: "Same campus as the Stock Show. The 2027 dates aren't out yet.", nb: "five-points" },
      { href: "/hotels/denver-st-patricks-day-parade", name: "Denver St. Patrick's Day Parade", blurb: "Step off is 19th & Wynkoop. LoDo hotels are on the route.", nb: "lodo" },
      { href: "/hotels/denver-pridefest", name: "Denver PrideFest", blurb: "It left Civic Center Park. The festival is on 16th Street now.", nb: "downtown" },
      { href: "/hotels/near-union-station", name: "Union Station", blurb: "The airport train from the door — walk-timed.", nb: "lodo" },
      { href: "/hotels/near-coors-field", name: "Coors Field", blurb: "Rockies games — walkable LoDo hotels.", nb: "lodo" },
      { href: "/hotels/near-ball-arena", name: "Ball Arena", blurb: "Nuggets, Avalanche & concerts.", nb: "lodo" },
      { href: "/hotels/near-empower-field", name: "Empower Field at Mile High", blurb: "Broncos games & stadium shows.", nb: "jefferson-park" },
      { href: "/hotels/near-national-western", name: "National Western Complex", blurb: "The Stock Show, rodeos & events.", nb: "rino" },
    ],
  },
  {
    title: "Concerts & Amphitheaters",
    venues: [
      { href: "/hotels/near-red-rocks", name: "Red Rocks Amphitheatre", blurb: "Morrison, Lakewood & shuttle options.", nb: "denver-suburbs" },
      { href: "/hotels/near-mission-ballroom", name: "Mission Ballroom", blurb: "RiNo's best mid-size venue.", nb: "rino" },
      { href: "/hotels/near-fiddlers-green", name: "Fiddler's Green Amphitheatre", blurb: "The DTC chain-hotel cluster.", nb: "tech-center" },
    ],
  },
  {
    title: "By Hotel Brand",
    venues: [
      { href: "/hotels/denver-airport-park-and-fly", name: "DIA Park-and-Fly Hotels", blurb: "Leave the car while you fly — and when DEN's lots are cheaper.", nb: "airport" },
      { href: "/hotels/hilton-denver", name: "Hilton Hotels in Denver", blurb: "Every Hilton-family hotel, and when to book direct.", nb: "downtown" },
      { href: "/hotels/marriott-denver", name: "Marriott Hotels in Denver", blurb: "Bonvoy brands compared, Courtyard to Westin.", nb: "downtown" },
      { href: "/hotels/hyatt-denver", name: "Hyatt Hotels in Denver", blurb: "Grand Hyatt, Hyatt Regency, Thompson and the rest.", nb: "downtown" },
    ],
  },
  {
    title: "Attractions & Family",
    venues: [
      { href: "/hotels/near-denver-zoo", name: "Denver Zoo & City Park", blurb: "Zoo, museum & Jazz in the Park — Uptown stays.", nb: "uptown" },
      { href: "/hotels/near-botanic-gardens", name: "Denver Botanic Gardens", blurb: "Cap Hill & Cherry Creek options.", nb: "capitol-hill" },
      { href: "/hotels/near-elitch-gardens", name: "Elitch Gardens", blurb: "Theme-park stays with a pool.", nb: "jefferson-park" },
    ],
  },
  {
    title: "Business, Airport & Medical",
    venues: [
      { href: "/hotels/near-convention-center", name: "Colorado Convention Center", blurb: "Walkable downtown conference hotels.", nb: "downtown" },
      { href: "/hotels/near-denver-airport", name: "Denver Airport (DEN)", blurb: "Early flights, late arrivals & shuttles.", nb: "airport" },
      { href: "/hotels/near-anschutz", name: "Anschutz Medical Campus", blurb: "Convenient stays for medical visits.", nb: "denver-suburbs" },
      { href: "/hotels/near-cherry-creek", name: "Cherry Creek", blurb: "Denver's nicest luxury & boutique hotels.", nb: "cherry-creek" },
    ],
  },
];

const ALL_HREFS = GROUPS.flatMap((g) => g.venues.map((v) => v.href));

// Fetch a distinct hotel photo per venue (keyed by href) so cards are image-backed
// and no two venues sharing a neighborhood show the same image. Falls back to a
// gradient where none exists.
async function getVenuePhotos(): Promise<Record<string, string>> {
  const all = GROUPS.flatMap((g) => g.venues);
  const byNb: Record<string, typeof all> = {};
  for (const v of all) (byNb[v.nb] ??= []).push(v);
  const out: Record<string, string> = {};
  await Promise.all(Object.entries(byNb).map(async ([nb, venues]) => {
    const photos = (await getPlaces(nb, "hotels"))
      .filter(isRealHotel)
      .filter((h) => h.photos?.[0])
      .map((h) => photoUrl(h.photos![0]));
    venues.forEach((v, i) => { out[v.href] = photos[i] ?? photos[0] ?? ""; });
  }));
  return out;
}

export default async function HotelsHubPage() {
  const photos = await getVenuePhotos();

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://davelovesdenver.com" },
          { "@type": "ListItem", position: 2, name: "Hotels", item: "https://davelovesdenver.com/hotels" },
        ]},
        { "@context": "https://schema.org", "@type": "CollectionPage",
          name: "Where to Stay in Denver",
          description: "A local's index of the best hotels near every major Denver venue, plus neighborhood guides.",
          url: "https://davelovesdenver.com/hotels",
          hasPart: ALL_HREFS.map((h) => ({ "@type": "WebPage", url: `https://davelovesdenver.com${h}` })),
          speakableSpecification: { "@type": "SpeakableSpecification", cssSelector: ["[data-speakable]"] },
        },
      ])}} />

      <section className="bg-denver-navy text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <nav className="flex items-center gap-2 text-sm text-white/50 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white/80">Hotels</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">Where to Stay</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>Denver Hotel Guides</h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>
            Every hotel guide on the site, organised by what brought you here — a Rockies game, a Red Rocks show, a conference, an early flight. If you&apos;re still choosing an area rather than an event, start with{" "}
            <Link href="/denver/where-to-stay" className="text-denver-amber hover:underline">where to stay in Denver</Link>.
          </p>
        </div>
      </section>

      {/* Expedia stays + flights search — dated searches convert better than a bare hotel-search handoff */}
      <BookYourTrip
        pubref="hotels-hub"
        heading="Have your dates?"
        blurb="Run a live price check across Denver hotels and flights first — then use the guides below to pick the right area."
      />

      {/* Venue groups — image-backed cards */}
      {GROUPS.map((group) => (
        <section key={group.title} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-6">{group.title}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {group.venues.map((v) => {
              const img = photos[v.href];
              return (
                <Link key={v.href} href={v.href}
                  className="group relative overflow-hidden rounded-2xl aspect-[4/3] flex flex-col justify-end p-5 text-white hover:scale-[1.02] transition-transform duration-200"
                >
                  {img ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img decoding="async" src={img} alt={`Hotels near ${v.name}`} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-denver-navy to-slate-700" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/10 group-hover:from-black/75 transition-all" />
                  <div className="relative z-10">
                    <h3 className="text-lg font-bold leading-tight">Hotels near {v.name}</h3>
                    <p className="mt-1 text-sm text-white/80 leading-snug line-clamp-2">{v.blurb}</p>
                    <span className="mt-2 inline-flex items-center text-xs font-semibold text-denver-amber">View hotels &rarr;</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}

      {/* Neighborhood guide + value */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link href="/denver/where-to-stay"
            className="group bg-denver-navy text-white rounded-2xl p-8 hover:bg-denver-navy/90 transition-colors">
            <h2 className="text-2xl font-bold">Where to Stay by Neighborhood</h2>
            <p className="mt-2 text-white/70 text-sm leading-relaxed">Prefer to pick an area first? The full neighborhood guide — LoDo, RiNo, Cherry Creek, Cap Hill and more — with the trade-offs of each.</p>
            <span className="mt-4 inline-flex items-center text-sm font-semibold text-denver-amber">Read the neighborhood guide &rarr;</span>
          </Link>
          <Link href="/hotels/best-value-denver"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 hover:border-denver-amber transition-colors">
            <h2 className="text-2xl font-bold group-hover:text-denver-amber transition-colors">Best-Value Hotels in Denver</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm leading-relaxed">The highest-rated hotels for the money across the city — where to get the most without overpaying downtown.</p>
            <span className="mt-4 inline-flex items-center text-sm font-semibold text-denver-amber">See best value &rarr;</span>
          </Link>
        </div>
      </section>

      {/* Planning guides */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-2xl font-bold mb-6">Denver Trip Planning Guides</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Link href="/denver/coors-field-parking"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Coors Field Parking Guide</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Where to park for a Rockies game, what it costs, and how to skip the hassle entirely.</p>
          </Link>
          <Link href="/denver/hotel-parking"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">What Hotel Parking Costs</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">$42 to $70 a night downtown, published hotel by hotel — and the garage charging $23 for the same 24 hours.</p>
          </Link>
          <Link href="/denver/bachelorette-party-hotels"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Group &amp; Bachelorette Weekends</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Most Denver rooms cap at four adults. Here&apos;s what actually sleeps six or eight.</p>
          </Link>
          <Link href="/denver/hotels-near-light-rail"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Hotels Near Light Rail</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">The downtown lines are suspended. Which stations still work, walk-timed hotel by hotel.</p>
          </Link>
          <Link href="/denver/new-hotels-in-denver"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">New Hotels in Denver</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Five have opened in twenty months, not the dozen the lists claim &mdash; plus what&apos;s paused and what closed.</p>
          </Link>
          <Link href="/denver/pet-friendly-hotels"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Pet-Friendly Hotels</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Five charge $0 for dogs. Every pet fee and weight limit, confirmed by phone.</p>
          </Link>
          <Link href="/denver/mountain-view-hotels"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Hotels With Mountain Views</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Only four hotels sell a room named for the view. Some of the famous ones advertise the opposite.</p>
          </Link>
          <Link href="/denver/hotel-free-parking"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Where Parking Is Actually Free</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">No downtown hotel, and not the airport strip either &mdash; whatever the booking sites tell you.</p>
          </Link>
          <Link href="/denver/is-downtown-denver-safe"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Is Downtown Denver Safe?</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Police district data, what changed at Union Station, and why the hour matters more than the block.</p>
          </Link>
          <Link href="/denver/resort-fees"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Do Denver Hotels Charge Resort Fees?</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Some do, most downtown flags don&apos;t — and the law changed in 2025 and again in 2026.</p>
          </Link>
          <Link href="/denver/red-rocks-what-to-know"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Red Rocks: The Rules Nobody Tells You</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Bag size, no re-entry, the overnight rule, and 193 steps at 6,450 feet.</p>
          </Link>
          <Link href="/denver/ski-basecamp"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Denver as a Ski Basecamp</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Verified distances, the ski train, the Snowstang bus, and when I-70 actually jams.</p>
          </Link>
          <Link href="/denver/den-layover"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Leaving DEN on a Layover</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">About three and a half hours of overhead. Here&apos;s the layover length that makes it worth it.</p>
          </Link>
          <Link href="/denver/red-rocks-shuttle"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Red Rocks Shuttle Guide</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">How to get to a show without driving — shuttles from downtown, costs, and why locals skip the car.</p>
          </Link>
          <Link href="/denver/denver-airport-shuttle"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Denver Airport Shuttle Guide</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">DEN to downtown, your hotel, or the mountains — the train, shuttles, and rideshare compared.</p>
          </Link>
          <Link href="/events"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Denver Events Calendar</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Concerts, games and shows — line up your stay with what&apos;s on while you&apos;re in town.</p>
          </Link>
          <Link href="/denver/things-to-do"
            className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:border-denver-amber transition-colors">
            <h3 className="font-bold group-hover:text-denver-amber transition-colors">Things to Do in Denver</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">Attractions, tours and experiences to fill the days around your event.</p>
          </Link>
        </div>
      </section>
    </>
  );
}
