import type { MetadataRoute } from "next";
import { ARTICLES_PER_PAGE } from "@/lib/articlesArchive";
import { NEIGHBORHOODS, CATEGORIES, isOutOfArea } from "@/lib/neighborhoods";
import { SUBCATEGORIES } from "@/lib/subcategories";
import { EVENT_GUIDES } from "@/lib/eventGuides";
import { COMPARISONS } from "@/lib/stayComparisons";
import { supabase } from "@/lib/supabase";
import { isExcludedPlace } from "@/lib/excludedPlaces";

const BASE_URL = "https://davelovesdenver.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${BASE_URL}/articles`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${BASE_URL}/events`, lastModified: now, changeFrequency: "daily", priority: 0.6 },
    { url: `${BASE_URL}/map`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
  ];

  const neighborhoodPages: MetadataRoute.Sitemap = NEIGHBORHOODS.map((n) => ({
    url: `${BASE_URL}/denver/${n.slug}`,
    lastModified: now,
    changeFrequency: "daily" as const,
    priority: 0.9,
  }));

  // Category pages that 301 to an editorial guide (see next.config.ts redirects).
  const redirectedCategoryPages = new Set(["airport/hotels"]);
  const categoryPages: MetadataRoute.Sitemap = NEIGHBORHOODS.flatMap((n) =>
    CATEGORIES.filter((c) => !redirectedCategoryPages.has(`${n.slug}/${c.slug}`)).map((c) => ({
      url: `${BASE_URL}/denver/${n.slug}/${c.slug}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    }))
  );

  // Subcategory pages (restaurants/bars subcategories per neighborhood)
  const subcategoryPages: MetadataRoute.Sitemap = NEIGHBORHOODS.flatMap((n) =>
    Object.entries(SUBCATEGORIES).flatMap(([categorySlug, subs]) =>
      subs.map((s) => ({
        url: `${BASE_URL}/denver/${n.slug}/${categorySlug}/${s.slug}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      }))
    )
  );

  // Article pages from Supabase
  const { data: articles } = await supabase
    .from("articles")
    .select("slug, updated_at")
    .order("updated_at", { ascending: false });

  const articlePages: MetadataRoute.Sitemap = (articles ?? []).map((a) => ({
    url: `${BASE_URL}/articles/${a.slug}`,
    lastModified: a.updated_at ? new Date(a.updated_at) : now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  // Archive pages, so older articles are linked from somewhere crawlable.
  // Page size comes from lib/articlesArchive.ts.
  const archivePages: MetadataRoute.Sitemap = Array.from(
    { length: Math.max(0, Math.ceil((articles ?? []).length / ARTICLES_PER_PAGE) - 1) },
    (_, i) => ({
      url: `${BASE_URL}/articles/page/${i + 2}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.4,
    })
  );

  // Place pages — paginate through all ~2,800 places with real lastModified from cached_at
  const placePages: MetadataRoute.Sitemap = [];
  let from = 0;
  const PAGE_SIZE = 1000;
  while (true) {
    const { data } = await supabase
      .from("places")
      .select("neighborhood_slug, category_slug, slug, cached_at, lat, lng, rating, photos")
      .range(from, from + PAGE_SIZE - 1);
    if (!data || data.length === 0) break;
    for (const p of data) {
      // An excluded business should not be in the index at all — its detail page
      // now 404s, and a sitemap entry pointing at a 404 is a crawl error.
      if (isExcludedPlace(p.slug)) continue;
      // Out-of-area places (beyond day-trip range, or non-attractions beyond
      // the metro) 404 now, so they don't belong in the sitemap either.
      if (isOutOfArea(p.lat, p.lng, p.category_slug)) continue;
      // Same test the detail page uses before it 404s (isUsefulPlace): no
      // rating and no photo means a shell record. Ahrefs found ~30 sitemap
      // URLs like that, all returning 404.
      const hasPhoto = Array.isArray(p.photos) && p.photos.length > 0;
      if (!(p.rating != null && p.rating > 0) && !hasPhoto) continue;
      placePages.push({
        url: `${BASE_URL}/denver/${p.neighborhood_slug}/${p.category_slug}/${p.slug}`,
        lastModified: p.cached_at ? new Date(p.cached_at) : now,
        changeFrequency: "weekly" as const,
        priority: 0.6,
      });
    }
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return [
    ...staticPages,
    { url: `${BASE_URL}/denver`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-steakhouses`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-pizza`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-sushi`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-mexican-food`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-burgers`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/best-bars`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/denver/best-coffee`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/denver/best-things-to-do`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/denver/for-foodies`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.85 },
    { url: `${BASE_URL}/denver/where-to-stay`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    // Derived, not listed: same reason as the event guides below — a hardcoded
    // list is how a page ships and then sits outside the sitemap for weeks.
    ...COMPARISONS.map((c) => ({
      url: `${BASE_URL}/denver/where-to-stay/${c.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${BASE_URL}/hotels`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.9 },
    { url: `${BASE_URL}/denver/airport-train`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/hotel-costs`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/is-downtown-denver-safe`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/hotel-parking`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/hotel-free-parking`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/bachelorette-party-hotels`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/mountain-view-hotels`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/pet-friendly-hotels`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/new-hotels-in-denver`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/hotels-near-light-rail`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/resort-fees`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/ski-basecamp`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/den-layover`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/red-rocks-what-to-know`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/altitude`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.75 },
    { url: `${BASE_URL}/denver/coors-field-parking`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.75 },
    { url: `${BASE_URL}/denver/red-rocks-shuttle`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.75 },
    { url: `${BASE_URL}/denver/denver-airport-shuttle`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.75 },
    { url: `${BASE_URL}/hotels/great-american-beer-festival`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 },
    { url: `${BASE_URL}/hotels/near-red-rocks`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    // Derived, not listed: hardcoding these is what left GABF outside the
    // event system and unlisted guides out of the sitemap for weeks.
    ...EVENT_GUIDES.map((e) => ({
      url: `${BASE_URL}/hotels/${e.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${BASE_URL}/hotels/near-empower-field`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-union-station`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/denver-airport-park-and-fly`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/hilton-denver`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${BASE_URL}/hotels/marriott-denver`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${BASE_URL}/hotels/hyatt-denver`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.7 },
    { url: `${BASE_URL}/hotels/near-coors-field`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-ball-arena`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-mission-ballroom`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-fiddlers-green`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-convention-center`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-denver-airport`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-botanic-gardens`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-cherry-creek`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/best-value-denver`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-denver-zoo`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-elitch-gardens`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-national-western`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/hotels/near-anschutz`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    { url: `${BASE_URL}/events/red-rocks`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/ball-arena`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/coors-field`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/empower-field`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/mission-ballroom`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/fiddlers-green`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/events/ogden-theatre`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${BASE_URL}/events/paramount-theatre`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${BASE_URL}/events/dicks-sporting-goods-park`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 },
    { url: `${BASE_URL}/denver/hidden-gems`, lastModified: now, changeFrequency: "daily" as const, priority: 0.85 },
    { url: `${BASE_URL}/denver/experiences`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.85 },
    { url: `${BASE_URL}/videos`, lastModified: now, changeFrequency: "daily" as const, priority: 0.6 },
    ...neighborhoodPages,
    ...categoryPages,
    ...subcategoryPages,
    ...articlePages,
    ...archivePages,
    ...placePages,
  ];
}
