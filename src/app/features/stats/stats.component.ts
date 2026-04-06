import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { TravelService } from '../../core/services/travel.service';
import { COUNTRY_MAP, MONTH_NAMES, flagEmoji } from '../../core/data/countries.data';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

interface ContinentStat {
  continent: string;
  count: number;
}

// Rough continent lookup by ISO numeric id
const CONTINENT: Record<string, string> = {
  '840': 'North America', '124': 'North America', '484': 'North America',
  '076': 'South America', '032': 'South America', '152': 'South America',
  '170': 'South America', '604': 'South America', '862': 'South America',
  '218': 'South America', '068': 'South America', '600': 'South America',
  '858': 'South America', '328': 'South America', '740': 'South America',
  '276': 'Europe', '250': 'Europe', '724': 'Europe', '380': 'Europe',
  '528': 'Europe', '752': 'Europe', '578': 'Europe', '208': 'Europe',
  '246': 'Europe', '056': 'Europe', '040': 'Europe', '756': 'Europe',
  '620': 'Europe', '300': 'Europe', '616': 'Europe', '203': 'Europe',
  '348': 'Europe', '642': 'Europe', '100': 'Europe', '191': 'Europe',
  '703': 'Europe', '705': 'Europe', '804': 'Europe', '826': 'Europe',
  '372': 'Europe', '442': 'Europe', '352': 'Europe', '470': 'Europe',
  '112': 'Europe', '440': 'Europe', '428': 'Europe', '233': 'Europe',
  '498': 'Europe', '688': 'Europe', '070': 'Europe', '499': 'Europe',
  '807': 'Europe', '008': 'Europe', '051': 'Europe', '268': 'Europe',
  '031': 'Europe',
  '356': 'Asia', '392': 'Asia', '156': 'Asia', '410': 'Asia',
  '764': 'Asia', '360': 'Asia', '458': 'Asia', '702': 'Asia',
  '704': 'Asia', '050': 'Asia', '586': 'Asia', '144': 'Asia',
  '792': 'Asia', '682': 'Asia', '784': 'Asia', '400': 'Asia',
  '376': 'Asia', '364': 'Asia', '368': 'Asia', '398': 'Asia',
  '408': 'Asia', '104': 'Asia', '116': 'Asia', '418': 'Asia',
  '524': 'Asia', '064': 'Asia', '760': 'Asia', '887': 'Asia',
  '096': 'Asia', '417': 'Asia', '860': 'Asia', '762': 'Asia',
  '795': 'Asia', '496': 'Asia', '626': 'Asia', '414': 'Asia',
  '634': 'Asia', '048': 'Asia', '512': 'Asia', '158': 'Asia',
  '036': 'Oceania', '554': 'Oceania', '598': 'Oceania',
  '242': 'Oceania', '090': 'Oceania', '548': 'Oceania',
  '710': 'Africa', '818': 'Africa', '404': 'Africa', '566': 'Africa',
  '012': 'Africa', '504': 'Africa', '288': 'Africa', '716': 'Africa',
  '231': 'Africa', '834': 'Africa', '800': 'Africa', '646': 'Africa',
  '120': 'Africa', '384': 'Africa', '686': 'Africa', '466': 'Africa',
  '562': 'Africa', '148': 'Africa', '729': 'Africa', '728': 'Africa',
  '024': 'Africa', '508': 'Africa', '894': 'Africa', '072': 'Africa',
  '516': 'Africa', '450': 'Africa', '140': 'Africa', '108': 'Africa',
  '426': 'Africa', '748': 'Africa', '262': 'Africa', '232': 'Africa',
  '478': 'Africa', '854': 'Africa', '204': 'Africa', '768': 'Africa',
  '694': 'Africa', '430': 'Africa', '324': 'Africa', '624': 'Africa',
  '174': 'Africa', '226': 'Africa', '706': 'Africa',
  '180': 'Africa', '178': 'Africa', '266': 'Africa',
  '192': 'North America', '332': 'North America', '214': 'North America',
  '388': 'North America', '780': 'North America', '052': 'North America',
  '044': 'North America', '188': 'North America', '320': 'North America',
  '222': 'North America', '340': 'North America', '558': 'North America',
  '591': 'North America', '084': 'North America',
};

@Component({
  selector: 'app-stats',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CardModule, ChartModule, TableModule, TagModule],
  templateUrl: './stats.component.html',
  styleUrl: './stats.component.scss',
})
export class StatsComponent {
  private readonly travelService = inject(TravelService);

  readonly visitedCount  = this.travelService.visitedCount;
  readonly sortedEntries = this.travelService.sortedEntries;

  readonly continentStats = computed<ContinentStat[]>(() => {
    const map = new Map<string, number>();
    for (const entry of this.travelService.entries()) {
      const continent = CONTINENT[entry.countryId] ?? 'Other';
      map.set(continent, (map.get(continent) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([continent, count]) => ({ continent, count }))
      .sort((a, b) => b.count - a.count);
  });

  readonly chartData = computed(() => {
    const stats = this.continentStats();
    return {
      labels: stats.map(s => s.continent),
      datasets: [{
        data: stats.map(s => s.count),
        backgroundColor: [
          '#22c55e', '#3b82f6', '#f59e0b',
          '#ef4444', '#8b5cf6', '#06b6d4', '#f97316',
        ],
        hoverOffset: 6,
      }],
    };
  });

  readonly chartOptions = {
    plugins: { legend: { position: 'right' as const } },
    responsive: true,
    maintainAspectRatio: false,
  };

  countryName(id: string): string { return COUNTRY_MAP.get(id)?.name ?? id; }
  flag(id: string): string {
    const a2 = COUNTRY_MAP.get(id)?.alpha2;
    return a2 ? flagEmoji(a2) : '🏳';
  }
  dateLabel(year: number | null, month: number | null): string {
    if (!year) return '—';
    return month ? `${MONTH_NAMES[month - 1]} ${year}` : String(year);
  }
}
