// Places Dave has filmed that need a page, or need linking to the page they
// already have, so they show on /map and get his video on their page.
//
// Source: the "Places Dave filmed without a page" sheet (Nov 2026), built from
// video_mentions. Dave ticked the rows below and corrected the names the
// auto-captions mangled; his corrections are used as `name`. Rows he marked
// closed (Rosso Pomodoro, Pizzeria Locale, Seoul Mandoo, Mian Fresh Noodle Bar)
// are deliberately absent.
//
// Each entry goes through /api/add-filmed-places (see filmedPlaceQueue.ts):
// searched, reviewed, then applied. Adding an entry here is safe: nothing
// reaches `places` until its queue row is approved.

export interface FilmedPlaceAdd {
  /** Stable key; the queue row's primary key. Never reuse one. */
  key: string;
  /** The business's real name. */
  name: string;
  /** Google Text Search query: name plus enough area to pick the right location. */
  query: string;
  /** Site category to file a new place under. */
  category: "restaurants" | "bars" | "coffee" | "things-to-do" | "hotels";
  /**
   * Names the business was recorded under in video_mentions (caption
   * spellings included). Videos whose mentions match one of these get linked.
   */
  aliases: string[];
  /**
   * Only link videos whose title contains one of these (case-insensitive).
   * Used where two locations of one business are in different videos.
   */
  titleIncludes?: string[];
  /** Expected place: city or street that should appear in Google's address. */
  expectArea?: string;
  /** "sheet" = Dave ticked it; "link" = the page exists, the matcher missed it. */
  source: "sheet" | "link";
  note?: string;
}

const s = (e: Omit<FilmedPlaceAdd, "source">): FilmedPlaceAdd => ({ ...e, source: "sheet" });
const l = (e: Omit<FilmedPlaceAdd, "source">): FilmedPlaceAdd => ({ ...e, source: "link" });

export const FILMED_PLACE_ADDS: FilmedPlaceAdd[] = [
  // --- Dave ticked "Add a page?" -------------------------------------------
  s({ key: "cencalli-parker", name: "Cencalli Taqueria", query: "Cencalli Taqueria Parker CO", category: "restaurants", aliases: ["Senali Taqueria", "Cencalli Taqueria", "Cencalli"], expectArea: "Parker", note: "Parker location; the Littleton one already has a page" }),
  s({ key: "linglon-dumpling-house", name: "Linglon Dumpling House", query: "Linglon Dumpling House Denver CO", category: "restaurants", aliases: ["Linglong Dumpling House", "Linglon Dumpling House", "Linglong"], note: "Dave: the business name is Linglon" }),
  s({ key: "rocky-mountain-momo", name: "Rocky Mountain Momo", query: "Rocky Mountain Momo Greenwood Village CO", category: "restaurants", aliases: ["Rocky Mountain Momo"], expectArea: "Greenwood Village" }),
  s({ key: "golden-banh-mi", name: "Golden Banh Mi", query: "Golden Banh Mi Aurora CO", category: "restaurants", aliases: ["Golden Banh Mi"], expectArea: "Aurora" }),
  s({ key: "tea-street-parker", name: "Tea Street", query: "Tea Street Parker CO", category: "coffee", aliases: ["Tea Street"], expectArea: "Parker" }),
  s({ key: "poulette-bakeshop", name: "Poulette Bakeshop", query: "Poulette Bakeshop Mainstreet Parker CO", category: "coffee", aliases: ["Poulette Bakeshop", "Poulette"], expectArea: "Parker", note: "Dave: use the new Mainstreet address" }),
  s({ key: "shawarma-mediterranean-grill", name: "Shawarma Mediterranean Grill", query: "Shawarma Mediterranean Grill Centennial CO", category: "restaurants", aliases: ["Shawarma Mediterranean Grill"], expectArea: "Centennial" }),
  s({ key: "dancing-noodle", name: "Dancing Noodle", query: "Dancing Noodle Parker CO", category: "restaurants", aliases: ["Dancing Noodle"], expectArea: "Parker" }),
  s({ key: "tiger-den-tea-house", name: "Tiger Den Tea House", query: "Tiger Den Tea House Highlands Ranch CO", category: "coffee", aliases: ["Tiger Den Tea House", "Tiger Den"], expectArea: "Highlands Ranch" }),
  s({ key: "venalonzos-centennial", name: "Venalonzo's Tacos", query: "Venalonzo's Tacos Centennial CO", category: "restaurants", aliases: ["Alonzo's Tacos", "Venalonzo's Tacos", "Venalonzos"], titleIncludes: ["Hidden Gem Food Spots"], expectArea: "Centennial" }),
  s({ key: "venalonzos-parker", name: "Venalonzo's Tacos", query: "Venalonzo's Tacos Parker CO", category: "restaurants", aliases: ["Alonzo's Tacos", "Venalonzo's Tacos", "Venalonzos"], titleIncludes: ["10 NEW", "South Edition", "Cursed Location"], expectArea: "Parker" }),
  s({ key: "capital-one-lounge-dia", name: "Capital One Lounge", query: "Capital One Lounge Denver International Airport", category: "things-to-do", aliases: ["Capital One Lounge"], expectArea: "Denver" }),
  s({ key: "lucys-burger-bar", name: "Lucy's Burger Bar", query: "Lucy's Burger Bar Tennyson Denver CO", category: "restaurants", aliases: ["Lucy's Burger Bar", "Lucys Burger Bar"] }),
  s({ key: "basketball-social-house", name: "Basketball Social House", query: "Basketball Social House Centennial CO", category: "things-to-do", aliases: ["Basketball Social House"], expectArea: "Centennial" }),
  s({ key: "little-man-ice-cream", name: "Little Man Ice Cream", query: "Little Man Ice Cream 16th St Denver CO", category: "coffee", aliases: ["Little Man Ice Cream", "Little Man"], titleIncludes: ["Historic Gas Station", "Little Man"], note: "LoHi shop; the DIA outpost video is left off" }),
  s({ key: "grandview-tavern", name: "Grandview Tavern & Grill", query: "Grandview Tavern Arvada CO", category: "restaurants", aliases: ["Grandview Tavern & Grill", "Grandview Tavern"], expectArea: "Arvada" }),
  s({ key: "chicha-san-chen", name: "Chicha San Chen", query: "Chicha San Chen Westminster CO", category: "coffee", aliases: ["Chicha San Chen"], expectArea: "Westminster" }),
  s({ key: "17-szechuan-taste", name: "17 Szechuan Taste", query: "17 Szechuan Taste Westminster CO", category: "restaurants", aliases: ["17 Sichuan Taste", "17 Szechuan Taste"], expectArea: "Westminster", note: "Dave: it's in Westminster" }),
  s({ key: "get-rights", name: "Get Right's", query: "Get Right's Wheat Ridge CO", category: "restaurants", aliases: ["Get Right's", "Get Rights", "GetRight's"], expectArea: "Wheat Ridge" }),
  s({ key: "annes-pie-cafe", name: "Anne's Pie Cafe", query: "Anne's Pie Cafe Wheat Ridge CO", category: "restaurants", aliases: ["Ann's Pie Cafe", "Anne's Pie Cafe"], expectArea: "Wheat Ridge" }),
  s({ key: "ca-phe-thornton", name: "Ca Phe", query: "Ca Phe Vietnamese Thornton CO", category: "restaurants", aliases: ["Cafe Banh Mi", "Ca Phe"], expectArea: "Thornton", note: "Captions said Cafe Banh Mi; Dave: it's Ca Phe in Thornton" }),
  s({ key: "bobs-atomic-burgers", name: "Bob's Atomic Burgers", query: "Bob's Atomic Burgers Golden CO", category: "restaurants", aliases: ["Bob's Atomic Burgers"], expectArea: "Golden" }),
  s({ key: "fat-sullys", name: "Fat Sully's", query: "Fat Sully's Pizza Colfax Denver CO", category: "restaurants", aliases: ["Fat Sully's", "Fat Sullys"] }),
  s({ key: "twansburger", name: "Twansburger", query: "Twansburger Denver CO", category: "restaurants", aliases: ["Twansburg", "Twansburger"], note: "Dave: the name is Twansburger (first search used the caption spelling)" }),
  s({ key: "slaters-5050", name: "Slater's 50/50", query: "Slater's 50/50 Colorado", category: "restaurants", aliases: ["Slater's 50/50", "Slaters 50/50"], note: "Chain: check the location is the one in the video, and that it's open" }),
  s({ key: "grandpas-burger-haven", name: "Grandpa's Burger Haven", query: "Grandpa's Burger Haven Denver CO", category: "restaurants", aliases: ["Grandpa's Burger Haven"] }),
  s({ key: "my-brothers-bar", name: "My Brother's Bar", query: "My Brother's Bar 15th St Denver CO", category: "bars", aliases: ["My Brother's Bar", "My Brothers Bar"] }),
  s({ key: "atomic-cowboy", name: "Atomic Cowboy", query: "Atomic Cowboy Colfax Denver CO", category: "bars", aliases: ["Atomic Cowboy"], note: "Several locations: check which one the video shows" }),
  s({ key: "park-burger", name: "Park Burger", query: "Park Burger Denver CO", category: "restaurants", aliases: ["Park Burger"], note: "Several locations: check which one the video shows" }),
  s({ key: "yus-noodle-shop", name: "Yu's Noodle Shop", query: "Yu's Noodle Shop Lone Tree CO", category: "restaurants", aliases: ["Yu's Noodle Shop", "Yus Noodle Shop"], expectArea: "Lone Tree" }),
  s({ key: "cm-chicken", name: "CM Chicken", query: "CM Chicken Highlands Ranch CO", category: "restaurants", aliases: ["CM Chicken"], expectArea: "Highlands Ranch" }),
  s({ key: "castleview-cafe", name: "Castleview Cafe", query: "Castleview Cafe Castle Rock CO", category: "restaurants", aliases: ["Castle View Cafe", "Castleview Cafe"], expectArea: "Castle Rock", note: "Castle Rock is past the site's 40 km restaurant radius, so its page may be hidden" }),
  s({ key: "na-favola", name: "Na Favola", query: "Na Favola Cherry Hills Village CO", category: "restaurants", aliases: ["Npola", "Nafavola", "Na Favola"], note: "Dave: Na Favola" }),
  s({ key: "catira", name: "Catira", query: "Catira Venezuelan Greenwood Village CO", category: "restaurants", aliases: ["Kacita", "Kata", "Catira"], expectArea: "Greenwood Village", note: "Dave: Catira, Venezuelan, at The Landmark" }),
  s({ key: "dough-counter", name: "Dough Counter", query: "Dough Counter Denver CO", category: "restaurants", aliases: ["Dough Counter", "D Counter"] }),
  s({ key: "temaki-den", name: "Temaki Den", query: "Temaki Den Denver CO", category: "restaurants", aliases: ["Temaki Den", "Tamaki Den"] }),
  s({ key: "kizaki", name: "Kizaki", query: "Kizaki Japanese Denver CO", category: "restaurants", aliases: ["Kizaki"], note: "Dave asked to make sure Kizaki has a page" }),
  s({ key: "bryans-dumpling-house", name: "Bryan's Dumpling House", query: "Bryan's Dumpling House Greenwood Village CO", category: "restaurants", aliases: ["Bryan's Dumpling House"], expectArea: "Greenwood Village" }),
  s({ key: "glo-noodle-house", name: "Glo Noodle House", query: "Glo Noodle House Denver CO", category: "restaurants", aliases: ["Glo Noodle House"] }),
  s({ key: "yuan-wonton", name: "Yuan Wonton", query: "Yuan Wonton Denver CO", category: "restaurants", aliases: ["Yuan Wonton"] }),
  s({ key: "lao-wang-noodle-house", name: "Lao Wang Noodle House", query: "Lao Wang Noodle House Denver CO", category: "restaurants", aliases: ["Lao Wang Noodle House"] }),
  s({ key: "masons-dumpling-city-park", name: "Mason's Dumpling Shop", query: "Mason's Dumpling Shop City Park Denver CO", category: "restaurants", aliases: ["Masons", "Mason's", "Mason's Dumpling Shop"], expectArea: "Denver", note: "Dave: the City Park location" }),
  s({ key: "dylans-dumpling-house", name: "Dylan's Dumpling House", query: "Dylan's Dumpling House Tower Rd Aurora CO", category: "restaurants", aliases: ["Dylan's Dumpling House"], note: "Dave: it's on Tower Rd" }),
  s({ key: "crane-games", name: "Crane Games", query: "Crane Games 2740 S Havana St Aurora CO", category: "things-to-do", aliases: ["Crane Games"], expectArea: "Aurora" }),
  s({ key: "the-bagel-deli", name: "The Bagel Deli", query: "The Bagel Deli Denver CO", category: "restaurants", aliases: ["The Bagel Deli", "Bagel Deli"], titleIncludes: ["Bagel"] }),
  s({ key: "mango-house", name: "Mango House", query: "Mango House Colfax Aurora CO", category: "restaurants", aliases: ["Mango House"], expectArea: "Aurora" }),

  // --- Already have a page; the matcher didn't link them -------------------
  // From the sheet's "Link to existing page?" tab, only rows it judged the same
  // place. DIA outposts and other-location rows are left out on purpose.
  l({ key: "link-casa-bonita", name: "Casa Bonita", query: "Casa Bonita Lakewood CO", category: "restaurants", aliases: ["Casa Bonita"] }),
  l({ key: "link-cherry-cricket", name: "The Cherry Cricket", query: "The Cherry Cricket Denver CO", category: "restaurants", aliases: ["The Cherry Cricket", "Cherry Cricket"] }),
  l({ key: "link-nanas-dim-sum", name: "Nanas Dim Sum & Dumplings", query: "Nanas Dim Sum Dumplings Havana Aurora CO", category: "restaurants", aliases: ["Nana's Dim Sum & Dumplings", "Nanas Dim Sum"], expectArea: "Aurora" }),
  l({ key: "link-cart-driver", name: "Cart-Driver RiNo", query: "Cart-Driver RiNo Denver CO", category: "restaurants", aliases: ["Cart-Driver", "Cart Driver"] }),
  l({ key: "link-white-pie", name: "White Pie", query: "White Pie Denver CO", category: "restaurants", aliases: ["White Pie"] }),
  l({ key: "link-redeemer-pizza", name: "Redeemer Pizza", query: "Redeemer Pizza Denver CO", category: "restaurants", aliases: ["Redeemer Pizza"] }),
  l({ key: "link-hops-and-pie", name: "Hops & Pie", query: "Hops & Pie Tennyson Denver CO", category: "restaurants", aliases: ["Hops & Pie", "Hops and Pie"] }),
  l({ key: "link-dtc-slice", name: "DTC Slice", query: "DTC Slice Denver CO", category: "restaurants", aliases: ["DTC Slice"] }),
  l({ key: "link-big-bills", name: "Big Bill's New York Pizza", query: "Big Bill's New York Pizza Centennial CO", category: "restaurants", aliases: ["Big Bill's New York Pizza", "Big Bill's"] }),
  l({ key: "link-dumpling-kitchen", name: "Dumpling Kitchen", query: "Dumpling Kitchen Denver CO", category: "restaurants", aliases: ["Dumpling Kitchen"] }),
  l({ key: "link-old-121", name: "Old 121 Brewhouse", query: "Old 121 Brewhouse Lakewood CO", category: "bars", aliases: ["Old 121 Brew House", "Old 121 Brewhouse"] }),
  l({ key: "link-ototo", name: "OTOTO", query: "OTOTO Denver CO", category: "restaurants", aliases: ["Ototo", "OTOTO"] }),
  l({ key: "link-makfam", name: "MAKfam", query: "MAKfam Denver CO", category: "restaurants", aliases: ["MAKfam"] }),
  l({ key: "link-dcpa", name: "Denver Performing Arts Complex", query: "Denver Performing Arts Complex", category: "things-to-do", aliases: ["Denver Center for the Performing Arts"] }),
  l({ key: "link-water-world", name: "Water World", query: "Water World Federal Heights CO", category: "things-to-do", aliases: ["Water World"] }),
  l({ key: "link-colorado-journey-minigolf", name: "Colorado Journey Miniature Golf", query: "Colorado Journey Miniature Golf Denver", category: "things-to-do", aliases: ["Colorado Journey Minigolf", "Colorado Journey Miniature Golf"] }),
];
