import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
  computed,
  input,
  output,
  effect,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoCompleteModule, AutoCompleteCompleteEvent, AutoCompleteSelectEvent } from 'primeng/autocomplete';
import { SelectModule } from 'primeng/select';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { TravelService } from '../../core/services/travel.service';
import { CountryInfo } from '../../core/models/country.model';
import { TravelEntry } from '../../core/models/travel.model';
import { COUNTRIES, COUNTRY_MAP, MONTH_NAMES, flagEmoji } from '../../core/data/countries.data';

interface YearOption  { label: string; value: number }
interface MonthOption { label: string; value: number }

const CURRENT_YEAR = new Date().getFullYear();

const YEAR_OPTIONS: YearOption[] = Array.from(
  { length: CURRENT_YEAR - 1949 },
  (_, i) => ({ label: String(CURRENT_YEAR - i), value: CURRENT_YEAR - i })
);

const MONTH_OPTIONS: MonthOption[] = MONTH_NAMES.map((label, i) => ({
  label,
  value: i + 1,
}));

@Component({
  selector: 'app-travel-log',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, AutoCompleteModule, SelectModule, TextareaModule, ButtonModule],
  templateUrl: './travel-log.component.html',
  styleUrl: './travel-log.component.scss',
})
export class TravelLogComponent {
  private readonly travelService = inject(TravelService);

  /** The country id currently selected (from map click or list click). */
  readonly selectedId = input<string | null>(null);
  /** Emits when the user selects a country from the list, or null to deselect. */
  readonly selectedIdChange = output<string | null>();

  // ── Form state ──────────────────────────────────────────────────────────────
  readonly editMode        = signal(false);
  readonly formCountry     = signal<CountryInfo | null>(null);
  /** String bound to the autocomplete input — always a plain string, never an object. */
  readonly formCountryInput = signal('');
  readonly formYear        = signal<number | null>(null);
  readonly formMonth       = signal<number | null>(null);
  readonly formNotes       = signal('');
  readonly suggestions     = signal<CountryInfo[]>([]);

  // ── View-model helpers ───────────────────────────────────────────────────────
  readonly yearOptions  = YEAR_OPTIONS;
  readonly monthOptions = MONTH_OPTIONS;
  readonly sortedEntries = this.travelService.sortedEntries;
  readonly visitedCount  = this.travelService.visitedCount;

  readonly editingCountry = computed(() => {
    const id = this.selectedId();
    return id ? COUNTRY_MAP.get(id) ?? null : null;
  });

  readonly canSubmit = computed(() =>
    this.editMode()
      ? true
      : this.formCountry() !== null
  );

  constructor() {
    // React to external selection changes (e.g., map click)
    effect(() => {
      const id = this.selectedId();
      untracked(() => this.applySelection(id));
    });
  }

  private applySelection(id: string | null): void {
    if (!id) {
      this.resetForm();
      return;
    }
    const entry = this.travelService.getEntry(id);
    if (entry) {
      this.editMode.set(true);
      this.formYear.set(entry.year);
      this.formMonth.set(entry.month);
      this.formNotes.set(entry.notes);
    } else {
      // Unvisited country clicked on map → switch to add with pre-fill
      this.editMode.set(false);
      const country = COUNTRY_MAP.get(id) ?? null;
      this.formCountry.set(country);
      this.formCountryInput.set(country?.name ?? '');
      this.formYear.set(null);
      this.formMonth.set(null);
      this.formNotes.set('');
    }
  }

  // ── Autocomplete ─────────────────────────────────────────────────────────────
  onComplete(event: AutoCompleteCompleteEvent): void {
    const q = event.query.toLowerCase();
    this.suggestions.set(
      COUNTRIES.filter(c =>
        c.name.toLowerCase().includes(q) && !this.travelService.isVisited(c.id)
      )
    );
  }

  /**
   * PrimeNG 21 emits the full object through (ngModelChange) after selection.
   * We intercept it here: if it's an object, extract the name for display and
   * store nothing (the real object is captured via (onSelect)); if it's a string
   * the user is still typing — clear the stored country.
   */
  onCountryInputChange(value: CountryInfo | string | null): void {
    if (value && typeof value === 'object') {
      this.formCountryInput.set(value.name);
    } else {
      this.formCountryInput.set(value ?? '');
      this.formCountry.set(null);
    }
  }

  onCountrySelect(event: AutoCompleteSelectEvent): void {
    const country = event.value as CountryInfo;
    this.formCountry.set(country);
    this.formCountryInput.set(country.name);
  }

  // ── List click ───────────────────────────────────────────────────────────────
  selectEntry(countryId: string): void {
    this.selectedIdChange.emit(countryId);
  }

  // ── Form actions ─────────────────────────────────────────────────────────────
  submit(): void {
    if (this.editMode()) {
      const id = this.selectedId();
      if (!id) return;
      this.travelService.updateEntry(id, {
        year:  this.formYear(),
        month: this.formMonth(),
        notes: this.formNotes(),
      });
      this.selectedIdChange.emit(null);
    } else {
      const country = this.formCountry();
      if (!country) return;
      const entry: TravelEntry = {
        countryId: country.id,
        year:  this.formYear(),
        month: this.formMonth(),
        notes: this.formNotes(),
      };
      this.travelService.addEntry(entry);
      this.selectedIdChange.emit(country.id);
    }
  }

  remove(): void {
    const id = this.selectedId();
    if (!id) return;
    this.travelService.removeEntry(id);
    this.cancel();
  }

  cancel(): void {
    this.selectedIdChange.emit(null);
    this.resetForm();
  }

  private resetForm(): void {
    this.editMode.set(false);
    this.formCountry.set(null);
    this.formCountryInput.set('');
    this.formYear.set(null);
    this.formMonth.set(null);
    this.formNotes.set('');
  }

  // ── Display helpers ───────────────────────────────────────────────────────────
  flag(alpha2: string): string {
    return flagEmoji(alpha2);
  }

  countryName(id: string): string {
    return COUNTRY_MAP.get(id)?.name ?? id;
  }

  countryAlpha2(id: string): string {
    return COUNTRY_MAP.get(id)?.alpha2 ?? '';
  }

  monthLabel(month: number | null): string {
    return month ? MONTH_NAMES[month - 1] : '';
  }
}
