import { db } from "@/lib/supabase";
import { unwrap } from "@/features/live/useQuery";
import type { Venue, VenueBlock } from "../domain";

export const fetchVenues = () =>
  unwrap<Venue[]>(db.from("venues").select("id,name,location,capacity,image_url,active").order("name"));
export const fetchBlocks = () =>
  unwrap<VenueBlock[]>(db.from("venue_blocks").select("id,venue_id,date,reason").order("date"));

export async function saveVenue(id: string | null, values: Omit<Venue, "id">) {
  const r = id ? await db.from("venues").update(values).eq("id", id) : await db.from("venues").insert(values);
  if (!r.error) return "";
  return r.error.code === "23505" ? "A place with that name already exists." : "Could not save the place.";
}
export async function removeVenue(id: string) {
  return !(await db.from("venues").delete().eq("id", id)).error;
}
export async function addBlock(venue_id: string | null, date: string, reason: string) {
  return !(await db.from("venue_blocks").insert({ venue_id, date, reason })).error;
}
export async function removeBlock(id: string) {
  return !(await db.from("venue_blocks").delete().eq("id", id)).error;
}

const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

/** Puts a picture in the "places" storage folder of the signed-in person and returns its link. */
export async function uploadPlaceImage(file: File): Promise<{ url: string } | { error: string }> {
  const ext = TYPES[file.type];
  if (!ext) return { error: "Use a PNG, JPG or WEBP picture." };
  if (file.size > 2 * 1024 * 1024) return { error: "The picture must be 2 MB or smaller." };
  const uid = (await db.auth.getSession()).data.session?.user.id;
  if (!uid) return { error: "Please log in again." };
  const path = `${uid}/${crypto.randomUUID()}.${ext}`;
  const { error } = await db.storage.from("places").upload(path, file, { contentType: file.type });
  if (error) return { error: "Could not upload the picture." };
  return { url: db.storage.from("places").getPublicUrl(path).data.publicUrl };
}
