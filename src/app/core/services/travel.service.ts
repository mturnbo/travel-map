import { Injectable, computed, signal } from '@angular/core';
import { TravelEntry } from '../../core/models/travel.model';

const STORAGE_KEY = 'travel-map-entries-v2';

@Injectable({ providedIn: 'root' })
export class TravelService {
  private readonly _entries = signal<TravelEntry[]>(this.loadFromStorage());

  readonly entries = this._entries.asReadonly();

  readonly visitedCountryIds = computed(() =>
    new Set(this._entries().map(e => e.countryId))
  );

  readonly visitedCount = computed(() => this.visitedCountryIds().size);

  /** Entries sorted most-recent first (year desc, month desc, then alphabetical). */
  readonly sortedEntries = computed(() =>
    [...this._entries()].sort((a, b) => {
      const yearDiff = (b.year ?? 0) - (a.year ?? 0);
      if (yearDiff !== 0) return yearDiff;
      return (b.month ?? 0) - (a.month ?? 0);
    })
  );

  isVisited(countryId: string): boolean {
    return this.visitedCountryIds().has(countryId);
  }

  getEntry(countryId: string): TravelEntry | undefined {
    return this._entries().find(e => e.countryId === countryId);
  }

  addEntry(entry: TravelEntry): void {
    if (this.isVisited(entry.countryId)) return;
    this._entries.update(entries => [...entries, entry]);
    this.persist();
  }

  updateEntry(countryId: string, patch: Partial<Omit<TravelEntry, 'countryId'>>): void {
    this._entries.update(entries =>
      entries.map(e => e.countryId === countryId ? { ...e, ...patch } : e)
    );
    this.persist();
  }

  removeEntry(countryId: string): void {
    this._entries.update(entries => entries.filter(e => e.countryId !== countryId));
    this.persist();
  }

  private loadFromStorage(): TravelEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private persist(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._entries()));
  }
}
