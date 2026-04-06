import { Injectable, computed, signal } from '@angular/core';
import { TravelEntry } from '../models/country.model';

const STORAGE_KEY = 'travel-map-entries';

@Injectable({ providedIn: 'root' })
export class TravelService {
  private readonly _entries = signal<TravelEntry[]>(this.loadFromStorage());

  readonly entries = this._entries.asReadonly();

  readonly visitedCountryIds = computed(() =>
    new Set(this._entries().map(e => e.countryId))
  );

  readonly visitedCount = computed(() => this.visitedCountryIds().size);

  readonly continentBreakdown = computed(() => {
    const map = new Map<string, number>();
    for (const entry of this._entries()) {
      const continent = COUNTRY_CONTINENT_MAP[entry.countryId] ?? 'Unknown';
      map.set(continent, (map.get(continent) ?? 0) + 1);
    }
    return map;
  });

  isVisited(countryId: string): boolean {
    return this.visitedCountryIds().has(countryId);
  }

  toggleCountry(countryId: string, countryName: string): void {
    const current = this._entries();
    if (this.isVisited(countryId)) {
      this._entries.set(current.filter(e => e.countryId !== countryId));
    } else {
      this._entries.set([
        ...current,
        { countryId, visitedAt: new Date().toISOString(), notes: '' }
      ]);
    }
    this.saveToStorage();
  }

  getEntry(countryId: string): TravelEntry | undefined {
    return this._entries().find(e => e.countryId === countryId);
  }

  updateNotes(countryId: string, notes: string): void {
    this._entries.update(entries =>
      entries.map(e => e.countryId === countryId ? { ...e, notes } : e)
    );
    this.saveToStorage();
  }

  private loadFromStorage(): TravelEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._entries()));
  }
}

// Numeric ISO → continent mapping for the 30 most-visited countries
export const COUNTRY_CONTINENT_MAP: Record<string, string> = {
  '840': 'North America', '124': 'North America', '484': 'North America',
  '076': 'South America', '032': 'South America', '152': 'South America',
  '276': 'Europe', '250': 'Europe', '724': 'Europe', '380': 'Europe',
  '528': 'Europe', '752': 'Europe', '578': 'Europe', '208': 'Europe',
  '246': 'Europe', '056': 'Europe', '040': 'Europe', '756': 'Europe',
  '620': 'Europe', '300': 'Europe', '616': 'Europe', '203': 'Europe',
  '348': 'Europe', '642': 'Europe', '100': 'Europe', '191': 'Europe',
  '703': 'Europe', '705': 'Europe', '804': 'Europe', '826': 'Europe',
  '372': 'Europe', '442': 'Europe',
  '356': 'Asia', '392': 'Asia', '156': 'Asia', '410': 'Asia',
  '764': 'Asia', '360': 'Asia', '458': 'Asia', '702': 'Asia',
  '704': 'Asia', '050': 'Asia', '586': 'Asia', '144': 'Asia',
  '792': 'Asia', '682': 'Asia', '784': 'Asia', '400': 'Asia',
  '376': 'Asia', '364': 'Asia', '368': 'Asia', '051': 'Asia',
  '036': 'Oceania', '554': 'Oceania',
  '710': 'Africa', '818': 'Africa', '404': 'Africa', '566': 'Africa',
  '012': 'Africa', '504': 'Africa', '288': 'Africa', '716': 'Africa',
};
