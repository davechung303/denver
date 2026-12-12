import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { searchFilmedPlaces, applyFilmedPlaces } from "@/lib/filmedPlaceQueue";

export const maxDuration = 300;

// Gets places Dave has filmed onto the site and the map (src/lib/filmedPlaceQueue.ts).
//
//   ?step=search  look up new entries and store proposals in filmed_place_queue.
//                 Writes nothing else; this is the dry run. One Google call per
//                 new entry, once.
//   ?step=apply   add the queue rows a person set to 'approved', link their
//                 videos, and refresh the pages that changed.
//
// Weekly from vercel.json. With nothing new or approved, each finishes in a second.
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const step = new URL(request.url).searchParams.get("step") ?? "search";

  if (step === "apply") {
    const result = await applyFilmedPlaces();
    for (const path of result.paths) revalidatePath(path);
    console.log("[add-filmed-places] apply", JSON.stringify({ ...result, log: undefined, paths: result.paths.length }));
    for (const line of result.log) console.log(`[add-filmed-places] ${line}`);
    return NextResponse.json(result);
  }

  if (step === "search") {
    const result = await searchFilmedPlaces(60, 240_000);
    console.log("[add-filmed-places] search", JSON.stringify({ ...result, log: undefined }));
    for (const line of result.log) console.log(`[add-filmed-places] ${line}`);
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: "step must be search or apply" }, { status: 400 });
}
