import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { TravelService } from '../../core/services/travel.service';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

interface ContinentStat {
  continent: string;
  count: number;
}

@Component({
  selector: 'app-stats',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SlicePipe, CardModule, ChartModule, TableModule, TagModule],
  templateUrl: './stats.component.html',
  styleUrl: './stats.component.scss',
})
export class StatsComponent {
  private readonly travelService = inject(TravelService);

  readonly visitedCount = this.travelService.visitedCount;
  readonly entries = this.travelService.entries;

  readonly continentStats = computed<ContinentStat[]>(() => {
    const breakdown = this.travelService.continentBreakdown();
    return Array.from(breakdown.entries())
      .map(([continent, count]) => ({ continent, count }))
      .sort((a, b) => b.count - a.count);
  });

  readonly chartData = computed(() => {
    const stats = this.continentStats();
    return {
      labels: stats.map(s => s.continent),
      datasets: [
        {
          data: stats.map(s => s.count),
          backgroundColor: [
            '#22c55e', '#3b82f6', '#f59e0b',
            '#ef4444', '#8b5cf6', '#06b6d4', '#f97316',
          ],
          hoverOffset: 6,
        },
      ],
    };
  });

  readonly chartOptions = {
    plugins: {
      legend: { position: 'right' as const },
    },
    responsive: true,
    maintainAspectRatio: false,
  };

  readonly recentEntries = computed(() =>
    [...this.travelService.entries()]
      .sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime())
      .slice(0, 10)
  );
}
