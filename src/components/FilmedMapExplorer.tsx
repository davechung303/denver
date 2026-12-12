"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import VideoMapWrapper from "@/components/VideoMapWrapper";
import type { PinKind, VideoMapPin } from "@/lib/placeVideos";

export interface ExplorerPin extends VideoMapPin {
  /** Site neighborhood name, worked out from coordinates on the server. */
  area: string;
}

const KINDS: { kind: PinKind; label: string; dot: string }[] = [
  { kind: "eat", label: "Eat", dot: "#111827" },
  { kind: "drink", label: "Drink", dot: "#7c3aed" },
  { kind: "coffee", label: "Coffee & sweets", dot: "#b45309" },
  { kind: "do", label: "Things to do", dot: "#047857" },
  { kind: "stay", label: "Stay", dot: "#1d4ed8" },
];

type Sort = "newest" | "views" | "az";

const NEW_DAYS = 60;

function monthYear(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "America/Denver" });
}

function compactViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

/**
 * The /map explorer: filters and a searchable list beside the map. Picking a
 * place in the list opens its pin; tapping a pin highlights it in the list.
 * Everything runs on data baked into the page, so it adds no server work.
 */
export default function FilmedMapExplorer({ pins, now }: { pins: ExplorerPin[]; now: string }) {
  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<Set<PinKind>>(new Set());
  const [area, setArea] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [onlyNew, setOnlyNew] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const newCutoff = new Date(now).getTime() - NEW_DAYS * 86400_000;
  const isNew = (p: ExplorerPin) => !!p.latestAt && new Date(p.latestAt).getTime() >= newCutoff;

  const areas = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of pins) counts.set(p.area, (counts.get(p.area) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [pins]);

  const kindCounts = useMemo(() => {
    const c = new Map<PinKind, number>();
    for (const p of pins) c.set(p.kind, (c.get(p.kind) ?? 0) + 1);
    return c;
  }, [pins]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = pins.filter(
      (p) =>
        (kinds.size === 0 || kinds.has(p.kind)) &&
        (!area || p.area === area) &&
        (!onlyNew || isNew(p)) &&
        (!q || p.name.toLowerCase().includes(q) || p.area.toLowerCase().includes(q) || p.videos.some((v) => v.title.toLowerCase().includes(q)))
    );
    out.sort((a, b) =>
      sort === "az"
        ? a.name.localeCompare(b.name)
        : sort === "views"
          ? b.views - a.views
          : (b.latestAt ?? "").localeCompare(a.latestAt ?? "")
    );
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pins, query, kinds, area, sort, onlyNew]);

  const fitKey = `${[...kinds].sort().join(",")}|${area}|${onlyNew}|${query.trim().toLowerCase()}`;

  const toggleKind = (k: PinKind) =>
    setKinds((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });

  const chip = (active: boolean) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors ${
      active
        ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white"
        : "border-slate-300 dark:border-slate-700 hover:border-slate-500"
    }`;

  return (
    <div>
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search a place, dish or video"
          aria-label="Search places"
          className="w-full sm:w-64 px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
        />
        <button type="button" className={chip(kinds.size === 0)} onClick={() => setKinds(new Set())}>
          All <span className="opacity-60">{pins.length}</span>
        </button>
        {KINDS.filter((k) => kindCounts.get(k.kind)).map((k) => (
          <button key={k.kind} type="button" className={chip(kinds.has(k.kind))} onClick={() => toggleKind(k.kind)} aria-pressed={kinds.has(k.kind)}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: k.dot }} aria-hidden="true" />
            {k.label} <span className="opacity-60">{kindCounts.get(k.kind)}</span>
          </button>
        ))}
        <button type="button" className={chip(onlyNew)} onClick={() => setOnlyNew((v) => !v)} aria-pressed={onlyNew}>
          New in the last {NEW_DAYS} days
        </button>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          aria-label="Neighborhood"
          className="px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
        >
          <option value="">Every neighborhood</option>
          {areas.map(([name, n]) => (
            <option key={name} value={name}>
              {name} ({n})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-4">
        <div className="h-[62vh] min-h-[420px] lg:h-[72vh] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 lg:order-1">
          <VideoMapWrapper pins={visible} zoom={11} selectedId={selectedId} onSelect={setSelectedId} fitKey={fitKey} />
        </div>

        <div className="lg:order-2 lg:h-[72vh] flex flex-col min-h-0">
          <div className="flex items-center justify-between gap-2 mb-2 text-sm">
            <p className="text-slate-600 dark:text-slate-400" aria-live="polite">
              {visible.length === pins.length ? `${pins.length} places` : `${visible.length} of ${pins.length} places`}
            </p>
            <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              Sort
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="bg-transparent border-b border-slate-300 dark:border-slate-700">
                <option value="newest">Newest video</option>
                <option value="views">Most watched</option>
                <option value="az">A to Z</option>
              </select>
            </label>
          </div>

          <ul className="lg:overflow-y-auto lg:pr-1 divide-y divide-slate-200 dark:divide-slate-800 max-h-[60vh] overflow-y-auto lg:max-h-none">
            {visible.map((p) => {
              const active = p.placeId === selectedId;
              return (
                <li key={p.placeId}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(active ? null : p.placeId)}
                    className={`w-full text-left flex gap-3 py-3 px-2 rounded-lg transition-colors ${
                      active ? "bg-amber-50 dark:bg-slate-800" : "hover:bg-slate-50 dark:hover:bg-slate-900"
                    }`}
                    aria-pressed={active}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.ytimg.com/vi/${p.videos[0].id}/mqdefault.jpg`}
                      alt=""
                      loading="lazy"
                      className="w-24 h-[54px] shrink-0 rounded-md object-cover bg-slate-200 dark:bg-slate-800"
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold leading-tight truncate">{p.name}</span>
                        {isNew(p) && (
                          <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-white bg-denver-amber rounded px-1.5 py-0.5">New</span>
                        )}
                      </span>
                      <span className="block text-xs text-slate-500 mt-0.5">
                        {p.area} · {KINDS.find((k) => k.kind === p.kind)?.label}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {p.videos.length === 1 ? "1 video" : `${p.videos.length} videos`}
                        {p.latestAt ? ` · filmed ${monthYear(p.latestAt)}` : ""}
                        {p.views > 0 ? ` · ${compactViews(p.views)} views` : ""}
                      </span>
                    </span>
                  </button>
                  {active && (
                    <Link href={p.href} className="block ml-[108px] -mt-1 mb-3 text-sm font-semibold text-denver-amber hover:underline">
                      Hours, my take and what&apos;s nearby &rarr;
                    </Link>
                  )}
                </li>
              );
            })}
            {visible.length === 0 && (
              <li className="py-6 text-sm text-slate-500">
                Nothing matches.{" "}
                <button
                  type="button"
                  className="text-denver-amber font-semibold"
                  onClick={() => {
                    setQuery("");
                    setKinds(new Set());
                    setArea("");
                    setOnlyNew(false);
                  }}
                >
                  Clear the filters
                </button>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
