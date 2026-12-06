import type { Metadata } from "next";
import Link from "next/link";
import { petPolicyFor } from "@/lib/petPolicies";
import { notFound, permanentRedirect } from "next/navigation";
import { getPlace, getPlaceBySlug, getPlaces, getPlacesForSubcategory, isUsefulPlace, isRealHotel, type Place, photoUrl, photoAbsoluteUrl } from "@/lib/places";
import { getVideosForPage } from "@/lib/youtube";
import { expediaHotelUrl, expediaDenverHotelsUrl , bookingCta } from "@/lib/travelpayouts";
import { getNeighborhood, getCategory, getPlaceTag, isInNeighborhood } from "@/lib/neighborhoods";
import { getSubcategory, getSubcategories } from "@/lib/subcategories";
import PlaceCard from "@/components/PlaceCard";
import VideoCard from "@/components/VideoCard";
import FeaturedPlaceVideo from "@/components/FeaturedPlaceVideo";
import { getVideosForPlace } from "@/lib/placeVideos";
import SchemaMarkup from "@/components/SchemaMarkup";
import BookYourTripCard from "@/components/BookYourTripCard";
import ExperiencesStrip from "@/components/ExperiencesStrip";
import { experiencesTermFor } from "@/lib/experienceTerms";
import { nearestVenues } from "@/lib/venueProximity";
import { GUIDES } from "@/lib/guides";
import { BRAND_HUBS, subBrandOf } from "@/lib/brandHubs";
import { seoMeta } from "@/lib/seo";

// Hotels featured in the mountain-view guide link back to it from their detail page.
const MOUNTAIN_VIEW_SLUGS = new Set(
  GUIDES["mountain-view-hotels"].sections.flatMap((s) => s.spotlight?.slugs ?? []),
);

export const revalidate = 86400; // ISR: revalidate daily — picks up fresh photo names after monthly refresh
export const dynamicParams = true; // generate on-demand for any slug not pre-built

interface Props {
  params: Promise<{ neighborhood: string; category: string; slug: string }>;
}

function to24h(time: string): string | null {
  const m = time.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (!m) return null;
  let h = parseInt(m[1]);
  const min = m[2];
  const period = m[3].toUpperCase();
  if (period === "AM") { if (h === 12) h = 0; }
  else { if (h !== 12) h += 12; }
  return `${h.toString().padStart(2, "0")}:${min}`;
}

function parseOpeningHours(descs: string[]): object[] {
  return descs.flatMap((desc) => {
    const match = desc.match(/^(\w+):\s*(.+)$/);
    if (!match) return [];
    const [, day, hours] = match;
    if (/closed/i.test(hours)) return [];
    if (/open 24 hours/i.test(hours)) {
      return [{ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${day}`, opens: "00:00", closes: "23:59" }];
    }
    const t = hours.match(/(\d+:\d+\s*[AP]M)\s*[–\-]\s*(\d+:\d+\s*[AP]M)/i);
    if (!t) return [];
    const opens = to24h(t[1].trim());
    const closes = to24h(t[2].trim());
    if (!opens || !closes) return [];
    return [{ "@type": "OpeningHoursSpecification", dayOfWeek: `https://schema.org/${day}`, opens, closes }];
  });
}

// Build place-specific FAQs from review_summary + place metadata.
// These appear both visibly on the page AND as FAQPage schema for AI Overviews / Perplexity.
function buildPlaceFAQs(place: Place, categorySlug: string, neighborhoodName: string): { question: string; answer: string }[] {
  const faqs: { question: string; answer: string }[] = [];
  const s = place.review_summary;
  const isFoodCategory = ["restaurants", "bars", "coffee"].includes(categorySlug);

  // 1. The main "is it good?" question — grounded in consensus
  if (s?.consensus) {
    const verb = categorySlug === "hotels" ? "stay at" : categorySlug === "things-to-do" ? "visit" : "eat at";
    faqs.push({
      question: `Is ${place.name} worth it in ${neighborhoodName}?`,
      answer: s.consensus + (s.tagline ? ` Known for: ${s.tagline}.` : ""),
    });
  }

  // 2. What to order / what's popular (food places)
  if (isFoodCategory && s?.popular_dishes && s.popular_dishes.length > 0) {
    faqs.push({
      question: `What should I order at ${place.name}?`,
      answer: `Popular choices at ${place.name} include ${s.popular_dishes.join(", ")}.`,
    });
  }

  // 3. What people love — highlights
  if (s?.highlights && s.highlights.length > 0) {
    faqs.push({
      question: `What do visitors love about ${place.name}?`,
      answer: s.highlights.join(" "),
    });
  }

  // 4. Honest caveats — lowlights (only if there are any)
  if (s?.lowlights && s.lowlights.length > 0) {
    faqs.push({
      question: `Is there anything to know before visiting ${place.name}?`,
      answer: s.lowlights.join(" "),
    });
  }

  // 5. Price question (food/bar/coffee places)
  if (isFoodCategory && place.price_level != null && place.price_level > 0) {
    const priceDesc = ["", "inexpensive — a budget-friendly pick", "moderately priced", "on the pricier side", "a splurge"][place.price_level] ?? "moderately priced";
    faqs.push({
      question: `How expensive is ${place.name}?`,
      answer: `${place.name} is ${priceDesc}${place.rating ? `, with a ${place.rating.toFixed(1)}-star rating from ${place.review_count?.toLocaleString() ?? "many"} Google reviews` : ""}.`,
    });
  }

  // 6. Hotel-specific: why stay in this neighborhood
  if (categorySlug === "hotels") {
    faqs.push({
      question: `Why stay in ${neighborhoodName} when visiting Denver?`,
      answer: `${neighborhoodName} is a great base for exploring Denver. It's known for its walkable streets, local restaurants, and access to the rest of the city.`,
    });
  }

  return faqs.slice(0, 5);
}

// Schema.org type map by category
const SCHEMA_TYPES: Record<string, string> = {
  restaurants: "Restaurant",
  hotels: "Hotel",
  bars: "BarOrPub",
  "things-to-do": "TouristAttraction",
  coffee: "CafeOrCoffeeShop",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { neighborhood: nSlug, category: cSlug, slug } = await params;
  const n = getNeighborhood(nSlug);
  const baseCSlug = cSlug.includes("-") ? cSlug.split("-")[0] : cSlug;
  const c = getCategory(baseCSlug) ?? getCategory(cSlug);
  if (!n || !c) notFound();

  // Subcategory page
  const subcategory = getSubcategory(cSlug, slug);
  if (subcategory) {
    const meta = seoMeta(`Best ${subcategory.name} in ${n.name}, Denver`, subcategory.description(n.name));
    return {
      title: meta.title,
      description: meta.description,
      openGraph: { title: meta.ogTitle, description: meta.description, url: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}` },
      alternates: { canonical: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}` },
    };
  }

  // Business page — try exact match first, then fall back to slug-only lookup.
  // notFound()/permanentRedirect() are thrown here (not just in the page body) so search
  // engines get the correct HTTP status; generateMetadata resolves before the page body streams.
  let place = await getPlace(nSlug, cSlug, slug);
  if (!place) {
    // getPlace() failing here can mean the slug genuinely lives at a different neighborhood/
    // category, OR that two different places share this slug (e.g. two branches of the same
    // chain), which makes getPlace()'s exact-match query ambiguous. In the duplicate-slug case,
    // getPlaceBySlug() may arbitrarily return a row whose neighborhood/category match this URL
    // exactly — only redirect when the canonical URL actually differs, to avoid a self-redirect.
    const canonical = await getPlaceBySlug(slug, nSlug);
    if (canonical && isUsefulPlace(canonical)) {
      if (canonical.neighborhood_slug !== nSlug || canonical.category_slug !== cSlug) {
        permanentRedirect(`/denver/${canonical.neighborhood_slug}/${canonical.category_slug}/${slug}`);
      }
      place = canonical;
    }
    if (!place) notFound();
  }
  if (cSlug !== place.category_slug && place.category_slug) {
    permanentRedirect(`/denver/${place.neighborhood_slug}/${place.category_slug}/${slug}`);
  }
  if (!isUsefulPlace(place)) notFound();

  const isHotelPage = cSlug === "hotels";
  // Lead with the name; add context only while it still fits in ~60 chars.
  // Skip the city tag when the hotel name already says "Denver" (e.g. "Hilton Denver City Center").
  const cityTag = /\bdenver\b/i.test(place.name) ? "" : " Denver";
  const rawTitle = isHotelPage
    ? [`${place.name}${cityTag} — Rates, Reviews & Map`, `${place.name} — Rates & Reviews`, place.name]
    : [`${place.name} — ${n.name}, Denver`, `${place.name}, Denver`, place.name];
  const titleText = rawTitle.find((t) => t.length <= 60) ?? place.name;
  const ratingLine = place.rating
    ? ` Rated ${place.rating}/5${place.review_count ? ` from ${place.review_count.toLocaleString()} reviews` : ""}.`
    : "";
  // Longest tail that still fits in 155 characters, so the snippet never ends in "…".
  const tails = isHotelPage
    ? [" Photos, map, nearby restaurants and live rates on Expedia.", " Photos, map and live rates on Expedia.", " Check live rates on Expedia."]
    : [" Hours, address, photos and what's nearby.", " Hours, address and photos."];
  const head = isHotelPage
    ? `${place.name} in ${n.name}, Denver.${ratingLine}`
    : `${place.name}: ${c.name.toLowerCase().replace(/s$/, "")} in ${n.name}, Denver.${ratingLine}`;
  const description = head + (tails.find((t) => head.length + t.length <= 155) ?? "");
  const meta = seoMeta(titleText, description);

  return {
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: meta.ogTitle,
      description: meta.description,
      url: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}`,
      images: place.photos?.[0]
        ? [{ url: photoAbsoluteUrl(place.photos[0]) }]
        : [],
    },
    alternates: {
      canonical: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}`,
    },
  };
}

function StarRating({ rating }: { rating: number }) {
  return (
    <span className="text-lg font-semibold tabular-nums">
      <span className="text-denver-amber" aria-hidden="true">★</span> {rating.toFixed(1)}
      <span className="sr-only"> out of 5</span>
    </span>
  );
}

export default async function BusinessPage({ params }: Props) {
  const { neighborhood: nSlug, category: cSlug, slug } = await params;
  const n = getNeighborhood(nSlug);
  // Compound slugs like "restaurants-steak_house" are stored under the base category in Supabase.
  // Resolve to the base category for page rendering; getPlace handles the lookup.
  const baseCSlug = cSlug.includes("-") ? cSlug.split("-")[0] : cSlug;
  const c = getCategory(baseCSlug) ?? getCategory(cSlug);
  if (!n || !c) notFound();

  // ── Subcategory listing page ────────────────────────────────────────────
  const subcategory = getSubcategory(cSlug, slug);
  if (subcategory) {
    const [places, videos] = await Promise.all([
      getPlacesForSubcategory(nSlug, cSlug, subcategory.types, subcategory.searchQuery, n.searchName),
      getVideosForPage(nSlug, cSlug, 3),
    ]);
    const otherSubs = getSubcategories(cSlug).filter((s) => s.slug !== slug);
    const usefulPlaces = places.filter(isUsefulPlace);
    const localPlaces = usefulPlaces.filter((p) => isInNeighborhood(p.lat, p.lng, nSlug));
    const nearbyPlaces = usefulPlaces.filter((p) => !isInNeighborhood(p.lat, p.lng, nSlug));

    return (
      <>
        <SchemaMarkup
          breadcrumbs={[
            { name: "Home", url: "https://davelovesdenver.com" },
            { name: n.name, url: `https://davelovesdenver.com/denver/${nSlug}` },
            { name: c.name, url: `https://davelovesdenver.com/denver/${nSlug}/${c.slug}` },
            { name: subcategory.name, url: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}` },
          ]}
          videos={videos.map((v) => ({ name: v.title, description: v.description, thumbnailUrl: v.thumbnail_url, uploadDate: v.published_at, videoId: v.video_id }))}
        />
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <ol className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
            <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li>/</li>
            <li><Link href={`/denver/${nSlug}`} className="hover:text-foreground transition-colors">{n.name}</Link></li>
            <li>/</li>
            <li><Link href={`/denver/${nSlug}/${c.slug}`} className="hover:text-foreground transition-colors">{c.name}</Link></li>
            <li>/</li>
            <li className="text-foreground font-medium">{subcategory.name}</li>
          </ol>
        </nav>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <p className="text-denver-amber text-sm font-semibold uppercase tracking-widest mb-2">{n.name}{" "}&middot; {c.name}</p>
          <h1 className="text-4xl md:text-5xl font-bold">Best {subcategory.name} in {n.name}</h1>
          <p className="mt-4 text-lg text-slate-500 dark:text-slate-400 max-w-2xl">{subcategory.description(n.name)}</p>
        </section>

        {/* Other subcategory pills */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6 flex flex-wrap gap-2">
          <Link href={`/denver/${nSlug}/${c.slug}`} className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-sm text-sm font-medium hover:bg-denver-amber hover:text-white transition-colors">
            All {c.name}
          </Link>
          {otherSubs.map((s) => (
            <Link key={s.slug} href={`/denver/${nSlug}/${cSlug}/${s.slug}`} className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-sm text-sm font-medium hover:bg-denver-amber hover:text-white transition-colors">
              {s.name}
            </Link>
          ))}
        </div>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {localPlaces.length === 0 && nearbyPlaces.length === 0 ? (
            <p className="text-center text-slate-400 py-16">No listings found yet — check back soon.</p>
          ) : (
            <>
              {localPlaces.length > 0 && (
                <>
                <h2 className="text-xl font-bold mb-6">
                  {localPlaces.length} {subcategory.name} {localPlaces.length === 1 ? "pick" : "picks"} in {n.name}, ranked
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {localPlaces.map((place) => (
                    <PlaceCard key={place.place_id} place={place} neighborhoodSlug={nSlug} categorySlug={cSlug} tag={getPlaceTag(place.types)} />
                  ))}
                </div>
                </>
              )}
              {nearbyPlaces.length > 0 && (
                <div className="mt-14">
                  <h2 className="text-xl font-bold mb-6 text-slate-500 dark:text-slate-400">
                    More {subcategory.name} Spots in Denver
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {nearbyPlaces.map((place) => (
                      <PlaceCard key={place.place_id} place={place} neighborhoodSlug={nSlug} categorySlug={cSlug} tag={getPlaceTag(place.types)} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {videos.length > 0 && (
          <section className="bg-slate-50 dark:bg-slate-900/50 py-16">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold mb-8">Related Videos</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                {videos.map((v) => <VideoCard key={v.video_id} video={v} neighborhood={n.name} category={c.name} />)}
              </div>
            </div>
          </section>
        )}

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <Link href={`/denver/${nSlug}/${c.slug}`} className="inline-flex items-center gap-2 text-sm font-semibold text-denver-amber hover:underline">
            &larr; All {c.name} near {n.name}
          </Link>
        </div>
      </>
    );
  }

  // ── Business detail page ────────────────────────────────────────────────
  let place = await getPlace(nSlug, cSlug, slug);

  // If not found at this URL, try finding by slug only — then permanently redirect to canonical URL.
  // This fixes noindex pages caused by old URLs where neighborhood/category changed after refresh.
  // (generateMetadata above already does this same check and normally redirects first.)
  // Guard against self-redirects when two places share a slug — see comment in generateMetadata.
  if (!place) {
    const canonical = await getPlaceBySlug(slug, nSlug);
    if (canonical && isUsefulPlace(canonical)) {
      if (canonical.neighborhood_slug !== nSlug || canonical.category_slug !== cSlug) {
        permanentRedirect(`/denver/${canonical.neighborhood_slug}/${canonical.category_slug}/${slug}`);
      }
      place = canonical;
    }
    if (!place) notFound();
  }

  // If found but URL uses compound category (e.g. bars-sports_bar) while place is under base category,
  // redirect to canonical base-category URL.
  if (cSlug !== place.category_slug && place.category_slug) {
    permanentRedirect(`/denver/${place.neighborhood_slug}/${place.category_slug}/${slug}`);
  }

  if (!isUsefulPlace(place)) notFound();

  const isHotel = cSlug === "hotels";
  const petPolicy = isHotel ? petPolicyFor(place.slug) : null;
  const isRestaurant = cSlug === "restaurants";
  const isBar = cSlug === "bars";
  const isThingsToDo = cSlug === "things-to-do";

  const isFoodCategory = ["restaurants", "bars", "coffee"].includes(cSlug);

  const [relatedPlaces, areaVideos, nearbyRestaurants, nearbyActivities, nearbyHotelsRaw, nearbyBarsRaw, placeVideos] = await Promise.all([
    getPlaces(nSlug, cSlug),
    // Hotels/activities rarely have category-specific video associations — use neighborhood-level
    getVideosForPage(nSlug, (isHotel || isThingsToDo) ? null : cSlug, 3),
    (isHotel || isThingsToDo) ? getPlaces(nSlug, "restaurants") : Promise.resolve([]),
    (isHotel || isRestaurant || isBar || isThingsToDo) ? getPlaces(nSlug, "things-to-do") : Promise.resolve([]),
    !isHotel ? getPlaces(nSlug, "hotels") : Promise.resolve([]),
    (isRestaurant || isThingsToDo) ? getPlaces(nSlug, "bars") : Promise.resolve([]),
    // Dave's own videos about this exact place (place_videos), best first.
    getVideosForPlace(place.place_id),
  ]);
  const featuredVideo = placeVideos[0] ?? null;
  const placeVideoIds = new Set(placeVideos.map((v) => v.video_id));
  // Area-level related videos, minus any already featured above.
  const videos = areaVideos.filter((v) => !placeVideoIds.has(v.video_id));

  const nearby = relatedPlaces.filter((p) => p.slug !== slug).filter(isUsefulPlace).slice(0, 3);

  // For hotel pages: show top-rated nearby places within ~3km of the hotel
  function distKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
    const dLat = (bLat - aLat) * Math.PI / 180;
    const dLng = (bLng - aLng) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  const MAX_DIST_KM = 3.2; // ~2 miles
  const placeLat = place.lat;
  const placeLng = place.lng;
  function nearbyTop(places: Place[], limit: number): Place[] {
    if (!placeLat || !placeLng) return [];
    return places
      .filter(isUsefulPlace)
      .filter((p) => p.lat && p.lng && distKm(placeLat, placeLng, p.lat, p.lng) <= MAX_DIST_KM)
      .sort((a, b) => {
        // Hotels with a direct affiliate link rank above similar-rated ones without
        const aScore = (a.rating ?? 0) * (a.expedia_affiliate_url ? 1.15 : 1);
        const bScore = (b.rating ?? 0) * (b.expedia_affiliate_url ? 1.15 : 1);
        return bScore - aScore;
      })
      .slice(0, limit);
  }
  const nearbyDining = nearbyTop(nearbyRestaurants, 6);
  const nearbyThingsToDo = nearbyTop(nearbyActivities.filter((p) => p.slug !== slug), 4);
  const nearbyHotels = nearbyTop(nearbyHotelsRaw.filter(isRealHotel), 3);
  const nearbyBar = nearbyTop(nearbyBarsRaw, 1)[0] ?? null;
  const nearbyHotelForEvening = nearbyHotels[0] ?? null;

  // Neighborhood context: how this place compares to others in its category
  const neighborhoodAvgRating = relatedPlaces.filter(isUsefulPlace).reduce((sum, p, _, arr) => {
    return sum + (p.rating ?? 0) / arr.length;
  }, 0);
  const aboveAverage = place.rating && neighborhoodAvgRating > 0 && place.rating > neighborhoodAvgRating;
  const categoryCount = relatedPlaces.filter(isUsefulPlace).length;

  // Use per-hotel affiliate link if available, fall back to generic Denver search
  const hotelCta = isHotel ? bookingCta(place) : null;

  const placeFAQs = buildPlaceFAQs(place, cSlug, n.name);
  // Map Google Places types → cuisine labels for Restaurant schema
  const CUISINE_MAP: Record<string, string> = {
    japanese_restaurant: "Japanese", italian_restaurant: "Italian",
    mexican_restaurant: "Mexican", thai_restaurant: "Thai",
    chinese_restaurant: "Chinese", indian_restaurant: "Indian",
    french_restaurant: "French", greek_restaurant: "Greek",
    korean_restaurant: "Korean", vietnamese_restaurant: "Vietnamese",
    american_restaurant: "American", barbecue_restaurant: "Barbecue",
    seafood_restaurant: "Seafood", pizza_restaurant: "Pizza",
    sushi_restaurant: "Sushi", ramen_restaurant: "Ramen",
    hamburger_restaurant: "Burgers", mediterranean_restaurant: "Mediterranean",
    middle_eastern_restaurant: "Middle Eastern", spanish_restaurant: "Spanish",
    turkish_restaurant: "Turkish", vegan_restaurant: "Vegan",
    vegetarian_restaurant: "Vegetarian", breakfast_restaurant: "Breakfast",
    brunch_restaurant: "Brunch", caribbean_restaurant: "Caribbean",
    brazilian_restaurant: "Brazilian", indonesian_restaurant: "Indonesian",
    lebanese_restaurant: "Lebanese", sandwich_shop: "Sandwiches",
    steak_house: "Steakhouse", fast_food_restaurant: "Fast Food",
  };
  const servesCuisine = isRestaurant && place.types
    ? place.types.filter((t) => CUISINE_MAP[t]).map((t) => CUISINE_MAP[t])
    : [];
  const priceRange = place.price_level ? "$".repeat(place.price_level) : undefined;

  // LocalBusiness schema — rich version for AI citation (Gemini, Perplexity, SearchGPT)
  const localBusinessSchema = {
    "@context": "https://schema.org",
    "@type": SCHEMA_TYPES[cSlug] ?? "LocalBusiness",
    "@id": `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}`,
    name: place.name,
    ...(place.address && {
      address: {
        "@type": "PostalAddress",
        streetAddress: place.address,
        addressLocality: "Denver",
        addressRegion: "CO",
        addressCountry: "US",
      },
    }),
    ...(place.phone && { telephone: place.phone }),
    ...(place.website && { url: place.website }),
    ...(place.lat && place.lng && {
      geo: { "@type": "GeoCoordinates", latitude: place.lat, longitude: place.lng },
    }),
    // No aggregateRating: these are Google's ratings, not ones collected here,
    // and Google's review-snippet rules don't allow marking up another site's
    // reviews. The rating stays visible on the page with its source named.
    ...(place.photos?.[0] && { image: photoAbsoluteUrl(place.photos[0]) }),
    ...(place.review_summary?.tldr
      ? { description: place.review_summary.tldr }
      : place.review_summary?.tagline
      ? { description: place.review_summary.tagline }
      : {}),
    ...(priceRange && { priceRange }),
    // Hotel.petsAllowed takes text, so the confirmed fee and limits go in whole.
    ...(petPolicy && {
      petsAllowed: `Yes. ${petPolicy.fee}; weight limit: ${petPolicy.weight}; max pets: ${petPolicy.maxPets}${petPolicy.dogsOnly ? " (dogs only)" : ""}.`,
    }),
    ...(servesCuisine.length > 0 && { servesCuisine }),
    ...(place.hours?.weekdayDescriptions?.length && {
      openingHoursSpecification: parseOpeningHours(place.hours.weekdayDescriptions),
    }),
    // sameAs Google Maps lets Gemini connect this entity to its Knowledge Graph
    sameAs: [
      `https://www.google.com/maps/place/?q=place_id:${place.place_id}`,
      ...(place.website ? [place.website] : []),
    ],
  };

  // No Review schema. It used to publish the AI summary of Google reviews as a
  // Review authored by Dave Chung, with Google's average as his rating. The page
  // itself says (correctly) that the summary is AI-written from Google reviews,
  // so the markup contradicted the page and claimed a review Dave didn't write.

  // WebPage + Speakable — marks key sections for voice AI (Gemini Live, etc.)
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}#webpage`,
    url: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}`,
    name: place.name,
    ...(place.review_summary?.tldr
      ? { description: place.review_summary.tldr }
      : place.review_summary?.tagline
      ? { description: place.review_summary.tagline }
      : {}),
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["[data-speakable]"],
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://davelovesdenver.com" },
        { "@type": "ListItem", position: 2, name: n.name, item: `https://davelovesdenver.com/denver/${nSlug}` },
        { "@type": "ListItem", position: 3, name: c.name, item: `https://davelovesdenver.com/denver/${nSlug}/${c.slug}` },
        { "@type": "ListItem", position: 4, name: place.name, item: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}` },
      ],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessSchema) }}
      />
      <SchemaMarkup
        breadcrumbs={[
          { name: "Home", url: "https://davelovesdenver.com" },
          { name: n.name, url: `https://davelovesdenver.com/denver/${nSlug}` },
          { name: c.name, url: `https://davelovesdenver.com/denver/${nSlug}/${c.slug}` },
          { name: place.name, url: `https://davelovesdenver.com/denver/${nSlug}/${cSlug}/${slug}` },
        ]}
        // The place's own video leads: it's the page's main content, which is
        // where Google gives video results. Area videos fill the remaining slots.
        videos={[...placeVideos, ...videos].map((v) => ({
          name: v.title,
          description: v.description,
          thumbnailUrl: v.thumbnail_url ?? `https://i.ytimg.com/vi/${v.video_id}/hqdefault.jpg`,
          uploadDate: v.published_at,
          videoId: v.video_id,
        }))}
        faqs={placeFAQs.length > 0 ? placeFAQs : undefined}
      />

      {/* Breadcrumb */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <ol className="flex items-center gap-2 text-sm text-slate-500 flex-wrap">
          <li><Link href="/" className="hover:text-foreground transition-colors">Home</Link></li>
          <li>/</li>
          <li><Link href={`/denver/${nSlug}`} className="hover:text-foreground transition-colors">{n.name}</Link></li>
          <li>/</li>
          <li><Link href={`/denver/${nSlug}/${c.slug}`} className="hover:text-foreground transition-colors">{c.name}</Link></li>
          <li>/</li>
          <li className="text-foreground font-medium truncate max-w-[200px]">{place.name}</li>
        </ol>
      </nav>

      {/* Hero photo — only photos already in Supabase Storage (cdn_url set), falling
          back to photos[0] via the proxy for a brand-new place. Unstored extras are
          skipped on purpose: fetching them from Google costs money and one good image
          per place is all the page needs. */}
      {(() => {
        const stored = (place.photos ?? []).filter((p) => p.cdn_url).slice(0, 3);
        const heroPhotos = stored.length > 0 ? stored : (place.photos ?? []).slice(0, 1);
        if (heroPhotos.length === 0) return null;
        return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl overflow-hidden max-h-80">
            {heroPhotos.map((photo, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img decoding="async"
                key={i}
                src={photoUrl(photo)}
                alt={`${place.name} photo ${i + 1}`}
                className={`w-full h-80 object-cover ${i === 0 && heroPhotos.length === 1 ? "sm:col-span-3" : ""} ${i === 0 && heroPhotos.length > 1 ? "sm:col-span-2" : ""}`}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
              />
            ))}
          </div>
        </div>
        );
      })()}

      {/* Main content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">

          {/* Left: main info */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <p className="kicker mb-2">
                {c.name} in {n.name}
              </p>
              <h1 className="text-4xl font-bold">{place.name}</h1>

              {place.rating && (
                <div className="mt-3 flex items-center gap-3 flex-wrap">
                  <StarRating rating={place.rating} />
                  {place.review_count && (
                    <span className="text-slate-500 text-sm">
                      {place.review_count.toLocaleString()} Google reviews
                    </span>
                  )}
                  {place.price_level != null && place.price_level > 0 && (
                    <span className="text-slate-500 text-sm">
                      {"$".repeat(place.price_level)} · {["", "Inexpensive", "Moderate", "Expensive", "Very Expensive"][place.price_level]}
                    </span>
                  )}
                </div>
              )}
              {/* Rate button above the fold on phones; the sidebar copy sits
                  far below the review summary there. */}
              {isHotel && hotelCta && (
                <a
                  href={hotelCta.href}
                  target="_blank"
                  rel={hotelCta.rel}
                  className="lg:hidden mt-5 flex items-center justify-center w-full bg-denver-amber text-white font-bold py-3 px-4 rounded-sm hover:bg-[#8c2b17] transition-colors"
                >
                  {hotelCta.label}{" "}&rarr;
                </a>
              )}
            </div>

            {/* Dave's own video about this place, with a take from its transcript */}
            {featuredVideo && (
              <FeaturedPlaceVideo placeName={place.name} video={featuredVideo} others={placeVideos.slice(1)} />
            )}

            {/* Neighborhood context */}
            {categoryCount > 3 && place.rating && (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {aboveAverage
                  ? `Rates above the average for ${c.name.toLowerCase()} near ${n.name} — one of ${categoryCount} we've tracked here.`
                  : `One of ${categoryCount} ${c.name.toLowerCase()} we've tracked near ${n.name}.`
                }
              </p>
            )}

            {/* Dave's Take — AI review summary */}
            {place.review_summary && (
              <div className="bg-paper dark:bg-white/5 border-l-2 border-ink dark:border-white p-6 space-y-4">
                <p className="kicker">Things to know</p>
                {place.review_summary.tldr && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed" data-speakable>
                    {place.review_summary.tldr}
                  </p>
                )}
                <p className="text-lg font-medium leading-snug text-slate-800 dark:text-slate-100" data-speakable>
                  {place.review_summary.consensus}
                </p>
                {(place.review_summary.highlights?.length ?? 0) > 0 && (
                  <ul className="space-y-1">
                    {place.review_summary.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <span className="text-sage mt-0.5 shrink-0">✓</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
                {(place.review_summary.lowlights?.length ?? 0) > 0 && (
                  <ul className="space-y-1">
                    {place.review_summary.lowlights.map((l, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-300">
                        <span className="text-denver-amber mt-0.5 shrink-0">⚠</span>
                        {l}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="pt-3 border-t border-rule dark:border-white/10">
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    <strong className="font-semibold text-slate-600 dark:text-slate-300">How this is written:</strong>{" "}
                    we run the full set of recent Google reviews through AI to pull out what guests consistently
                    say &mdash; including the complaints, which is why there&apos;s a downsides list rather than
                    only the good bits. It&apos;s rewritten as new reviews come in, so it describes the place as it
                    is now, not as it was whenever someone last got round to writing a paragraph about it.{" "}
                    <a
                      href={`https://search.google.com/local/reviews?placeid=${place.place_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-denver-amber transition-colors"
                    >
                      Read the reviews yourself on Google Maps
                    </a>.
                  </p>
                </div>
              </div>
            )}

            {/* Planning links — connects the ~391 hotel detail pages into the
                lodging cluster. Previously these pages linked to none of it. */}
            {isHotel && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="text-lg font-semibold mb-2">Planning a Denver stay?</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  How {n.name} compares to the rest of the city, what a Denver hotel actually costs once tax and
                  parking are in, and whether you need a car at all.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/denver/where-to-stay#${nSlug}`} className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                    Staying in {n.name}{" "}&rarr;
                  </Link>
                  <Link href="/denver/hotel-costs" className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                    What it really costs &rarr;
                  </Link>
                  <Link href="/denver/airport-train" className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                    Getting in from DEN &rarr;
                  </Link>
                  {Object.values(BRAND_HUBS)
                    .filter((hub) => subBrandOf(hub, place.name))
                    .slice(0, 1)
                    .map((hub) => (
                      <Link key={hub.slug} href={`/hotels/${hub.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                        Every {hub.brand} in Denver{" "}&rarr;
                      </Link>
                    ))}
                  {MOUNTAIN_VIEW_SLUGS.has(place.slug) && (
                    <Link href="/denver/mountain-view-hotels" className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                      Denver hotels with mountain views{" "}&rarr;
                    </Link>
                  )}
                  {nearestVenues(place.lat, place.lng, 2).map((v) => (
                    <Link key={v.href} href={v.href} className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                      Staying for {v.label}{" "}&rarr;
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Pet policy, for the hotels we've confirmed by phone. Booking sites
                disagree with each other on pet fees, so this is the number a dog
                owner came looking for, and the way into the full comparison. */}
            {petPolicy && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
                <h2 className="text-lg font-semibold mb-3">Bringing a dog?</h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div><dt className="inline font-medium">Pet fee: </dt><dd className="inline text-slate-600 dark:text-slate-400">{petPolicy.fee}</dd></div>
                  <div><dt className="inline font-medium">Weight limit: </dt><dd className="inline text-slate-600 dark:text-slate-400">{petPolicy.weight}</dd></div>
                  <div><dt className="inline font-medium">Max pets: </dt><dd className="inline text-slate-600 dark:text-slate-400">{petPolicy.maxPets}{petPolicy.dogsOnly ? " (dogs only)" : ""}</dd></div>
                  <div><dt className="inline font-medium">Dog alone in the room: </dt><dd className="inline text-slate-600 dark:text-slate-400">{petPolicy.leftAlone}</dd></div>
                </dl>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Confirmed with the front desk on{" "}
                  {new Date(petPolicy.checkedOn + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })}.
                  Hotel policies can change, so it never hurts to call ahead and be 100% sure your pup can come with.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href="/denver/pet-friendly-hotels" className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                    Compare every pet-friendly Denver hotel &rarr;
                  </Link>
                  {petPolicy.sourceUrl && (
                    <a href={petPolicy.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-300 dark:border-slate-700 hover:border-denver-amber hover:text-denver-amber text-sm font-medium rounded-sm transition-colors">
                      Hotel&apos;s pet policy
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Hours + People Order — side by side */}
            {(place.hours?.weekdayDescriptions || place.review_summary?.popular_dishes?.length) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                {/* Hours */}
                {place.hours?.weekdayDescriptions && (
                  <div>
                    <h2 className="text-lg font-semibold mb-3">Hours</h2>
                    <div className="space-y-1">
                      {place.hours.weekdayDescriptions.map((day) => (
                        <p key={day} className="text-sm text-slate-600 dark:text-slate-400">{day}</p>
                      ))}
                    </div>
                  </div>
                )}
                {/* People Order — food categories only */}
                {isFoodCategory && place.review_summary?.popular_dishes && place.review_summary.popular_dishes.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold mb-3">People Order</h2>
                    <ul className="space-y-2">
                      {place.review_summary.popular_dishes.map((dish, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          <span className="text-denver-amber">—</span>
                          {dish}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Things to do nearby — non-hotel pages */}
            {!isHotel && nearbyThingsToDo.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">{isThingsToDo ? "More to Do Nearby" : "Things To Do Nearby"}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {nearbyThingsToDo.map((a) => (
                    <Link
                      key={a.place_id}
                      href={`/denver/${nSlug}/things-to-do/${a.slug}`}
                      className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl px-3 py-2.5 hover:border-denver-amber transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{a.name}</p>
                        {a.rating && <p className="text-xs text-slate-400">★ {a.rating.toFixed(1)}</p>}
                      </div>
                      <span className="text-denver-amber text-xs shrink-0">&rarr;</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Restaurants nearby — things-to-do pages */}
            {isThingsToDo && nearbyDining.length > 0 && (
              <div>
                <h2 className="text-lg font-semibold mb-3">Restaurants Nearby</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {nearbyDining.map((r) => (
                    <Link
                      key={r.place_id}
                      href={`/denver/${nSlug}/restaurants/${r.slug}`}
                      className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl px-3 py-2.5 hover:border-denver-amber transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.name}</p>
                        {r.rating && <p className="text-xs text-slate-400">★ {r.rating.toFixed(1)}{r.price_level ? " · " + "$".repeat(r.price_level) : ""}</p>}
                      </div>
                      <span className="text-denver-amber text-xs shrink-0">&rarr;</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Nearby dining + activities — hotel pages only */}
            {isHotel && (nearbyDining.length > 0 || nearbyThingsToDo.length > 0) && (
              <div className="space-y-5">
                {nearbyDining.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold mb-3">Restaurants Near This Hotel</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {nearbyDining.map((r) => (
                        <Link
                          key={r.place_id}
                          href={`/denver/${nSlug}/restaurants/${r.slug}`}
                          className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl px-3 py-2.5 hover:border-denver-amber transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{r.name}</p>
                            {r.rating && (
                              <p className="text-xs text-slate-400">★ {r.rating.toFixed(1)}{r.price_level ? " · " + "$".repeat(r.price_level) : ""}</p>
                            )}
                          </div>
                          <span className="text-denver-amber text-xs shrink-0">&rarr;</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
                {nearbyThingsToDo.length > 0 && (
                  <div>
                    <h2 className="text-lg font-semibold mb-3">Things To Do Nearby</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {nearbyThingsToDo.map((a) => (
                        <Link
                          key={a.place_id}
                          href={`/denver/${nSlug}/things-to-do/${a.slug}`}
                          className="flex items-center gap-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl px-3 py-2.5 hover:border-denver-amber transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{a.name}</p>
                            {a.rating && <p className="text-xs text-slate-400">★ {a.rating.toFixed(1)}</p>}
                          </div>
                          <span className="text-denver-amber text-xs shrink-0">&rarr;</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bookable counterpart to the free/local list above. Hotel pages
                    only — a guided tour is a reasonable next step for someone
                    picking where to sleep, and makes no sense on a restaurant
                    page. Sits below the booking CTA on purpose: a room booking is
                    worth several times a tour, so it does not compete for the
                    scroll position above it. */}
                {isHotel && (
                  <ExperiencesStrip
                    term={experiencesTermFor(place.neighborhood_slug)}
                    heading="Book a tour or experience"
                    note="Guided versions of what is around this hotel, bookable for the dates you are already choosing."
                    compact
                  />
                )}
              </div>
            )}

            {/* Google Reviews */}
            {place.reviews && place.reviews.length > 0 && (
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 mb-4">
                  <h2 className="text-lg font-semibold">What Visitors Say</h2>
                  <a
                    href={`https://search.google.com/local/reviews?placeid=${place.place_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-400 underline hover:text-denver-amber transition-colors"
                  >
                    All reviews on Google Maps
                  </a>
                </div>
                <div className="space-y-4">
                  {place.reviews.filter((r) => r.text?.text).slice(0, 4).map((review, i) => (
                    <div key={i} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-denver-amber/20 flex items-center justify-center text-sm font-bold text-denver-amber shrink-0">
                          {review.authorAttribution?.displayName?.[0] ?? "G"}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{review.authorAttribution?.displayName ?? "Google Reviewer"}</p>
                          <p className="text-xs text-slate-400">{review.relativePublishTimeDescription}</p>
                        </div>
                        <div className="ml-auto flex items-center gap-0.5">
                          {[1,2,3,4,5].map((s) => (
                            <svg key={s} className={`w-3 h-3 ${s <= review.rating ? "text-denver-amber" : "text-slate-200 dark:text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20">
                              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-4">
                        {review.text!.text}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}


          </div>

          {/* Right: contact card + videos */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
              {/* Hotel booking CTAs */}
              {isHotel && hotelCta && (
                <a
                  href={hotelCta.href}
                  target="_blank"
                  rel={hotelCta.rel}
                  className="flex items-center justify-center w-full bg-denver-amber text-white font-bold py-3 px-4 rounded-xl hover:bg-[#8c2b17] transition-colors"
                >
                  {hotelCta.label}{" "}&rarr;
                </a>
              )}
              {place.phone && (
                <a href={`tel:${place.phone}`} className="flex items-center gap-3 text-sm hover:text-denver-amber transition-colors">
                  <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  {place.phone}
                </a>
              )}

              {place.address && (
                <a
                  href={`https://maps.google.com/?q=${encodeURIComponent(place.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-3 text-sm hover:text-denver-amber transition-colors"
                >
                  <svg className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {place.address}
                </a>
              )}

              {place.website && (
                <a
                  href={place.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm hover:text-denver-amber transition-colors truncate"
                >
                  <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  <span className="truncate">{place.website.replace(/^https?:\/\/(www\.)?/, "")}</span>
                </a>
              )}

              <Link
                href={`/denver/${nSlug}/${c.slug}`}
                className="block text-center text-sm text-slate-500 hover:text-denver-amber transition-colors pt-2 border-t border-slate-100 dark:border-slate-800"
              >
                &larr; More {c.name} near {n.name}
              </Link>
            </div>

            {/* Expedia stays + flights search — deliberately below the pre-filled
                "Reserve on Expedia" button, which is the higher-converting unit for
                someone who already wants this specific hotel. This one is for the
                visitor still comparing, so the copy says exactly that. */}
            {(isHotel || isThingsToDo) && (
              <BookYourTripCard
                pubref={`place-${cSlug}-${place.slug}`}
                heading={isHotel ? "Comparing a few hotels?" : "Visiting Denver?"}
                blurb={
                  isHotel
                    ? "Check your dates across every hotel in the area before you lock this one in."
                    : `Put your dates in to compare hotels near ${n.name} — and price the flight at the same time.`
                }
              />

            )}

            {/* Plan Your Day — things-to-do (sidebar) */}
            {isThingsToDo && (nearbyDining[0] || nearbyBar || nearbyHotelForEvening) && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-denver-amber mb-4">Plan Your Day</p>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-lg shrink-0">🎯</span>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400 uppercase tracking-wide">Activity</p>
                      <p className="text-sm font-semibold truncate">{place.name}</p>
                    </div>
                  </div>
                  {nearbyDining[0] && (
                    <>
                      <div className="flex items-center gap-2 pl-4">
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                        <span className="text-xs text-slate-400">then</span>
                      </div>
                      <Link href={`/denver/${nSlug}/restaurants/${nearbyDining[0].slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                        <span className="text-lg shrink-0">🍽</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Eat</p>
                          <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyDining[0].name}</p>
                          {nearbyDining[0].rating && <p className="text-xs text-slate-400">★ {nearbyDining[0].rating.toFixed(1)}{nearbyDining[0].price_level ? " · " + "$".repeat(nearbyDining[0].price_level) : ""}</p>}
                        </div>
                        <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                      </Link>
                    </>
                  )}
                  {nearbyBar && (
                    <>
                      <div className="flex items-center gap-2 pl-4">
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                        <span className="text-xs text-slate-400">then</span>
                      </div>
                      <Link href={`/denver/${nSlug}/bars/${nearbyBar.slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                        <span className="text-lg shrink-0">🍸</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Drinks</p>
                          <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyBar.name}</p>
                          {nearbyBar.rating && <p className="text-xs text-slate-400">★ {nearbyBar.rating.toFixed(1)}</p>}
                        </div>
                        <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                      </Link>
                    </>
                  )}
                  {nearbyHotelForEvening && (
                    <>
                      <div className="flex items-center gap-2 pl-4">
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                        <span className="text-xs text-slate-400">then</span>
                      </div>
                      <Link href={`/denver/${nSlug}/hotels/${nearbyHotelForEvening.slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                        <span className="text-lg shrink-0">🏨</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Stay</p>
                          <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyHotelForEvening.name}</p>
                          {nearbyHotelForEvening.rating && <p className="text-xs text-slate-400">★ {nearbyHotelForEvening.rating.toFixed(1)}</p>}
                        </div>
                        <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Plan Your Evening — restaurants (sidebar) */}
            {isRestaurant && (nearbyBar || nearbyHotelForEvening) && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-denver-amber mb-4">Plan Your Evening</p>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-lg shrink-0">🍽</span>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-400 uppercase tracking-wide">Dinner</p>
                      <p className="text-sm font-semibold truncate">{place.name}</p>
                    </div>
                  </div>
                  {nearbyBar && (
                    <>
                      <div className="flex items-center gap-2 pl-4">
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                        <span className="text-xs text-slate-400">then</span>
                      </div>
                      <Link href={`/denver/${nSlug}/bars/${nearbyBar.slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                        <span className="text-lg shrink-0">🍸</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Drinks</p>
                          <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyBar.name}</p>
                          {nearbyBar.rating && <p className="text-xs text-slate-400">★ {nearbyBar.rating.toFixed(1)}</p>}
                        </div>
                        <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                      </Link>
                    </>
                  )}
                  {nearbyHotelForEvening && (
                    <>
                      <div className="flex items-center gap-2 pl-4">
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                        <span className="text-xs text-slate-400">then</span>
                      </div>
                      <Link href={`/denver/${nSlug}/hotels/${nearbyHotelForEvening.slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                        <span className="text-lg shrink-0">🏨</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Stay</p>
                          <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyHotelForEvening.name}</p>
                          {nearbyHotelForEvening.rating && <p className="text-xs text-slate-400">★ {nearbyHotelForEvening.rating.toFixed(1)}</p>}
                        </div>
                        <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Plan Your Stay + Why this neighborhood — hotels (sidebar) */}
            {isHotel && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-widest text-denver-amber">Why Stay in {n.name}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{n.description}</p>
                  <Link href={`/denver/${nSlug}`} className="inline-flex items-center gap-1 text-sm font-semibold text-denver-amber hover:underline">
                    Explore {n.name}{" "}&rarr;
                  </Link>
                </div>
                {(nearbyDining[0] || nearbyThingsToDo[0]) && (
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold uppercase tracking-widest text-denver-amber mb-3">Plan Your Stay</p>
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-lg shrink-0">🏨</span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-400 uppercase tracking-wide">Your base</p>
                          <p className="text-sm font-semibold truncate">{place.name}</p>
                        </div>
                      </div>
                      {nearbyDining[0] && (
                        <>
                          <div className="flex items-center gap-2 pl-4">
                            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                            <span className="text-xs text-slate-400">then</span>
                          </div>
                          <Link href={`/denver/${nSlug}/restaurants/${nearbyDining[0].slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                            <span className="text-lg shrink-0">🍽</span>
                            <div className="min-w-0">
                              <p className="text-xs text-slate-400 uppercase tracking-wide">Dinner</p>
                              <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyDining[0].name}</p>
                              {nearbyDining[0].rating && <p className="text-xs text-slate-400">★ {nearbyDining[0].rating.toFixed(1)}</p>}
                            </div>
                            <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                          </Link>
                        </>
                      )}
                      {nearbyThingsToDo[0] && (
                        <>
                          <div className="flex items-center gap-2 pl-4">
                            <div className="w-px h-4 bg-slate-200 dark:bg-slate-700" />
                            <span className="text-xs text-slate-400">and</span>
                          </div>
                          <Link href={`/denver/${nSlug}/things-to-do/${nearbyThingsToDo[0].slug}`} className="flex items-center gap-3 hover:text-denver-amber transition-colors group">
                            <span className="text-lg shrink-0">🎭</span>
                            <div className="min-w-0">
                              <p className="text-xs text-slate-400 uppercase tracking-wide">Things to do</p>
                              <p className="text-sm font-semibold truncate group-hover:text-denver-amber">{nearbyThingsToDo[0].name}</p>
                              {nearbyThingsToDo[0].rating && <p className="text-xs text-slate-400">★ {nearbyThingsToDo[0].rating.toFixed(1)}</p>}
                            </div>
                            <span className="text-denver-amber text-xs ml-auto shrink-0">&rarr;</span>
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Hotels nearby — non-hotel pages */}
            {!isHotel && nearbyHotels.length > 0 && (
              <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900 rounded-2xl p-5 space-y-3">
                <p className="text-xs font-semibold uppercase tracking-widest text-denver-amber">Hotels Nearby</p>
                {nearbyHotels.map((hotel) => (
                  <div key={hotel.place_id} className="flex items-center gap-3">
                    <Link href={`/denver/${nSlug}/hotels/${hotel.slug}`} className="flex-1 min-w-0 group">
                      <p className="text-sm font-semibold truncate group-hover:text-denver-amber transition-colors">{hotel.name}</p>
                      {hotel.rating && (
                        <p className="text-xs text-slate-500">★ {hotel.rating.toFixed(1)} · {hotel.review_count?.toLocaleString()} reviews</p>
                      )}
                    </Link>
                    <a
                      href={bookingCta(hotel).href}
                      target="_blank"
                      rel={bookingCta(hotel).rel}
                      className="text-xs font-bold px-2.5 py-1.5 bg-denver-amber text-white rounded-lg hover:bg-[#8c2b17] transition-colors shrink-0"
                    >
                      Book
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* Related videos in sidebar */}
            {videos.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <h2 className="text-base font-semibold">Related Videos</h2>
                <div className="space-y-3">
                  {videos.map((video) => (
                    <VideoCard key={video.video_id} video={video} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ Section — visible content matches FAQPage schema for AI Overviews */}
      {placeFAQs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <h2 className="text-2xl font-bold mb-6">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {placeFAQs.map((faq, i) => (
              <div key={i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
                <h3 className="text-base font-semibold mb-2">{faq.question}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed" data-speakable>{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related places */}
      {nearby.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <h2 className="text-2xl font-bold mb-6">More {c.name} near {n.name}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {nearby.map((p) => (
              <PlaceCard key={p.place_id} place={p} neighborhoodSlug={nSlug} categorySlug={cSlug} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
