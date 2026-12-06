import type { Metadata } from "next";
import Link from "next/link";
import { getHotelPool, type Place } from "@/lib/places";
import { bookingCta } from "@/lib/travelpayouts";
import { VENUES, nearestVenues } from "@/lib/venueProximity";
import { walkMetres, walkMinutes } from "@/lib/venueWalks";
import { BRAND_HUBS, subBrandOf, type BrandKey } from "@/lib/brandHubs";
import HotelSpotlight from "@/components/HotelSpotlight";
import BookYourTrip from "@/components/BookYourTrip";
import { fitTitle, fitDescription } from "@/lib/seo";

// Trips people actually plan around, each tied to a venue guide we already have.
// "Closest" is chosen by straight line and never displayed as a distance; a walk time
// is shown only where the routed dataset has one.
const TRIPS: { label: string; venue: string; radiusMiles: number }[] = [
  { label: "A Convention Center conference", venue: "/hotels/near-convention-center", radiusMiles: 1.5 },
  { label: "The airport train at Union Station", venue: "/hotels/near-union-station", radiusMiles: 1 },
  { label: "An early flight out of DEN", venue: "/hotels/near-denver-airport", radiusMiles: 9 },
  { label: "Shopping and dining in Cherry Creek", venue: "/hotels/near-cherry-creek", radiusMiles: 1.5 },
  { label: "A stay near Anschutz Medical Campus", venue: "/hotels/near-anschutz", radiusMiles: 3 },
];

function miles(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 3958.8;
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(bLat - aLat) / 2) ** 2 + Math.cos(r(aLat)) * Math.cos(r(bLat)) * Math.sin(r(bLng - aLng) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Same shape as the site's ranking score: rating squared, weighted by (capped) review volume.
function quality(p: Place) {
  const r = p.rating ?? 0;
  return r * r * Math.log10(Math.min(p.review_count ?? 0, 5000) + 10);
}

function url(slug: string) {
  return `https://davelovesdenver.com/hotels/${slug}`;
}

export function brandHubMetadata(key: BrandKey): Metadata {
  const hub = BRAND_HUBS[key];
  return {
    title: fitTitle(`${hub.brand} Hotels in Denver: Which One to Book`),
    description: fitDescription(
      `Every ${hub.brand}-family hotel around Denver, compared: which one to book for a conference, the airport, Union Station or Cherry Creek, and when to book direct for ${hub.program} points.`
    ),
    alternates: { canonical: url(hub.slug) },
    openGraph: {
      title: `${hub.brand} Hotels in Denver, Compared`,
      description: `Which ${hub.brand} to book in Denver for your trip, and when booking direct matters for ${hub.program}.`,
      url: url(hub.slug),
    },
  };
}

export default async function BrandHubPage({ brand }: { brand: BrandKey }) {
  const hub = BRAND_HUBS[brand];
  const pool = await getHotelPool();

  // One row per hotel: the same property can be stored under two neighborhood slugs.
  const seen = new Set<string>();
  const hotels = pool
    .map((p) => ({ p, sub: subBrandOf(hub, p.name) }))
    .filter((x): x is { p: Place; sub: string } => x.sub !== null)
    .filter(({ p }) => (seen.has(p.slug) ? false : (seen.add(p.slug), true)))
    .sort((a, b) => quality(b.p) - quality(a.p));

  const bookable = hotels.filter(({ p }) => p.expedia_affiliate_url).map(({ p }) => p);
  const topRated = bookable.slice(0, 4);
  const budget = bookable.filter((p) => p.price_level != null && p.price_level <= 2 && (p.rating ?? 0) >= 4.2).slice(0, 4);

  const picks = TRIPS.map((t) => {
    const v = VENUES.find((x) => x.href === t.venue);
    if (!v) return null;
    const best = bookable
      .map((p) => ({ p, d: miles(p.lat as number, p.lng as number, v.lat, v.lng) }))
      .filter((x) => x.d <= t.radiusMiles)
      .sort((a, b) => a.d - b.d)[0];
    if (!best) return null;
    const m = walkMetres(t.venue, best.p.slug);
    return { ...t, place: best.p, walk: m == null ? null : walkMinutes(m) };
  }).filter((x): x is NonNullable<typeof x> => x !== null);

  const subCount = new Set(hotels.map((h) => h.sub)).size;
  const conference = picks.find((t) => t.venue === "/hotels/near-convention-center");
  const lede =
    hotels.length > 0
      ? `We track ${hotels.length} ${hub.brand}-family hotels around Denver across ${subCount} brands. ` +
        (conference ? `For a downtown conference, the closest is the ${conference.place.name}. ` : "") +
        `Below is the right ${hub.brand} for each kind of trip, every property compared, and the one thing to know if you're chasing ${hub.program} points: book direct.`
      : `We don't currently track any ${hub.brand}-family hotels around Denver.`;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: "https://davelovesdenver.com" },
                { "@type": "ListItem", position: 2, name: "Hotels", item: "https://davelovesdenver.com/hotels" },
                { "@type": "ListItem", position: 3, name: `${hub.brand} Hotels in Denver`, item: url(hub.slug) },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: `${hub.brand} hotels in Denver`,
              itemListElement: hotels.map(({ p }, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: p.name,
                url: `https://davelovesdenver.com/denver/${p.neighborhood_slug}/hotels/${p.slug}`,
              })),
            },
          ]),
        }}
      />

      <section className="relative bg-denver-navy text-white overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <nav className="flex items-center gap-2 text-sm text-white/50 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/hotels" className="hover:text-white transition-colors">Hotels</Link>
            <span>/</span>
            <span className="text-white/80">{hub.brand} Hotels in Denver</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">Denver, Colorado</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>
            Every {hub.brand} Hotel in Denver, Compared
          </h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>{lede}</p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 p-6">
          <h2 className="text-sm font-bold uppercase tracking-widest text-denver-amber mb-3">Chasing {hub.program} points?</h2>
          <p className="leading-relaxed text-slate-800 dark:text-slate-100">{hub.pointsNote}</p>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            <a href={hub.directUrl} target="_blank" rel="noopener noreferrer" className="text-denver-amber font-semibold hover:underline">
              Book direct on {hub.directUrl.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "")} &rarr;
            </a>
            {hub.pointsSource && (
              <>
                {" "}· Source:{" "}
                <a href={hub.pointsSource.url} target="_blank" rel="noopener noreferrer" className="underline">
                  {hub.pointsSource.label}
                </a>{" "}
                (checked {hub.pointsSource.checked})
              </>
            )}
          </p>
        </div>
      </section>

      {picks.length > 0 && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-2">The right {hub.brand} for your trip</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
            The closest bookable {hub.brand}-family hotel to each of the places people most often build a Denver trip around. Walk times are routed on
            real sidewalks where we have them; otherwise we link the full venue guide rather than guess.
          </p>
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
            {picks.map((t) => {
              const cta = bookingCta(t.place);
              return (
                <div key={t.venue} className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">{t.label}</p>
                    <Link href={`/denver/${t.place.neighborhood_slug}/hotels/${t.place.slug}`} className="font-bold hover:text-denver-amber">
                      {t.place.name}
                    </Link>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {t.walk != null ? `${t.walk}-minute routed walk · ` : ""}
                      <Link href={t.venue} className="hover:underline">Compare every hotel for this &rarr;</Link>
                    </p>
                  </div>
                  <a href={cta.href} target="_blank" rel={cta.rel} className="px-4 py-2 bg-denver-amber hover:bg-[#8c2b17] text-white text-sm font-semibold rounded-sm transition-colors">
                    {cta.short}
                  </a>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {topRated.length > 0 && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-2">The best-reviewed {hub.brand} hotels in Denver</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Ranked on guest rating weighted by how many reviews back it up, so a 4.8 from forty guests doesn&apos;t beat a 4.6 from four thousand.
          </p>
          <HotelSpotlight places={topRated} />
        </section>
      )}

      <BookYourTrip
        pubref={hub.pubref}
        heading="Have your dates?"
        blurb={`Denver rates follow the convention and sports calendars more than the weekend. Price your exact nights across every ${hub.brand} at once.`}
      />

      {budget.length > 0 && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-2">Cheaper {hub.brand}s that still review well</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Lower-priced {hub.brand}-family properties rated 4.2 or better. Check where each one is before you book on price alone.
          </p>
          <HotelSpotlight places={budget} />
        </section>
      )}

      {hotels.length > 0 && (
        <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-4">Every {hub.brand} we track, compared</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-4">Hotel</th>
                  <th className="py-2 pr-4">Brand</th>
                  <th className="py-2 pr-4">Rating</th>
                  <th className="py-2 pr-4">Price</th>
                  <th className="py-2 pr-4">Handy for</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {hotels.map(({ p, sub }) => {
                  // Only name a venue guide that's genuinely close; a Lakewood hotel isn't "handy for a Broncos game".
                  const nearest = p.lat != null && p.lng != null ? nearestVenues(p.lat, p.lng, 1)[0] : undefined;
                  const near = nearest && miles(p.lat as number, p.lng as number, nearest.lat, nearest.lng) <= 3 ? nearest : undefined;
                  return (
                    <tr key={p.slug} className="border-b border-slate-100 dark:border-slate-800/60">
                      <td className="py-2 pr-4">
                        <Link href={`/denver/${p.neighborhood_slug}/hotels/${p.slug}`} className="font-medium hover:text-denver-amber">{p.name}</Link>
                      </td>
                      <td className="py-2 pr-4 text-slate-600 dark:text-slate-400">{sub}</td>
                      <td className="py-2 pr-4 whitespace-nowrap">
                        {p.rating?.toFixed(1)}
                        {p.review_count ? <span className="text-slate-400"> ({p.review_count.toLocaleString()})</span> : null}
                      </td>
                      <td className="py-2 pr-4">{p.price_level ? "$".repeat(p.price_level) : ""}</td>
                      <td className="py-2 pr-4">
                        {near ? <Link href={near.href} className="hover:underline">{near.label}</Link> : null}
                      </td>
                      <td className="py-2 text-right">
                        {p.expedia_affiliate_url ? (
                          <a href={p.expedia_affiliate_url} target="_blank" rel="noopener noreferrer sponsored" className="text-denver-amber font-semibold hover:underline whitespace-nowrap">
                            Check rates
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Ratings and review counts are Google&apos;s, refreshed weekly. &ldquo;Handy for&rdquo; names the nearest venue guide, not a walking distance.
            Rate links go to Expedia, which pays us a commission at no extra cost to you.
          </p>
        </section>
      )}

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap gap-3">
          <Link href="/denver/where-to-stay" className="inline-flex items-center gap-2 px-5 py-2.5 bg-denver-navy hover:bg-denver-navy/90 text-white text-sm font-semibold rounded-sm transition-colors">
            Where to stay in Denver &rarr;
          </Link>
          {(["hilton", "marriott", "hyatt"] as BrandKey[])
            .filter((k) => k !== brand)
            .map((k) => (
              <Link key={k} href={`/hotels/${BRAND_HUBS[k].slug}`} className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
                {BRAND_HUBS[k].brand} hotels in Denver &rarr;
              </Link>
            ))}
          <Link href="/denver/resort-fees" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Which hotels charge resort fees &rarr;
          </Link>
        </div>
      </section>
    </>
  );
}
