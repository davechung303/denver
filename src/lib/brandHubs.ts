// Brand hubs: every Hilton-, Marriott- and Hyatt-family hotel we track around Denver,
// compared on one page. Built for searches like "hilton hotels in denver", which were
// landing on a single hotel's detail page.
//
// Sub-brands are matched on the hotel's name, most specific first, so "Hilton Garden Inn"
// is caught before the bare "Hilton" rule. A hotel that matches nothing is not shown.

export type BrandKey = "hilton" | "marriott" | "hyatt";

export interface BrandHub {
  key: BrandKey;
  slug: string; // route under /hotels
  brand: string; // "Hilton"
  program: string; // "Hilton Honors"
  directUrl: string; // where to book if points matter
  subBrands: [label: string, pattern: RegExp][];
  pointsNote: string;
  pointsSource?: { label: string; url: string; checked: string };
  pubref: string;
}

export const BRAND_HUBS: Record<BrandKey, BrandHub> = {
  hilton: {
    key: "hilton",
    slug: "hilton-denver",
    brand: "Hilton",
    program: "Hilton Honors",
    directUrl: "https://www.hilton.com/",
    subBrands: [
      ["Waldorf Astoria", /waldorf/i],
      ["Conrad", /\bconrad\b/i],
      ["Signia", /signia/i],
      ["Curio Collection", /curio/i],
      ["Tapestry Collection", /tapestry/i],
      ["Canopy", /canopy by hilton/i],
      ["Motto", /motto by hilton/i],
      ["Tempo", /tempo by hilton/i],
      ["Hilton Garden Inn", /hilton garden inn/i],
      ["DoubleTree", /doubletree/i],
      ["Embassy Suites", /embassy suites/i],
      ["Homewood Suites", /homewood suites/i],
      ["Home2 Suites", /home2/i],
      ["Hampton", /hampton inn/i],
      ["Tru", /\btru by hilton/i],
      ["Spark", /spark by hilton/i],
      ["Hilton", /\bhilton\b/i],
    ],
    pointsNote:
      "Hilton says Honors members who book through a third-party site, Expedia included, don't earn Honors points, stay or night credits, or member benefits. If points or status are the reason you're picking a Hilton, book on hilton.com. If you just want the right hotel at the best price, the links below go to Expedia.",
    pointsSource: {
      label: "Hilton Help Center: booking through a third-party website",
      url: "https://www.hilton.com/en-gb/help-center/reservations/third-party-website-booking/",
      checked: "2026-12-06",
    },
    pubref: "hotels-brand-hilton",
  },
  marriott: {
    key: "marriott",
    slug: "marriott-denver",
    brand: "Marriott",
    program: "Marriott Bonvoy",
    directUrl: "https://www.marriott.com/",
    subBrands: [
      ["Ritz-Carlton", /ritz-?carlton/i],
      ["St. Regis", /st\.? regis/i],
      ["JW Marriott", /\bjw marriott/i],
      ["Luxury Collection", /luxury collection/i],
      ["Edition", /\bedition\b/i],
      ["Autograph Collection", /autograph collection/i],
      ["Tribute Portfolio", /tribute portfolio/i],
      ["Gaylord", /gaylord/i],
      ["Westin", /westin/i],
      ["Sheraton", /sheraton/i],
      ["Le Méridien", /m[eé]ridien/i],
      ["Renaissance", /renaissance/i],
      ["Delta Hotels", /delta hotels/i],
      ["AC Hotels", /\bac hotel/i],
      ["Aloft", /\baloft\b/i],
      ["Moxy", /\bmoxy\b/i],
      ["Element", /\belement (by|denver)/i],
      ["Courtyard", /courtyard/i],
      ["Residence Inn", /residence inn/i],
      ["SpringHill Suites", /springhill/i],
      ["Fairfield", /fairfield/i],
      ["TownePlace Suites", /towneplace/i],
      ["Four Points", /four points/i],
      ["Marriott", /marriott/i],
    ],
    pointsNote:
      "Marriott Bonvoy's terms class a room booked through an online travel channel, Expedia among them, as a non-qualifying rate: no points, no elite benefits and no elite night credit. If Bonvoy points or status are the reason you're picking a Marriott, book on marriott.com. If you just want the right hotel at the best price, the links below go to Expedia.",
    pointsSource: {
      label: "Marriott Bonvoy Loyalty Program Terms, section 2.1",
      url: "https://www.marriott.com/loyalty/terms/default.mi",
      checked: "2026-12-06",
    },
    pubref: "hotels-brand-marriott",
  },
  hyatt: {
    key: "hyatt",
    slug: "hyatt-denver",
    brand: "Hyatt",
    program: "World of Hyatt",
    directUrl: "https://www.hyatt.com/",
    subBrands: [
      ["Park Hyatt", /park hyatt/i],
      ["Grand Hyatt", /grand hyatt/i],
      ["Andaz", /\bandaz\b/i],
      ["Alila", /\balila\b/i],
      ["Thompson", /thompson .*hyatt/i],
      ["Unbound Collection", /unbound collection/i],
      ["JdV", /jdv by hyatt/i],
      ["Caption", /caption by hyatt/i],
      ["Hyatt Regency", /hyatt regency/i],
      ["Hyatt Centric", /hyatt centric/i],
      ["Hyatt Place", /hyatt place/i],
      ["Hyatt House", /hyatt house/i],
      ["Hyatt Studios", /hyatt studios/i],
      ["Hyatt", /\bhyatt\b/i],
    ],
    // TODO(verify): confirm against the World of Hyatt terms ("Ineligible Rates"). The terms
    // page redirected when checked on 2026-12-06, so this note makes no specific claim.
    pointsNote:
      "If World of Hyatt points or elite nights are the reason you're picking a Hyatt, book on hyatt.com and check the program terms first: like Hilton and Marriott, Hyatt limits what third-party bookings earn. If you just want the right hotel at the best price, the links below go to Expedia.",
    pubref: "hotels-brand-hyatt",
  },
};

export function subBrandOf(hub: BrandHub, name: string): string | null {
  for (const [label, re] of hub.subBrands) if (re.test(name)) return label;
  return null;
}
