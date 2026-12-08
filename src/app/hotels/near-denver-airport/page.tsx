import type { Metadata } from "next";
import Link from "next/link";
import { getPlaces, isRealHotel, photoUrl, qualityScore } from "@/lib/places";
import VenueHotelCard from "@/components/VenueHotelCard";
import { expediaDenverHotelsUrl } from "@/lib/travelpayouts";
import BookYourTrip from "@/components/BookYourTrip";
import { fitTitle, fitDescription } from "@/lib/seo";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: fitTitle("Hotels Near Denver Airport (DEN) for Early Flights"),
  description:
    fitDescription("Where to stay for an early flight, late arrival or layover at Denver International (DEN), from the Westin at the terminal to the Gaylord Rockies."),
  alternates: { canonical: "https://davelovesdenver.com/hotels/near-denver-airport" },
  openGraph: {
    title: "Hotels Near Denver Airport (DEN)",
    description: "From the Westin inside the terminal to the Gaylord Rockies — the best airport hotels for early flights, late arrivals and layovers.",
    url: "https://davelovesdenver.com/hotels/near-denver-airport",
  },
};

const FAQS = [
  {
    q: "Is there a hotel connected to Denver International Airport?",
    a: "Yes — the Westin Denver International Airport is physically connected to the main terminal via a covered walkway. You can walk from your room to security in about 10 minutes. It's not cheap, but if you have a very early flight or a same-day connection, it's worth every dollar.",
  },
  {
    q: "How far is Denver Airport from downtown hotels?",
    a: "About 30–45 minutes by car depending on traffic, or roughly 37 minutes on the A Line train from Union Station. If you're spending most of your time in the city, staying near DEN adds real friction. Save the airport-area hotels for arrival nights or early departure days.",
  },
  {
    q: "What is the Gaylord Rockies Resort?",
    a: "The Gaylord Rockies is a massive resort-style hotel about 10 minutes from the terminal. It has an indoor water park, multiple restaurants, a spa, and mountain views. It's genuinely worth a stay even if you're not flying anywhere — Denver locals book it for staycations. Families especially love it.",
  },
  {
    q: "Are there cheap hotels near Denver Airport?",
    a: "Yes — the area around DEN has a good range of budget options: Hampton Inn, Marriott, Hyatt Place, and several independent options along Peña Blvd and Tower Road. You're paying for proximity to the airport, not the neighborhood, so budget options here are a better value than budget options in some other parts of Denver.",
  },
  {
    q: "Do Denver airport hotels offer free shuttles?",
    a: "Most hotels within a few miles of DEN offer complimentary airport shuttles — usually running every 20–30 minutes. Always confirm when you book. The Westin doesn't need one since it's connected. The Gaylord runs a dedicated shuttle.",
  },
  {
    q: "Should I stay near the airport or downtown Denver?",
    a: "Stay downtown unless you have a very early flight (before 7am) or a very late arrival (after midnight). DEN is far from the city — 30–45 minutes each way — and staying near the airport means either Ubering into Denver every day or missing the city almost entirely.",
  },
  {
    q: "Do any Denver Airport hotels have a 24-hour shuttle?",
    a: "Several do, which matters most for red-eye arrivals and pre-dawn departures — but frequency drops overnight, so a shuttle that runs 24 hours may still only come once an hour at 3am. Always confirm the exact overnight schedule when you book, and if your flight is at an odd hour, the terminal-connected Westin removes the shuttle question entirely.",
  },
  {
    q: "Which hotels near Denver Airport have a restaurant on site?",
    a: "The larger full-service properties — the Westin at the terminal and the Gaylord Rockies especially — have multiple on-site restaurants and bars, which is worth prioritizing near DEN since there's little within walking distance. Many of the mid-range Peña Blvd hotels have a grill or bar too; confirm hours, as some kitchens close early.",
  },
  {
    q: "What are the best and most luxurious hotels near Denver Airport?",
    a: "The Westin Denver International Airport is the best for pure convenience — connected to the terminal with upscale rooms and a rooftop pool. For a resort experience, the Gaylord Rockies is the luxury pick, with an indoor water park, spa, and several restaurants. Between them they cover both 'I just need to make my flight' and 'make a weekend of it.'",
  },
  {
    q: "Can I leave DEN during a long layover?",
    a: "If you've got three and a half hours or more, yes — the city is reachable, though it eats most of that window between the A Line, the walk to the terminal gates, and security on the way back. Under that, stay in the terminal. DEN also has a United Club lounge if you'd rather sit somewhere quiet than venture out at all.",
  },
  {
    q: "Which Denver airport hotels allow dogs?",
    a: "The Westin Denver International Airport takes one dog up to 80 lb for $50 per stay, and you can walk to the terminal. La Quinta Inn & Suites Denver Airport DIA on Tower Road takes up to two pets of any size for $25 per pet, per night. Neither lets you leave the dog alone in the room. Both confirmed by phone in November 2026.",
  },
];


export default async function HotelsNearDenverAirportPage() {
  const places = await getPlaces("airport", "hotels");
  // /denver/airport/hotels now 301s here, so this page carries every bookable
  // airport-area hotel, not just six. Only hotels with their own Expedia deep link
  // are shown as picks; a generic search fallback wastes the click.
  const bookable = places
    .filter(isRealHotel)
    .filter((p) => p.rating != null && p.expedia_affiliate_url)
    .sort((a, b) => qualityScore(b) - qualityScore(a));
  const hotels = bookable.slice(0, 6);
  const moreHotels = bookable.slice(6);
  const heroPhoto = hotels.find((h) => h.photos?.[0])?.photos?.[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://davelovesdenver.com" },
          { "@type": "ListItem", position: 2, name: "Hotels Near Denver Airport (DEN)", item: "https://davelovesdenver.com/hotels/near-denver-airport" },
        ]},
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({
          "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a },
        }))},
        { "@context": "https://schema.org", "@type": "ItemList",
          name: "Bookable hotels near Denver International Airport",
          itemListElement: bookable.map((h, i) => ({
            "@type": "ListItem", position: i + 1, name: h.name,
            url: `https://davelovesdenver.com/denver/${h.neighborhood_slug}/hotels/${h.slug}`,
          })),
        },
        { "@context": "https://schema.org", "@type": "WebPage",
          name: "Hotels Near Denver Airport (DEN)",
          description: "The best hotels near Denver International Airport — from the Westin connected to the terminal to the Gaylord Rockies and budget options along Peña Blvd. Honest picks for early flights and late arrivals.",
          url: "https://davelovesdenver.com/hotels/near-denver-airport",
          speakableSpecification: { "@type": "SpeakableSpecification", cssSelector: ["[data-speakable]"] },
        },
      ])}} />

      {/* Hero */}
      <section className="relative bg-denver-navy text-white overflow-hidden">
        {heroPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img fetchPriority="high" decoding="async" src={photoUrl(heroPhoto)} alt="Hotels in Denver" className="absolute inset-0 w-full h-full object-cover opacity-30" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-denver-navy via-denver-navy/85 to-denver-navy/40" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <nav className="flex items-center gap-2 text-sm text-white/50 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Home</Link>
            <span>/</span>
            <span className="text-white/80">Hotels Near Denver Airport (DEN)</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">Denver International Airport</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>Hotels Near Denver Airport (DEN)</h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>
            Early flight tomorrow. Late arrival tonight. Here&apos;s exactly where to stay near DEN — and what&apos;s actually worth booking.
          </p>
        </div>
      </section>

      {/* Editorial + hotel cards side by side */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          {/* Left: editorial */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">The Honest Breakdown</h2>
            <div>
              <h3 className="font-bold mb-1">The Westin (connected to terminal)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Physically attached to the terminal via a covered walkway — about 10 minutes to security. If you have a 6am flight or just landed at 11pm, this is the right call. Not cheap, but it delivers.</p>
            </div>
            <div>
              <h3 className="font-bold mb-1">Gaylord Rockies Resort (~10 min)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">A full resort with an indoor water park, restaurants, spa, and mountain views. Denver locals book it for staycations. If you&apos;re traveling with kids or want one night that feels like an event, this is the pick.</p>
            </div>
            <div>
              <h3 className="font-bold mb-1">Budget & Mid-Range</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Hampton Inn, Hyatt Place, and Marriott options cluster along Peña Blvd — most with free airport shuttles every 20–30 min. Good value for a pre-flight night when you don&apos;t need anything fancy.</p>
            </div>
            <blockquote className="border-l-4 border-denver-amber pl-4 text-slate-600 dark:text-slate-400 text-sm leading-relaxed italic">
              &ldquo;DEN is genuinely far from the city — 30–45 minutes on a good day. Only stay out here if you have a very early flight or a very late arrival. Otherwise, stay downtown and Uber to the airport.&rdquo;
              <footer className="mt-1 text-xs not-italic text-slate-400">— Dave</footer>
            </blockquote>
          </div>

          {/* Right: hotel cards */}
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">Top-Rated Options</p>
            {hotels.map((hotel) => <VenueHotelCard key={hotel.place_id} place={hotel} />)}
            {moreHotels.length > 0 ? (
              <a href="#all-airport-hotels"
                className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-denver-amber hover:bg-[#8c2b17] text-white text-sm font-semibold rounded-sm transition-colors"
              >
                {`See all ${bookable.length} bookable airport hotels \u2193`}
              </a>
            ) : (
              <a href={expediaDenverHotelsUrl("Denver Airport")} target="_blank" rel="noopener noreferrer sponsored"
                className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-denver-amber hover:bg-[#8c2b17] text-white text-sm font-semibold rounded-sm transition-colors"
              >
                See all Denver Airport hotels &rarr;
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Expedia stays + flights search — dated searches convert better than a bare hotel-search handoff */}
      <BookYourTrip
        pubref="hotels-near-denver-airport"
        heading="Have your dates?"
        blurb="Rates near DEN airport swing hard by date. Run a live price check for your exact nights before you pick a hotel below."
      />

      {/* Every bookable airport-area hotel (was /denver/airport/hotels) */}
      {moreHotels.length > 0 && (
        <section id="all-airport-hotels" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-xl font-bold mb-2">Every Bookable Hotel Near DEN</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-2xl">
            {`The other ${moreHotels.length} airport-area hotels we can link you to directly, best-rated first.`} They cluster around Peña Blvd, Gateway Park and Tower Road. Shuttle hours vary, especially overnight, so confirm them when you book.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {moreHotels.map((hotel) => <VenueHotelCard key={hotel.place_id} place={hotel} />)}
          </div>
        </section>
      )}

      {/* Full-width Stay22 map */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl font-bold mb-4">Hotel Map — Denver Airport Area</h2>
        <div className="relative w-full h-[480px]">
          <iframe src="https://www.stay22.com/embed/69d053d05021760e928bc4cb" frameBorder="0"
            className="absolute inset-0 w-full h-full rounded-2xl" title="Hotels near Denver International Airport" loading="lazy" />
        </div>
      </section>

      {/* Getting around */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl font-bold mb-6">Getting Between DEN and Denver</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { title: "A Line Train", body: "37 minutes from DEN to Union Station. Runs every 15 min. $10.50 each way. Best if you're not checking bags and heading to LoDo or RiNo." },
            { title: "Uber / Lyft", body: "30–45 minutes to downtown. Expect $40–65 each way. Surge pricing is common during peak arrivals — book ahead or take the train." },
            { title: "Hotel Shuttles", body: "Most airport-area hotels run free shuttles every 20–30 min. The Westin doesn't need one — it's connected. Always confirm hours when booking." },
          ].map((tip) => (
            <div key={tip.title} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h3 className="font-bold mb-2">{tip.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{tip.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-slate-500 dark:text-slate-400">
          Full A Line fare, schedule and station detail: <Link href="/denver/airport-train" className="text-denver-amber hover:underline font-medium">the A Line from the airport &rarr;</Link>
        </p>
      </section>

      {/* Layover */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <div className="bg-denver-navy text-white rounded-2xl p-6 lg:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            <h2 className="font-bold text-lg mb-1">Got a layover instead of a stay?</h2>
            <p className="text-white/70 text-sm leading-relaxed max-w-xl">
              Three and a half hours is roughly the line between &ldquo;worth leaving the airport&rdquo; and &ldquo;stay put.&rdquo; Here&apos;s the breakdown, plus the United Club lounge if you&apos;d rather not venture out at all.
            </p>
          </div>
          <Link href="/denver/den-layover" className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-denver-amber hover:bg-[#8c2b17] text-white text-sm font-semibold rounded-sm transition-colors">
            Read the layover guide &rarr;
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl font-bold mb-4">Getting Around DEN</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/denver/denver-airport-shuttle" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Airport shuttle guide</Link>
          <Link href="/denver/airport-train" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">A Line train guide</Link>
          <Link href="/hotels/denver-airport-park-and-fly" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Park-and-fly hotels</Link>
          <Link href="/denver/den-layover" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Layover guide</Link>
          <Link href="/denver/pet-friendly-hotels#airport" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Dog-friendly airport hotels</Link>
          <Link href="/articles/denver-airport-united-club-lounge-tour-concourse-a-and-b" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">United Club lounge guide</Link>
          <Link href="/denver/where-to-stay" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Where to stay in Denver</Link>
          <Link href="/hotels" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">All hotel guides</Link>
        </div>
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

      {/* CTAs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <h2 className="text-lg font-bold mb-3">Staying Longer? Find a Better Base.</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-5 text-sm max-w-xl">If you&apos;re spending more than a night in Denver, you&apos;ll be much better off staying closer to the city.</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/denver/denver-airport-shuttle" className="inline-flex items-center gap-2 px-5 py-2.5 bg-denver-navy hover:bg-denver-navy/90 text-white text-sm font-semibold rounded-sm transition-colors">
            Airport shuttle &amp; transport guide &rarr;
          </Link>
          <Link href="/denver/where-to-stay" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Full Denver hotel guide &rarr;
          </Link>
          <Link href="/hotels/near-coors-field" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Coors Field &rarr;
          </Link>
          <Link href="/hotels/near-red-rocks" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Red Rocks &rarr;
          </Link>
        </div>
      </section>
    </>
  );
}
