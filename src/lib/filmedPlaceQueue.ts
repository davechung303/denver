import { supabaseAdmin } from "./supabase";
import { searchOnePlace, googlePlaceToRow, slugify } from "./places";
import { nameSimilarity, normalize, pathsForPlaces } from "./placeVideos";
import { isExcludedPlace } from "./excludedPlaces";
import { isOutOfArea } from "./neighborhoods";
import { FILMED_PLACE_ADDS, type FilmedPlaceAdd } from "./filmedPlaceAdds";

/**
 * Getting places Dave has filmed onto the site, and onto /map.
 *
 * The matcher (placeVideos.ts) can only link a video to a place that already
 * has a row in `places`. Everything Dave films that isn't in that table is
 * recorded in video_mentions as "missing" and goes nowhere. This closes the
 * gap in two steps, with a review in between:
 *
 *   search  For each entry in filmedPlaceAdds.ts (and each business a recent
 *           video is mainly about), look for it in `places`, and if it isn't
 *           there, run ONE Google Text Search. Store what was found, and which
 *           videos would be linked, in filmed_place_queue. Writes nothing else.
 *   apply   For queue rows a person has set to 'approved', insert the place
 *           (new ones only) and link its videos in place_videos. The matcher's
 *           take writer then picks those links up on its next run.
 *
 * Auto-approval is deliberately narrow: only a business a video from the last
 * 45 days is mainly about, where Google's top result has the same name, is
 * operational and is inside the metro. A whole new video about a place is
 * about as strong a sign as there is that it exists and is open.
 *
 * Cost: one Text Search per entry, once (≈ $0.035). A searched entry is never
 * searched again unless its queue row is deleted.
 */

const QUEUE = "filmed_place_queue";
const AUTO_WINDOW_DAYS = 45;

interface Job {
  key: string;
  name: string;
  query: string;
  category: string | null;
  aliases: string[];
  titleIncludes?: string[];
  expectArea?: string;
  source: string;
  note?: string;
}

function jobFromEntry(e: FilmedPlaceAdd): Job {
  return { ...e };
}

/** Category for a Google result when the entry didn't name one. */
function categoryFromTypes(types: string[] | undefined): string {
  const t = new Set(types ?? []);
  if (t.has("lodging") || t.has("hotel")) return "hotels";
  if (t.has("bar") || t.has("night_club") || t.has("brewery") || t.has("wine_bar")) return "bars";
  if (t.has("cafe") || t.has("coffee_shop") || t.has("bakery") || t.has("ice_cream_shop") || t.has("tea_house")) return "coffee";
  if (t.has("restaurant") || t.has("food") || t.has("meal_takeaway")) return "restaurants";
  return "things-to-do";
}

/** Videos whose mentions name this business, optionally narrowed by title. */
async function videosFor(job: Pick<Job, "aliases" | "titleIncludes">): Promise<{ ids: string[]; titles: string[]; primary: string[] }> {
  // One pattern per alias, every word in order ("Bob's Atomic Burgers" -> %bob%s%atomic%burgers%),
  // so a common word like "burgers" can't flood the result.
  const patterns = [...new Set(job.aliases.map((a) => `%${a.replace(/[^A-Za-z0-9]+/g, "%")}%`.replace(/%+/g, "%")))];
  if (patterns.length === 0) return { ids: [], titles: [], primary: [] };
  const { data } = await supabaseAdmin
    .from("video_mentions")
    .select("video_id, name, is_primary, youtube_videos(title)")
    .or(patterns.map((p) => `name.ilike.${p}`).join(","))
    .limit(200);

  const ids: string[] = [];
  const titles: string[] = [];
  const primary: string[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const row of (data ?? []) as any[]) {
    if (!job.aliases.some((a) => similarity(a, row.name) >= 0.85)) continue;
    const title: string = row.youtube_videos?.title ?? "";
    if (!title || /^(deleted|private) video$/i.test(title)) continue;
    if (job.titleIncludes && !job.titleIncludes.some((t) => title.toLowerCase().includes(t.toLowerCase()))) continue;
    if (ids.includes(row.video_id)) continue;
    ids.push(row.video_id);
    titles.push(title);
    if (row.is_primary) primary.push(row.video_id);
  }
  return { ids, titles, primary };
}

/**
 * Name similarity that also survives spacing ("GetRight's" vs "Get Right's")
 * and Google's decorated names ("Mango House - Enter South Side Only"): if
 * every word of the name we want is in theirs, that counts as 0.8.
 */
function similarity(want: string, got: string): number {
  const compact = (x: string) => normalize(x).replace(/\s+/g, "");
  if (compact(want) && compact(want) === compact(got)) return 1;
  const base = nameSimilarity(want, got);
  return Math.max(base, containsAllWords(want, got) ? 0.8 : 0);
}

function containsAllWords(want: string, got: string): boolean {
  const w = normalize(want).split(" ").filter(Boolean);
  const g = new Set(normalize(got).split(" "));
  return w.length > 0 && w.every((t) => g.has(t));
}

/** Kilometers from downtown Denver. */
function kmFromDenver(lat: number | null, lng: number | null): number {
  if (lat == null || lng == null) return Infinity;
  const dLat = ((lat - 39.7392) * Math.PI) / 180;
  const dLng = ((lng + 104.9903) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((39.7392 * Math.PI) / 180) * Math.cos((lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Refresh the video lists of rows not yet applied (cheap: database only). */
async function refreshVideoLists(): Promise<number> {
  const { data } = await supabaseAdmin.from(QUEUE).select("key, aliases, warnings").in("status", ["proposed", "approved"]);
  let changed = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const row of (data ?? []) as any[]) {
    const entry = FILMED_PLACE_ADDS.find((e) => e.key === row.key);
    const aliases: string[] = entry?.aliases ?? row.aliases ?? [];
    if (aliases.length === 0) continue;
    const v = await videosFor({ aliases, titleIncludes: entry?.titleIncludes });
    const warnings = (row.warnings as string[]).filter((w) => w !== "No videos found for these names");
    if (v.ids.length === 0) warnings.unshift("No videos found for these names");
    await supabaseAdmin
      .from(QUEUE)
      .update({ aliases, video_ids: v.ids, video_titles: v.titles, primary_video_ids: v.primary, warnings })
      .eq("key", row.key);
    changed++;
  }
  return changed;
}

/** A slug no other place uses: the name, then the name plus the city. */
async function freeSlug(name: string, address: string | null, placeId: string): Promise<string> {
  const base = slugify(name) || placeId.toLowerCase();
  const city = address?.split(",").map((s) => s.trim()).slice(-3, -2)[0];
  for (const candidate of [base, city ? `${base}-${slugify(city)}` : null, `${base}-${placeId.slice(-6).toLowerCase()}`]) {
    if (!candidate) continue;
    const { data } = await supabaseAdmin.from("places").select("place_id").eq("slug", candidate).limit(1);
    if (!data?.length || data[0].place_id === placeId) return candidate;
  }
  return `${base}-${placeId.slice(-6).toLowerCase()}`;
}

async function searchJob(job: Job) {
  const warnings: string[] = [];
  const videos = await videosFor(job);
  if (videos.ids.length === 0) warnings.push("No videos found for these names");
  if (job.note) warnings.push(job.note);

  const base = {
    key: job.key,
    name: job.name,
    query: job.query,
    source: job.source,
    note: job.note ?? null,
    aliases: job.aliases,
    video_ids: videos.ids,
    video_titles: videos.titles,
    primary_video_ids: videos.primary,
    searched_at: new Date().toISOString(),
  };

  // 1. Already on the site? Free, and avoids a duplicate row.
  const { data: onSite } = await supabaseAdmin
    .from("places")
    .select("place_id, name, slug, address, lat, lng, category_slug, neighborhood_slug")
    .ilike("name", `%${normalize(job.name).split(" ").sort((a, b) => b.length - a.length)[0] ?? job.name}%`)
    .limit(40);
  const existing = (onSite ?? [])
    .filter((p) => !isExcludedPlace(p.slug))
    .map((p) => ({ ...p, score: similarity(job.name, p.name) }))
    .filter((p) => p.score >= 0.8 && (!job.expectArea || (p.address ?? "").toLowerCase().includes(job.expectArea.toLowerCase())))
    .sort((a, b) => b.score - a.score);
  if (existing.length > 0) {
    const p = existing[0];
    if (existing.length > 1) warnings.push(`${existing.length} places on the site share this name; picked ${p.address ?? p.slug}`);
    return {
      ...base,
      status: "proposed",
      exists_on_site: true,
      place_id: p.place_id,
      found_name: p.name,
      found_address: p.address,
      lat: p.lat,
      lng: p.lng,
      category_slug: p.category_slug,
      neighborhood_slug: p.neighborhood_slug,
      business_status: null,
      similarity: p.score,
      place_row: null,
      warnings,
    };
  }

  // 2. One Google lookup.
  const results = await searchOnePlace(job.query);
  const scored = results
    // Location bias is only a bias: drop anything outside day-trip range (a
    // Las Vegas branch of a chain is not the place Dave filmed).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((r: any) => kmFromDenver(r.location?.latitude ?? null, r.location?.longitude ?? null) <= 80)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((r: any) => ({ r, score: similarity(job.name, r.displayName?.text ?? "") }))
    .sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best || best.score < 0.5) {
    return { ...base, status: "no_match", exists_on_site: false, warnings: [...warnings, `Google's top results: ${results.slice(0, 3).map((r: { displayName?: { text?: string } }) => r.displayName?.text).join("; ") || "none"}`] };
  }

  const r = best.r;
  const lat = r.location?.latitude ?? null;
  const lng = r.location?.longitude ?? null;
  const category = job.category ?? categoryFromTypes(r.types);
  const address: string | null = r.formattedAddress ?? null;
  if (best.score < 0.8) warnings.push(`Name differs: Google calls it "${r.displayName?.text}"`);
  if (job.expectArea && !(address ?? "").toLowerCase().includes(job.expectArea.toLowerCase())) warnings.push(`Expected ${job.expectArea}, got ${address}`);
  if (isOutOfArea(lat, lng, category)) warnings.push("Outside the area the site lists for this category; its page will be hidden");
  if (r.businessStatus && r.businessStatus !== "OPERATIONAL") warnings.push(`Google says ${r.businessStatus}`);

  const { data: dup } = await supabaseAdmin.from("places").select("place_id").eq("place_id", r.id).limit(1);
  const exists = !!dup?.length;
  // Google often decorates names ("Mango House - Enter South Side Only",
  // "Tea Street Parker"). If theirs contains every word of ours, use ours.
  const googleName: string = r.displayName?.text ?? job.name;
  const displayName = containsAllWords(job.name, googleName) ? job.name : googleName;
  const slug = exists ? null : await freeSlug(displayName, address, r.id);
  const row = exists ? null : { ...googlePlaceToRow(r, category, slug!), name: displayName };

  return {
    ...base,
    status: r.businessStatus === "CLOSED_PERMANENTLY" || r.businessStatus === "CLOSED_TEMPORARILY" ? "closed" : "proposed",
    exists_on_site: exists,
    place_id: r.id,
    found_name: r.displayName?.text ?? null,
    found_address: address,
    lat,
    lng,
    category_slug: category,
    neighborhood_slug: row?.neighborhood_slug ?? null,
    business_status: r.businessStatus ?? null,
    similarity: best.score,
    place_row: row,
    warnings,
  };
}

/** Businesses that a recent video is mainly about, with no page yet. */
async function recentMissingJobs(queued: { key: string; name: string; video_ids: string[] }[]): Promise<Job[]> {
  const known = new Set(queued.map((q) => q.key));
  const since = new Date(Date.now() - AUTO_WINDOW_DAYS * 86400_000).toISOString();
  const { data } = await supabaseAdmin
    .from("video_mentions")
    .select("video_id, name, area_hint, youtube_videos!inner(published_at)")
    .eq("status", "missing")
    .eq("is_primary", true)
    .gte("youtube_videos.published_at", since)
    .limit(50);
  const jobs: Job[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const m of (data ?? []) as any[]) {
    const key = `auto:${slugify(m.name)}`;
    if (known.has(key) || jobs.some((j) => j.key === key)) continue;
    // Already queued under another key (a sheet entry, or another spelling).
    if (queued.some((q) => q.video_ids.includes(m.video_id) && nameSimilarity(q.name, m.name) >= 0.6)) continue;
    jobs.push({
      key,
      name: m.name,
      query: `${m.name} ${m.area_hint ?? "Denver"} CO`,
      category: null,
      aliases: [m.name],
      source: "auto",
    });
  }
  return jobs;
}

function autoApprovable(row: { source: string; status: string; similarity?: number | null; business_status?: string | null; warnings: string[]; exists_on_site: boolean; video_ids: string[] }): boolean {
  return (
    row.source === "auto" &&
    row.status === "proposed" &&
    !row.exists_on_site &&
    (row.similarity ?? 0) >= 0.8 &&
    row.business_status === "OPERATIONAL" &&
    row.warnings.length === 0 &&
    row.video_ids.length > 0
  );
}

export async function searchFilmedPlaces(limit = 60, budgetMs = 240_000) {
  const started = Date.now();
  const { data: rows } = await supabaseAdmin.from(QUEUE).select("key, name, video_ids");
  const queued = (rows ?? []) as { key: string; name: string; video_ids: string[] }[];
  const known = new Set(queued.map((r) => r.key));

  // Sheet entries first; auto-proposals only once those are all searched, so
  // they can see which videos the sheet entries already cover.
  const pendingEntries = FILMED_PLACE_ADDS.filter((e) => !known.has(e.key)).map(jobFromEntry);
  const jobs = (pendingEntries.length > 0 ? pendingEntries : await recentMissingJobs(queued)).slice(0, limit);

  const summary = { searched: 0, refreshed: 0, proposed: 0, autoApproved: 0, onSite: 0, noMatch: 0, closed: 0, errors: 0, log: [] as string[] };
  summary.refreshed = await refreshVideoLists();
  for (const job of jobs) {
    if (Date.now() - started > budgetMs) break;
    try {
      const row = await searchJob(job);
      if (autoApprovable(row as Parameters<typeof autoApprovable>[0])) (row as { status: string }).status = "approved";
      const { error } = await supabaseAdmin.from(QUEUE).upsert(row, { onConflict: "key" });
      if (error) throw new Error(error.message);
      summary.searched++;
      if (row.status === "approved") summary.autoApproved++;
      else if (row.status === "proposed") summary.proposed++;
      else if (row.status === "no_match") summary.noMatch++;
      else if (row.status === "closed") summary.closed++;
      if (row.exists_on_site) summary.onSite++;
      summary.log.push(`${job.key}: ${row.status}${row.exists_on_site ? " (on site)" : ""} → ${"found_address" in row ? row.found_address : "-"}; ${row.video_ids.length} videos`);
    } catch (err) {
      summary.errors++;
      summary.log.push(`ERROR ${job.key}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return summary;
}

export async function applyFilmedPlaces() {
  const { data: rows } = await supabaseAdmin.from(QUEUE).select("*").eq("status", "approved").limit(100);
  const summary = { applied: 0, placesAdded: 0, linksAdded: 0, errors: 0, changedPlaceIds: [] as string[], log: [] as string[] };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const row of (rows ?? []) as any[]) {
    try {
      if (!row.place_id) throw new Error("approved row has no place_id");
      if (!row.exists_on_site && row.place_row) {
        const { error } = await supabaseAdmin.from("places").upsert(row.place_row, { onConflict: "place_id", ignoreDuplicates: true });
        if (error) throw new Error(`places: ${error.message}`);
        summary.placesAdded++;
      }

      if (row.video_ids.length > 0) {
        const links = (row.video_ids as string[]).map((video_id) => ({
          place_id: row.place_id,
          video_id,
          confidence: 0.9,
          mention_name: row.name,
          // Primary only when the video is mainly about this place and nothing else was linked to it.
          is_primary: (row.primary_video_ids as string[]).includes(video_id),
        }));
        // ignoreDuplicates: never touch an existing link, so a hidden one stays hidden.
        const { error } = await supabaseAdmin.from("place_videos").upsert(links, { onConflict: "place_id,video_id", ignoreDuplicates: true });
        if (error) throw new Error(`place_videos: ${error.message}`);
        summary.linksAdded += links.length;

        // Mark those mentions as on the site, so reports and auto-proposals skip them.
        const names = [row.name, ...((row.aliases as string[] | null) ?? [])];
        const { data: mentions } = await supabaseAdmin
          .from("video_mentions")
          .select("video_id, name")
          .in("video_id", row.video_ids);
        for (const m of mentions ?? []) {
          if (!names.some((n) => nameSimilarity(n, m.name) >= 0.85)) continue;
          await supabaseAdmin
            .from("video_mentions")
            .update({ status: "on_site", place_id: row.place_id })
            .eq("video_id", m.video_id)
            .eq("name", m.name);
        }
      }

      await supabaseAdmin.from(QUEUE).update({ status: "applied", applied_at: new Date().toISOString() }).eq("key", row.key);
      summary.applied++;
      summary.changedPlaceIds.push(row.place_id);
      summary.log.push(`${row.key}: applied (${row.video_ids.length} videos)`);
    } catch (err) {
      summary.errors++;
      summary.log.push(`ERROR ${row.key}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return { ...summary, paths: await pathsForPlaces(summary.changedPlaceIds) };
}
