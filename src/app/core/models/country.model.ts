export interface Country {
  id: string;       // ISO numeric code (from TopoJSON)
  name: string;
  alpha2: string;   // ISO 3166-1 alpha-2
  continent: string;
}

export interface TravelEntry {
  countryId: string;
  visitedAt: string; // ISO date string
  notes: string;
}
