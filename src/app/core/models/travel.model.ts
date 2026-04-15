export interface TravelEntry {
  countryId: string;
  year: number | null;
  month: number | null;  // 1–12 or null
  notes: string;
}
