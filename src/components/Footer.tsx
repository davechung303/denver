import Link from "next/link";

const TOP_NEIGHBORHOODS = [
  { slug: "rino", name: "RiNo" },
  { slug: "lodo", name: "LoDo" },
  { slug: "capitol-hill", name: "Capitol Hill" },
  { slug: "highlands", name: "Highlands" },
  { slug: "cherry-creek", name: "Cherry Creek" },
  { slug: "five-points", name: "Five Points" },
  { slug: "cole", name: "Cole" },
  { slug: "washington-park", name: "Washington Park" },
  { slug: "baker", name: "Baker" },
  { slug: "golden-triangle", name: "Golden Triangle" },
  { slug: "uptown", name: "Uptown" },
  { slug: "sloan-lake", name: "Sloan Lake" },
  { slug: "berkeley", name: "Berkeley" },
  { slug: "platt-park", name: "Platt Park" },
  { slug: "jefferson-park", name: "Jefferson Park" },
  { slug: "curtis-park", name: "Curtis Park" },
  { slug: "downtown", name: "Downtown" },
  { slug: "denver-suburbs", name: "Greater Denver Area" },
  { slug: "airport", name: "DEN Airport Area" },
];

const BEST_OF = [
  { href: "/denver/best-mexican-food", label: "Best Mexican Food" },
  { href: "/denver/best-sushi", label: "Best Sushi" },
  { href: "/denver/best-burgers", label: "Best Burgers" },
  { href: "/denver/best-pizza", label: "Best Pizza" },
  { href: "/denver/best-steakhouses", label: "Best Steakhouses" },
  { href: "/denver/best-coffee", label: "Best Coffee" },
  { href: "/denver/best-bars", label: "Best Bars" },
  { href: "/denver/best-things-to-do", label: "Best Things to Do" },
  { href: "/denver/for-foodies", label: "For Foodies" },
];

const EXPLORE = [
  { href: "/denver", label: "Best of Denver" },
  { href: "/denver/hidden-gems", label: "Hidden Gems" },
  { href: "/denver/where-to-stay", label: "Where to Stay" },
  { href: "/denver/experiences", label: "Experiences" },
  { href: "/articles", label: "Guides & Reviews" },
  { href: "/videos", label: "Videos" },
  { href: "/events", label: "Events" },
  { href: "/about", label: "About Dave" },
];

const VENUE_EVENTS = [
  { href: "/events/red-rocks", label: "Red Rocks" },
  { href: "/events/ball-arena", label: "Ball Arena" },
  { href: "/events/coors-field", label: "Coors Field" },
  { href: "/events/empower-field", label: "Empower Field" },
  { href: "/events/mission-ballroom", label: "Mission Ballroom" },
  { href: "/events/fiddlers-green", label: "Fiddler's Green" },
  { href: "/events/ogden-theatre", label: "Ogden Theatre" },
  { href: "/events/paramount-theatre", label: "Paramount Theatre" },
  { href: "/events/dicks-sporting-goods-park", label: "Dick's Sporting Goods Park" },
];

const TRIP_PLANNING = [
  { href: "/denver/is-downtown-denver-safe", label: "Is Downtown Denver Safe?" },
  { href: "/denver/hotel-parking", label: "What Hotel Parking Costs" },
  { href: "/denver/hotel-free-parking", label: "Free Hotel Parking" },
  { href: "/denver/hotels-near-light-rail", label: "Hotels Near Light Rail" },
  { href: "/denver/new-hotels-in-denver", label: "New Hotels in Denver" },
  { href: "/denver/mountain-view-hotels", label: "Mountain View Hotels" },
  { href: "/denver/pet-friendly-hotels", label: "Pet-Friendly Hotels" },
  { href: "/denver/bachelorette-party-hotels", label: "Group & Bachelorette Stays" },
  { href: "/denver/resort-fees", label: "Do Hotels Charge Resort Fees?" },
  { href: "/denver/den-layover", label: "Leaving DEN on a Layover" },
  { href: "/denver/ski-basecamp", label: "Denver as a Ski Basecamp" },
  { href: "/denver/red-rocks-what-to-know", label: "Red Rocks: Before You Go" },
  { href: "/denver/where-to-stay/cherry-creek-vs-downtown", label: "Cherry Creek vs Downtown" },
  { href: "/denver/where-to-stay/union-station-vs-rino", label: "Union Station vs RiNo" },
  { href: "/denver/where-to-stay/lodo-vs-golden-triangle", label: "LoDo vs Golden Triangle" },
  { href: "/denver/where-to-stay/downtown-vs-airport", label: "Downtown vs Airport" },
  // Hardcoded on purpose, unlike the sitemap and revalidate lists: these labels
  // are display copy, not derivable. "LoDo vs the Golden Triangle" and
  // "Downtown Denver vs the DEN airport district" are the aName/bName pairs,
  // and neither reads as a footer link. Add a row here when a comparison ships.
  { href: "/denver/where-to-stay/rino-vs-cherry-creek", label: "RiNo vs Cherry Creek" },
  { href: "/denver/where-to-stay/capitol-hill-vs-downtown", label: "Capitol Hill vs Downtown" },
];

const HOTEL_GUIDES = [
  { href: "/denver/where-to-stay", label: "Where to Stay in Denver" },
  { href: "/denver/airport-train", label: "Airport to Downtown by Train" },
  { href: "/denver/hotel-costs", label: "What a Denver Hotel Costs" },
  { href: "/denver/altitude", label: "Denver Altitude Explained" },
  { href: "/hotels/great-american-beer-festival", label: "GABF 2026" },
  // The two durable event lodging guides were reachable only from the hotels
  // hub — the same orphan condition the trip-planning guides were in before
  // this column existed, and these are the highest-intent lodging pages on
  // the site: someone searching "where to stay for X" already has dates.
  { href: "/hotels/national-western-stock-show", label: "Stock Show (January)" },
  { href: "/hotels/colfax-marathon", label: "Colfax Marathon (May)" },
  { href: "/hotels/denver-march-powwow", label: "Denver March Powwow" },
  { href: "/hotels/denver-st-patricks-day-parade", label: "St. Patrick's Day Parade" },
  { href: "/hotels/denver-pridefest", label: "Denver PrideFest (June)" },
  { href: "/hotels/best-value-denver", label: "Best Value Hotels" },
  { href: "/hotels/near-red-rocks", label: "Red Rocks Concert" },
  { href: "/hotels/near-empower-field", label: "Broncos Game" },
  { href: "/hotels/near-union-station", label: "Near Union Station" },
  { href: "/hotels/near-coors-field", label: "Rockies Game" },
  { href: "/hotels/near-ball-arena", label: "Nuggets or Avs Game" },
  { href: "/hotels/near-mission-ballroom", label: "Mission Ballroom Show" },
  { href: "/hotels/near-fiddlers-green", label: "Fiddler's Green Show" },
  { href: "/hotels/near-convention-center", label: "Convention Center Conference" },
  { href: "/hotels/near-denver-airport", label: "Denver Airport (DEN)" },
  { href: "/hotels/near-botanic-gardens", label: "Near Botanic Gardens" },
  { href: "/hotels/near-cherry-creek", label: "Near Cherry Creek" },
  { href: "/hotels/near-denver-zoo", label: "Near the Zoo & City Park" },
  { href: "/hotels/near-elitch-gardens", label: "Near Elitch Gardens" },
  { href: "/hotels/near-national-western", label: "National Western Stock Show" },
  { href: "/hotels/near-anschutz", label: "Anschutz Medical Campus" },
];

export default function Footer() {
  return (
    <footer className="bg-ink text-white/75 mt-24 border-t border-ink">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-8 gap-10">

          {/* Brand */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link href="/" className="font-display font-extrabold text-[21px] tracking-tight [font-stretch:112%] text-white hover:text-[#f0a98c] transition-colors">
              Dave Loves Denver
            </Link>
            <p className="mt-3 text-sm leading-relaxed max-w-xs">
              A hyperlocal guide to Denver neighborhoods, restaurants, hotels, and things to do — written by a local.
            </p>
            <div className="mt-5 flex gap-4">
              <a href="https://youtube.com/davechung" target="_blank" rel="noopener noreferrer"
                className="text-sm hover:text-white transition-colors flex items-center gap-1.5">
                <svg className="w-4 h-4 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
                </svg>
                YouTube
              </a>
            </div>
          </div>

          {/* Neighborhoods */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Neighborhoods</p>
            <ul className="space-y-2">
              {TOP_NEIGHBORHOODS.map((n) => (
                <li key={n.slug}>
                  <Link href={`/denver/${n.slug}`} className="text-sm hover:text-white transition-colors">
                    {n.name}
                  </Link>
                </li>
              ))}
              <li className="pt-1">
                <Link href="/denver" className="text-sm text-[#f0a98c] hover:underline font-medium">
                  All neighborhoods →
                </Link>
              </li>
            </ul>
          </div>

          {/* Best Of */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Best Of Denver</p>
            <ul className="space-y-2">
              {BEST_OF.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Explore</p>
            <ul className="space-y-2">
              {EXPLORE.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Venue Events */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Venue Events</p>
            <ul className="space-y-2">
              {VENUE_EVENTS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hotel Guides */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Hotel Guides</p>
            <ul className="space-y-2">
              {HOTEL_GUIDES.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Trip Planning */}
          <div className="col-span-1">
            <p className="font-mono text-[12px] tracking-[0.06em] uppercase text-white/60 mb-4">Trip Planning</p>
            <ul className="space-y-2">
              {TRIP_PLANNING.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        <div className="mt-16 pt-8 border-t border-white/15">
          <p className="font-serif text-sm text-white/70 leading-relaxed max-w-3xl">
            Some links on this site &mdash; hotel bookings, event tickets and tours &mdash; are affiliate links.
            If you book through one, I earn a commission at no extra cost to you. It never changes what I recommend
            or how I rank it.
          </p>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-[12px] text-white/60">
            &copy; {new Date().getFullYear()} Dave Loves Denver. All rights reserved.
            {" · "}
            <Link href="/privacy" className="hover:text-white transition-colors underline-offset-2 hover:underline">
              Privacy Policy
            </Link>
          </p>
          <p className="font-mono text-[12px] text-white/60">
            Denver, Colorado · davelovesdenver.com
          </p>
        </div>
      </div>
    </footer>
  );
}
