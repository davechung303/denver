import type { Metadata } from "next";
import Link from "next/link";
import { getHotelPool } from "@/lib/places";
import { hotelsNearVenue } from "@/lib/areaHotels";
import HotelSpotlight from "@/components/HotelSpotlight";
import BookYourTrip from "@/components/BookYourTrip";
import VenueDistanceTable from "@/components/VenueDistanceTable";
import ExperiencesStrip from "@/components/ExperiencesStrip";
import { fitTitle, fitDescription } from "@/lib/seo";

export const revalidate = 86400;

const URL = "https://davelovesdenver.com/hotels/near-union-station";
const VENUE = "/hotels/near-union-station";

export const metadata: Metadata = {
  title: fitTitle("Hotels Near Union Station Denver, Walk-Timed"),
  description: fitDescription(
    "The Crawford is inside the station. Seven hotels sit within a seven-minute routed walk of the A Line to the airport. Which to book, and which to skip."
  ),
  alternates: { canonical: URL },
  openGraph: {
    title: "Hotels Near Denver Union Station, Walk-Timed",
    description: "Routed walk times from the platforms, the airport train from the door, and who should stay somewhere quieter.",
    url: URL,
  },
};

// The closest hotels, in routed-walk order. Shown as large booking cards.
const CLOSEST = ["the-crawford-hotel", "limelight-denver", "the-oxford-hotel", "hotel-indigo-denver-downtown-union-station-by-ihg"];

// Questions taken from real Search Console queries that already reach this site.
const FAQS = [
  {
    q: "Is Union Station a good area to stay in Denver?",
    a: "For a first visit, a short trip, or anything where you're flying in and out on the A Line, yes. It's the most connected spot in the city: seven rail lines, the free 16th Street FreeRide from the door, and Coors Field about seven minutes away on foot. It's a worse pick if you want quiet on a Friday or Saturday night, because this is the loudest corner of LoDo when the bars let out.",
  },
  {
    q: "Which hotel is closest to Denver Union Station?",
    a: "The Crawford Hotel, because it's inside the building. It occupies the upper floors of the station, 103 metres from the platforms on a routed walk. Limelight Denver (146 m) and The Oxford Hotel (214 m) are the next closest.",
  },
  {
    q: "Is there a shuttle from Denver airport to the Union Station hotels?",
    a: "You don't need one. The A Line train runs from Denver International Airport to Union Station in about 37 minutes, every 15 minutes through the middle of the day. The $10 fare is an Airport Day Pass, so it also covers your other RTD rides that day. From the platform, the closest hotels are a one-to-four-minute walk.",
  },
  {
    q: "Which hotels near Union Station are worth booking for a short stay?",
    a: "The four inside a four-minute walk — The Crawford, Limelight, The Oxford and Hotel Indigo — are the ones that make a two-night trip easy, because the airport train and the FreeRide are right there. If those are priced out, the Maven, the Rally and the Hilton Garden Inn are all within about seven minutes.",
  },
  {
    q: "Do Union Station hotels charge a destination fee?",
    a: "Several in this area charge a destination fee of roughly $28 to $30 a night on top of the room rate. The fee should now be included in the total you're quoted, but it's worth comparing totals rather than nightly rates. Our resort-fee guide lists which Denver hotels charge one.",
  },
  {
    q: "Is Denver Union Station safe at night?",
    a: "It's much safer than its reputation. RTD's Reclaiming Union Station program cut security-related calls for service by nearly 60% between early 2022 and early 2025, and the transit police force grew from under 20 officers to about 100. Late night on weekends, after bar close, is still the time to be most aware.",
  },
];

export default async function HotelsNearUnionStationPage() {
  const pool = await getHotelPool();
  const bookable = pool.filter((p) => p.expedia_affiliate_url);
  const closest = CLOSEST.map((slug) => bookable.find((p) => p.slug === slug)).filter(
    (p): p is (typeof bookable)[number] => Boolean(p)
  );
  // Our booking data shows readers often book a cheaper hotel than the one they clicked,
  // so the cheaper nearby options get their own cards rather than a footnote.
  const value = hotelsNearVenue(bookable, VENUE, 0.75, 20)
    .filter((p) => !CLOSEST.includes(p.slug) && p.price_level != null && p.price_level <= 2)
    .slice(0, 4);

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
                { "@type": "ListItem", position: 3, name: "Hotels Near Union Station", item: URL },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
            },
            {
              "@context": "https://schema.org",
              "@type": "WebPage",
              name: "Hotels Near Denver Union Station",
              description: "Routed walk times from Denver Union Station to the closest hotels, the airport train, destination fees and who should stay elsewhere.",
              url: URL,
              speakableSpecification: { "@type": "SpeakableSpecification", cssSelector: ["[data-speakable]"] },
            },
          ]),
        }}
      />

      <section className="relative bg-denver-navy text-white overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-denver-navy via-denver-navy/90 to-denver-navy/60" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <nav className="flex items-center gap-2 text-sm text-white/50 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <Link href="/hotels" className="hover:text-white transition-colors">Hotels</Link>
            <span>/</span>
            <span className="text-white/80">Near Union Station</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">LoDo, Denver</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>Hotels Near Denver Union Station</h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>
            The Crawford Hotel is inside Union Station, 103 metres from the platforms. Limelight (146 m) and The Oxford (214 m) are next, and seven
            hotels sit within a seven-minute routed walk. Book here if you&apos;re riding the A Line in from the airport or out early. Skip it if you
            want a quiet street on a Saturday night.
          </p>
        </div>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-2xl font-bold mb-3">The four inside a four-minute walk</h2>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed" data-speakable>
          If you&apos;re arriving by train and leaving by train, this is the shortlist. Nothing else in Denver is this close to this much rail. The
          Crawford is the one to understand properly: the hotel occupies the upper floors of the station itself, so getting from your room to the
          airport train is an elevator and a lobby. For a late arrival or a 6 a.m. flight, that&apos;s not a small thing.
        </p>
        <HotelSpotlight
          places={closest}
          heading="Book on the platform"
          note="Routed walks from the station: The Crawford 103 m, Limelight 146 m, The Oxford 214 m, Hotel Indigo 330 m."
        />
      </section>

      <BookYourTrip
        pubref="hotels-near-union-station"
        heading="Have your dates?"
        blurb="LoDo rates move with the Rockies schedule and the convention calendar. Price your exact nights before you pick a hotel."
      />

      <VenueDistanceTable
        venueName="Union Station"
        venueHref={VENUE}
        hotels={pool}
        transitNote="Union Station carries the A, B, C, E, G, N and W lines, plus the free 16th Street FreeRide. The downtown D, H and L light rail lines are suspended for reconstruction through at least early 2027, so the station matters more than usual right now."
      />

      {value.length > 0 && (
        <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-2xl font-bold mb-3">Cheaper, still walkable</h2>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            The rooms in the station building are priced for being in the station building. These are the better-reviewed, lower-priced hotels
            within about three-quarters of a mile, which is a fifteen-minute walk or a couple of FreeRide stops.
          </p>
          <HotelSpotlight places={value} heading="Lower-priced picks nearby" />
        </section>
      )}

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <h2 className="text-2xl font-bold">The airport train from the door</h2>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          The A Line runs from Denver International Airport to Union Station in about 37 minutes, every 15 minutes through the middle of the day and
          every 30 early and late. The fare is $10, and it&apos;s an Airport Day Pass rather than a one-way ticket, so it covers the rest of that
          day&apos;s RTD rides too. Most national guides get that wrong.
        </p>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          This is the strongest argument for paying LoDo rates on a first visit: the airport is a single train with no transfer, and Coors Field,
          Ball Arena and Empower Field are a walk or a short ride on the E and W lines. The Winter Park ski train and the Snowstang buses leave from
          here too.
        </p>
        <Link href="/denver/airport-train" className="inline-flex items-center gap-1 text-sm font-semibold text-denver-amber hover:underline">
          Fares, frequency and timing: the airport train guide &rarr;
        </Link>
      </section>

      <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800 space-y-4">
        <h2 className="text-2xl font-bold">Who should skip Union Station</h2>
        <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
          <li>Light sleepers on a weekend. This is the loudest corner of LoDo when the bars close on Friday and Saturday nights.</li>
          <li>Anyone comparing nightly rates. Several of these hotels add a destination fee of about $28 to $30 a night, so compare the total you&apos;re quoted, not the headline rate.</li>
          <li>Trips built around Cherry Creek, the Botanic Gardens or a museum day. There&apos;s no rail to Cherry Creek, and the Golden Triangle is a better base for the museums.</li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/denver/resort-fees" className="text-sm font-semibold text-denver-amber hover:underline">Which Denver hotels charge a destination fee &rarr;</Link>
          <Link href="/denver/is-downtown-denver-safe" className="text-sm font-semibold text-denver-amber hover:underline">Is downtown Denver safe? &rarr;</Link>
          <Link href="/denver/where-to-stay/union-station-vs-rino" className="text-sm font-semibold text-denver-amber hover:underline">Union Station or RiNo? &rarr;</Link>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <ExperiencesStrip
          term="Denver city tour"
          heading="Once you've dropped your bags"
          note="Tours and day trips you can join without a car, if the reason you booked near the station was to skip the rental."
        />
      </div>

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
          <Link href="/denver/where-to-stay" className="inline-flex items-center gap-2 px-5 py-2.5 bg-denver-navy hover:bg-denver-navy/90 text-white text-sm font-semibold rounded-sm transition-colors">
            Where to stay in Denver &rarr;
          </Link>
          <Link href="/hotels/near-coors-field" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Coors Field &rarr;
          </Link>
          <Link href="/hotels/near-ball-arena" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Ball Arena &rarr;
          </Link>
          <Link href="/denver/hotels-near-light-rail" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near light rail &rarr;
          </Link>
        </div>
      </section>
    </>
  );
}
