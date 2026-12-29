export type Venue = {
  id: string;
  name: string;
  location: string;
  capacity: number | null;
  image_url: string | null;
  active: boolean;
};
export type VenueBlock = { id: string; venue_id: string | null; date: string; reason: string };
