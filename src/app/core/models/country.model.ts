export interface CountryInfo {
  id: string;      // ISO 3166-1 numeric (matches TopoJSON)
  name: string;
  alpha2: string;  // ISO 3166-1 alpha-2, used for flag emoji
}
