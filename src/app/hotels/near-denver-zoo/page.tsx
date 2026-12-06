import type { Metadata } from "next";
import Link from "next/link";
import { photoUrl, getHotelPool } from "@/lib/places";
import VenueHotelCard from "@/components/VenueHotelCard";
import { hotelsNearVenue } from "@/lib/areaHotels";
import { expediaDenverHotelsUrl, ticketmasterAffiliateUrl } from "@/lib/travelpayouts";
import { getEventsForVenue } from "@/lib/ticketmaster";
import EventCard from "@/components/EventCard";
import BookYourTrip from "@/components/BookYourTrip";
import { fitTitle, fitDescription } from "@/lib/seo";

export const revalidate = 86400;

export const metadata: Metadata = {
  title: fitTitle("Hotels Near the Denver Zoo & City Park, Denver"),
  description:
    fitDescription("Hotels near the Denver Zoo and City Park: the closest walkable neighborhoods for the zoo and the Museum of Nature & Science, family pool picks and budget stays."),
  alternates: { canonical: "https://davelovesdenver.com/hotels/near-denver-zoo" },
  openGraph: {
    title: "Hotels Near the Denver Zoo & City Park",
    description: "Where to stay near the Denver Zoo, the Museum of Nature & Science and City Park — Uptown, Capitol Hill, Congress Park and Five Points options from a local.",
    url: "https://davelovesdenver.com/hotels/near-denver-zoo",
  },
};

const FAQS = [
  {
    q: "What neighborhoods are closest to City Park?",
    a: "City Park is bordered by Uptown to the west, City Park West to the southwest, Congress Park to the south, and Park Hill to the east. Hotels in Uptown and Congress Park put you closest to the zoo, the museum and the rest of the park.",
  },
  {
    q: "What hotels are closest to the Denver Zoo?",
    a: "The Denver Zoo is in City Park on the east side of downtown. Uptown is the closest neighborhood with real hotel options — about a 10-minute walk or short drive. Capitol Hill and Five Points also have options within 15 minutes.",
  },
  {
    q: "Is the Denver Zoo walkable from downtown hotels?",
    a: "It's a bit far from LoDo — about 1.5–2 miles, which is a 30-minute walk. Most people drive or use rideshare. Uptown and Capitol Hill are the closest neighborhoods with walkable options.",
  },
  {
    q: "What else is in City Park near the Denver Zoo?",
    a: "City Park is one of Denver's best parks — lake, tennis courts, and great skyline views. The Denver Museum of Nature & Science is right there too. It's a genuinely good place to spend a morning before or after the zoo.",
  },
  {
    q: "When is City Park Jazz?",
    a: "City Park Jazz runs on Sunday afternoons in summer — typically June through August. It's free, family-friendly, and one of the best recurring events in Denver. Bring a blanket and something from a nearby food truck.",
  },
  {
    q: "How much time do you need at the Denver Zoo?",
    a: "Budget 3–4 hours for a thorough visit. The zoo is genuinely large and well-maintained. Early morning is best — animals are more active and crowds are thinner. It opens at 9am most days.",
  },
  {
    q: "Is parking easy at the Denver Zoo?",
    a: "There's a large parking lot on site. On busy weekends it can fill up — arrive early or use the overflow lots nearby. Street parking around City Park is also an option.",
  },
  {
    q: "Are there hotels with a pool near the Denver Zoo?",
    a: "Yes — for a pool to cool off in after a day at the zoo, look at the larger full-service hotels downtown and in Uptown rather than the smaller boutique properties, which often skip a pool. Use the map and filters below to spot which nearby hotels have one before you book — it's the amenity most worth confirming for a family trip.",
  },
  {
    q: "Which hotels are best for families visiting the Denver Zoo?",
    a: "Uptown is the family sweet spot — closest to the zoo, walkable through City Park, and lined with easy restaurants on 17th and 18th. Pick a hotel with a pool and you've got a built-in reward for the kids after a few hours of walking the exhibits.",
  },
  {
    q: "What are the cheapest hotels near the Denver Zoo?",
    a: "Capitol Hill has the most budget-friendly and boutique options within 10–15 minutes of the zoo. Weekdays are cheaper than weekends, and staying a neighborhood out from LoDo generally beats downtown rates while keeping you close to City Park.",
  },
];


export default async function HotelsNearDenverZooPage() {
  const [hotelPool, events] = await Promise.all([
    getHotelPool(),
    getEventsForVenue("Denver Zoo", 6),
  ]);
  // Ranked by distance from the venue, not by which neighborhood a hotel is filed under.
  const hotels = hotelsNearVenue(hotelPool, "/hotels/near-denver-zoo", 1.5);
  const heroPhoto = hotels.find((h) => h.photos?.[0])?.photos?.[0];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://davelovesdenver.com" },
          { "@type": "ListItem", position: 2, name: "Hotels Near the Denver Zoo & City Park", item: "https://davelovesdenver.com/hotels/near-denver-zoo" },
        ]},
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({
          "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a },
        }))},
        { "@context": "https://schema.org", "@type": "WebPage",
          name: "Hotels Near the Denver Zoo & City Park",
          description: "The best hotels near the Denver Zoo, the Denver Museum of Nature & Science and City Park — walkable options in Uptown, Capitol Hill, Congress Park and Five Points.",
          url: "https://davelovesdenver.com/hotels/near-denver-zoo",
          speakableSpecification: { "@type": "SpeakableSpecification", cssSelector: ["[data-speakable]"] },
        },
      ])}} />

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
            <span className="text-white/80">Hotels Near the Denver Zoo &amp; City Park</span>
          </nav>
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-3">City Park, Denver</p>
          <h1 className="text-4xl md:text-5xl font-bold leading-tight" data-speakable>Hotels Near the Denver Zoo &amp; City Park</h1>
          <p className="mt-4 text-lg text-white/70 max-w-2xl" data-speakable>
            Stay in Uptown. It&apos;s the closest neighborhood with real hotels, a walk through City Park to the zoo and the Museum of Nature &amp; Science, with 17th Avenue restaurants on the way back. Capitol Hill is the budget move, Congress Park the quiet one, and downtown works if the zoo is one stop on a bigger trip.
          </p>
        </div>
      </section>

      {/* Editorial + hotel cards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Where to Stay</h2>
            <div>
              <h3 className="font-bold mb-1">Uptown (closest, 10 min)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">The best base for a zoo trip. Uptown is east of downtown with solid hotel options, great restaurants on 17th and 18th Ave, and easy access to City Park. You can walk, drive, or take a quick rideshare.</p>
            </div>
            <div>
              <h3 className="font-bold mb-1">Capitol Hill (10–15 min)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">South of Uptown and City Park — has some budget-friendly and boutique hotel options. Good neighborhood with its own character, walkable to Cheesman Park and the zoo.</p>
            </div>
            <div>
              <h3 className="font-bold mb-1">Congress Park (south of the park)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Just south of City Park, Congress Park is a quiet residential neighborhood with some B&amp;B and smaller hotel options. Close to the Botanic Gardens as well, if you want both in one trip.</p>
            </div>
            <div>
              <h3 className="font-bold mb-1">Five Points / RiNo (15 min)</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Just northwest of City Park. Best for visitors who want to combine a zoo trip with Denver&apos;s best food and brewery scene. Short drive or rideshare to the zoo from here.</p>
            </div>
            <blockquote className="border-l-4 border-denver-amber pl-4 text-slate-600 dark:text-slate-400 text-sm leading-relaxed italic" data-speakable>
              &ldquo;The Denver Zoo is legitimately impressive — well-maintained, thoughtful exhibits, and the mountain backdrop makes it feel uniquely Denver. Go early. Stay in Uptown, walk through City Park to get there, and grab brunch after on 17th Avenue.&rdquo;
              <footer className="mt-1 text-xs not-italic text-slate-400">— Dave</footer>
            </blockquote>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">Uptown & Five Points</p>
            {hotels.map((hotel) => <VenueHotelCard key={hotel.place_id} place={hotel} />)}
            <a href={expediaDenverHotelsUrl("Uptown Denver Zoo")} target="_blank" rel="noopener noreferrer sponsored"
              className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-denver-amber hover:bg-[#8c2b17] text-white text-sm font-semibold rounded-sm transition-colors"
            >
              See all nearby hotels &rarr;
            </a>
          </div>
        </div>
      </section>

      {/* Expedia stays + flights search — dated searches convert better than a bare hotel-search handoff */}
      <BookYourTrip
        pubref="hotels-near-denver-zoo"
        heading="Have your dates?"
        blurb="Rates near the Denver Zoo swing hard by date. Run a live price check for your exact nights before you pick a hotel below."
      />

      {/* Best for every trip — family / budget / pool */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-2xl font-bold mb-6">Best Hotels Near the Denver Zoo for Every Trip</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Link href="/denver/uptown/hotels" className="block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-denver-amber transition-colors">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Best for families</p>
            <h3 className="font-bold mb-2">Uptown</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Closest to the zoo, walkable through City Park, and full of easy restaurants on 17th and 18th. The simplest base for a family day at the zoo and museum.</p>
            <span className="mt-3 inline-flex items-center text-xs font-semibold text-denver-amber">Browse hotels &rarr;</span>
          </Link>
          <Link href="/denver/capitol-hill/hotels" className="block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-denver-amber transition-colors">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Best on a budget</p>
            <h3 className="font-bold mb-2">Capitol Hill</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">The most budget-friendly and boutique options within 10–15 minutes of the zoo. Weekdays beat weekends, and you&apos;re still an easy hop to City Park.</p>
            <span className="mt-3 inline-flex items-center text-xs font-semibold text-denver-amber">Browse hotels &rarr;</span>
          </Link>
          <Link href="/denver/downtown/hotels" className="block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 hover:border-denver-amber transition-colors">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-2">Best with a pool</p>
            <h3 className="font-bold mb-2">Downtown full-service</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">Want a pool to reward the kids after the exhibits? The larger full-service hotels downtown and in Uptown are your best bet — confirm the pool on the map before booking, since smaller boutiques often skip it.</p>
            <span className="mt-3 inline-flex items-center text-xs font-semibold text-denver-amber">Browse hotels &rarr;</span>
          </Link>
        </div>
      </section>

      {/* Upcoming Events at Denver Zoo */}
      {events.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
            <h2 className="text-xl font-bold">Upcoming Events at Denver Zoo</h2>
            <a href={ticketmasterAffiliateUrl("https://www.ticketmaster.com/search?q=denver+zoo")} target="_blank" rel="noopener noreferrer sponsored"
              className="text-sm text-denver-amber font-semibold hover:underline">
              All events &rarr;
            </a>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {events.map((event) => <EventCard key={event.event_id} event={event} />)}
          </div>
        </section>
      )}

      {/* Visit Tips */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl font-bold mb-6">Zoo &amp; City Park Tips</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { title: "Go Early", body: "The zoo opens at 9am. Early mornings mean more active animals, cooler temperatures, and thinner crowds. Budget 3–4 hours for a thorough visit." },
            { title: "City Park Jazz: Free Sundays", body: "From June through August, City Park Jazz runs Sunday afternoons. It's free, family-friendly, and one of the best recurring events in Denver. Bring a blanket and arrive early for a good spot." },
            { title: "DMNS on Clear Days", body: "The Denver Museum of Nature & Science sits on a hill next to the zoo. On clear days, the view of the Rockies from the museum's east steps is one of the best in Denver. Worth the walk up even if you're not going in." },
          ].map((tip) => (
            <div key={tip.title} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <h3 className="font-bold mb-2">{tip.title}</h3>
              <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed">{tip.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 border-b border-slate-100 dark:border-slate-800">
        <h2 className="text-xl font-bold mb-4">Explore Uptown & City Park</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/denver/uptown" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Uptown guide</Link>
          <Link href="/denver/uptown/restaurants" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Uptown restaurants</Link>
          <Link href="/hotels/near-botanic-gardens" className="inline-flex items-center px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-sm text-sm font-medium hover:border-denver-amber hover:text-denver-amber transition-colors">Hotels near Botanic Gardens</Link>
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

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap gap-3">
          <Link href="/denver/where-to-stay" className="inline-flex items-center gap-2 px-5 py-2.5 bg-denver-navy hover:bg-denver-navy/90 text-white text-sm font-semibold rounded-sm transition-colors">
            Full Denver hotel guide &rarr;
          </Link>
          <Link href="/hotels/near-botanic-gardens" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Botanic Gardens &rarr;
          </Link>
          <Link href="/hotels/near-coors-field" className="inline-flex items-center gap-2 px-5 py-2.5 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-semibold rounded-sm transition-colors">
            Hotels near Coors Field &rarr;
          </Link>
        </div>
      </section>
    </>
  );
}
