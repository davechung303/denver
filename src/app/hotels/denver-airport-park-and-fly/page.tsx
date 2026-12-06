import type { Metadata } from "next";
import Link from "next/link";
import { getHotelPool } from "@/lib/places";
import HotelSpotlight from "@/components/HotelSpotlight";
import BookYourTrip from "@/components/BookYourTrip";
import { fitTitle, fitDescription } from "@/lib/seo";

export const revalidate = 86400;

const URL = "https://davelovesdenver.com/hotels/denver-airport-park-and-fly";
const CHECKED = "2026-12-06";

export const metadata: Metadata = {
  title: fitTitle("DIA Hotels With Parking & Shuttle: Park-and-Fly Terms"),
  description: fitDescription(
    "Which Denver airport hotels let you leave your car while you fly, what it costs, and when DEN's own $10-a-day lots beat a park-and-fly package."
  ),
  alternates: { canonical: URL },
  openGraph: {
    title: "Denver Airport Hotels With Parking and a Shuttle",
    description: "Park-and-fly terms from each hotel's own website, compared with DEN's own lots.",
    url: URL,
  },
};

// Parking terms as each hotel publishes them on its own website, checked on CHECKED.
// Only what the hotel states is shown. Anything it doesn't state is "Ask the hotel".
type Row = { slug: string; name: string; parking: string; longTerm: string; shuttle: string; source: string };
const ROWS: Row[] = [
  {
    slug: "staybridge-suites-denver-international-airport-by-ihg",
    name: "Staybridge Suites Denver International Airport",
    parking: "$15.99 a night for registered guests",
    longTerm: "Only with the hotel's Park & Fly package",
    shuttle: "Free, 24 hours",
    source: "https://www.ihg.com/staybridge/hotels/us/en/denver/densb/hoteldetail/directions",
  },
  {
    slug: "hampton-inn-suites-denverairport-gateway-park",
    name: "Hampton Inn & Suites Denver/Airport–Gateway Park",
    parking: "$16 a day, on site",
    longTerm: "Park & Fly packages available",
    shuttle: "Ask the hotel",
    source: "https://www.hilton.com/en/hotels/denaphx-hampton-suites-denver-airport-gateway-park/hotel-location/",
  },
  {
    slug: "courtyard-by-marriott-denver-airport",
    name: "Courtyard Denver Airport (Tower Road)",
    parking: "$21 a day, on site",
    longTerm: "\"Park Here, Fly There\" package",
    shuttle: "Yes, run by Desert Coach",
    source: "https://www.marriott.com/en-us/hotels/denap-courtyard-denver-airport/overview",
  },
  {
    slug: "hyatt-house-denver-airport",
    name: "Hyatt House Denver Airport",
    parking: "Ask the hotel",
    longTerm: "Park, Stay, Fly package with long-term parking",
    shuttle: "Free; reserve ahead",
    source: "https://www.hyatt.com/hyatt-house/en-US/denxa-hyatt-house-denver-airport/offers/a1a5jw31e9nq6x31f5k6ry9d64",
  },
  {
    slug: "hilton-garden-inn-denver-airport",
    name: "Hilton Garden Inn Denver Airport (Aurora)",
    parking: "Listed as free on hilton.com — confirm before you go",
    longTerm: "Not stated — ask before you leave a car",
    shuttle: "Yes",
    source: "https://www.hilton.com/en/hotels/denahgi-hilton-garden-inn-denver-airport/hotel-info/",
  },
  {
    slug: "embassy-suites-by-hilton-denver-international-airport",
    name: "Embassy Suites Denver International Airport",
    parking: "Ask the hotel",
    longTerm: "Not stated — ask",
    shuttle: "24/7, $8 round trip",
    source: "https://www.hilton.com/en/hotels/deniaes-embassy-suites-denver-international-airport/hotel-info",
  },
  {
    slug: "the-westin-denver-international-airport",
    name: "The Westin Denver International Airport",
    parking: "Valet $54 a day for guests ($59 for non-guests)",
    longTerm: "Valet drops to $35 a day after day five",
    shuttle: "None needed — connected to the terminal",
    source: "https://www.marriott.com/en-us/hotels/denaw-the-westin-denver-international-airport/overview/valet-parking",
  },
];

const PICKS = [
  "staybridge-suites-denver-international-airport-by-ihg",
  "hampton-inn-suites-denverairport-gateway-park",
  "courtyard-by-marriott-denver-airport",
  "hyatt-house-denver-airport",
];

const FAQS = [
  {
    q: "Do Denver airport hotels have free parking while you fly?",
    a: "Usually not for free. Most airport hotels include or charge for parking during the nights you stay, and long-term parking while you're away is a paid package. Staybridge Suites, for example, says long-term parking is only available with its Park & Fly package. Ask what the package covers and how many days before you book.",
  },
  {
    q: "Is park-and-fly cheaper than parking at Denver airport?",
    a: "Not if all you need is parking. DEN's own Pikes Peak and Longs Peak shuttle lots were $10 a day as of the airport's last rate change (May 14, 2025), less than most hotels charge per night to park. Park-and-fly pays off when you need the hotel night anyway, for a 6 a.m. flight or a late-night return.",
  },
  {
    q: "Which Denver airport hotel has a free 24-hour shuttle?",
    a: "Staybridge Suites Denver International Airport lists a complimentary shuttle to DEN 24 hours a day on its own website. Embassy Suites runs a 24/7 shuttle but charges $8 round trip. Shuttle schedules change, so confirm when you book.",
  },
  {
    q: "What's the most convenient place to park at DEN?",
    a: "The Westin, which is connected to the terminal. Its valet is $54 a day for hotel guests and $59 for others, dropping to $35 a day after the fifth day. That's the premium option; after day five it matches what DEN charges for its garages ($35 a day).",
  },
];

export default async function DiaParkAndFlyPage() {
  const pool = await getHotelPool();
  const bySlug = new Map(pool.map((p) => [p.slug, p]));
  const picks = PICKS.map((s) => bySlug.get(s)).filter((p): p is NonNullable<typeof p> => Boolean(p?.expedia_affiliate_url));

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
                { "@type": "ListItem", position: 3, name: "DIA Park-and-Fly Hotels", item: URL },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
          ]),
        }}
      />

      <section className="relative bg-denver-navy text-white overflow-hidden">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <nav className="flex items-center gap-2 text-sm text-white/50 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/hotels/near-denver-airport" className="hover:text-white transition-colors">Denver Airport Hotels</Link>
            <span>/</span>
            <span className="text-white/80">Park and Fly</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">Denver International Airport</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>Denver Airport Hotels With Parking and a Shuttle</h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>
            &ldquo;Free parking&rdquo; at a DIA hotel almost always means the nights you stay, not the week you&apos;re gone. Leaving your car while
            you fly takes a park-and-fly package. If all you need is parking, DEN&apos;s own $10-a-day shuttle lots usually beat a hotel. Book a
            park-and-fly room when you need the night anyway, for a 6 a.m. flight or a midnight landing.
          </p>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-2xl font-bold mb-2">What each hotel says about parking and the shuttle</h2>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
          Taken from each hotel&apos;s own website on {CHECKED}. Where a hotel doesn&apos;t publish a term, we say so instead of guessing. Package
          prices change by date, so confirm the total when you book.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-4">Hotel</th>
                <th className="py-2 pr-4">Parking during your stay</th>
                <th className="py-2 pr-4">Leaving the car while you fly</th>
                <th className="py-2 pr-4">Airport shuttle</th>
                <th className="py-2"></th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => {
                const p = bySlug.get(r.slug);
                return (
                  <tr key={r.slug} className="border-b border-slate-100 dark:border-slate-800/60 align-top">
                    <td className="py-3 pr-4">
                      {p ? (
                        <Link href={`/denver/${p.neighborhood_slug}/hotels/${p.slug}`} className="font-medium hover:text-denver-amber">{r.name}</Link>
                      ) : (
                        <span className="font-medium">{r.name}</span>
                      )}
                      <a href={r.source} target="_blank" rel="noopener noreferrer" className="block text-xs text-slate-400 hover:underline">hotel&apos;s page</a>
                    </td>
                    <td className="py-3 pr-4">{r.parking}</td>
                    <td className="py-3 pr-4">{r.longTerm}</td>
                    <td className="py-3 pr-4">{r.shuttle}</td>
                    <td className="py-3 text-right">
                      {p?.expedia_affiliate_url ? (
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
          Park-and-fly packages are usually sold on the hotel&apos;s own site or by phone. The rate links go to Expedia for the room, which pays us a
          commission at no extra cost to you; ask the hotel whether its package can be added to a room booked elsewhere.
        </p>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <h2 className="text-2xl font-bold">Is it cheaper than parking at DEN?</h2>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          Not on parking alone. The airport&apos;s own rates, as of its last change on May 14, 2025: Pikes Peak and Longs Peak shuttle lots $10 a day,
          Economy lots $20, the garages $35, and Premium Reserve $45. The hotels above that publish a nightly parking rate charge $15.99 to $21, and the
          Westin&apos;s valet far more, so for a car and nothing else, the shuttle lots win.
        </p>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          The math flips when you&apos;d book the room anyway. If you&apos;re driving in from the mountains for a 6 a.m. departure, a package that
          bundles the night, a week of parking and the shuttle can cost less than a hotel plus a separate airport lot, and you skip the 4 a.m. drive.
        </p>
        <a href="https://www.flydenver.com/parking-and-transportation/parking-lots/" target="_blank" rel="noopener noreferrer" className="inline-flex text-sm font-semibold text-denver-amber hover:underline">
          Check DEN&apos;s current lot rates and availability &rarr;
        </a>
      </section>

      {picks.length > 0 && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-2">Where I&apos;d start</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            These four publish an actual park-and-fly package on their own sites, which is the thing you need. Staybridge is the easy first call:
            the shuttle is free and runs around the clock.
          </p>
          <HotelSpotlight places={picks} heading="Park-and-fly packages, published" />
        </section>
      )}

      <BookYourTrip
        pubref="hotels-dia-park-and-fly"
        heading="Have your dates?"
        blurb="Airport hotel rates swing with flight schedules and convention traffic. Price your exact night before you call about a package."
      />

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800 space-y-3">
        <h2 className="text-2xl font-bold">Who should skip park-and-fly</h2>
        <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
          <li>Anyone staying downtown before the flight. Take the A Line from Union Station: about 37 minutes, and the $10 fare is a day pass.</li>
          <li>Anyone who just needs to park. DEN&apos;s $10-a-day shuttle lots cost less than any nightly parking rate these hotels publish.</li>
          <li>Anyone counting on hotel points for the package. Rooms booked through Expedia don&apos;t earn Hilton, Marriott or Hyatt points; book direct if that matters.</li>
        </ul>
      </section>

      <section className="bg-slate-50 dark:bg-slate-900/50 py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold mb-8">Frequently Asked Questions</h2>
          <div className="space-y-7">
            {FAQS.map((faq) => (
              <div key={faq.q}>
                <h3 className="font-semibold mb-1">{faq.q}</h3>
                <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap gap-3">
          <Link href="/hotels/near-denver-airport" className="inline-flex items-center gap-2 px-5 py-2.5 bg-denver-navy hover:bg-denver-navy/90 text-white text-sm font-semibold rounded-sm transition-colors">
            Where to stay near DEN &rarr;
          </Link>
          <Link href="/denver/airport-train" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            The airport train &rarr;
          </Link>
          <Link href="/denver/den-layover" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            A layover at DEN &rarr;
          </Link>
          <Link href="/denver/hotel-free-parking" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Denver hotels with free parking &rarr;
          </Link>
        </div>
      </section>
    </>
  );
}
