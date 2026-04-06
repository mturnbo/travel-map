import { Component, signal, ChangeDetectionStrategy, viewChild } from '@angular/core';
import { MapComponent } from './map.component';
import { TravelLogComponent } from '../travel-log/travel-log.component';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-map-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MapComponent, TravelLogComponent, ButtonModule],
  templateUrl: './map-page.component.html',
  styleUrl: './map-page.component.scss',
})
export class MapPageComponent {
  private mapRef = viewChild(MapComponent);

  readonly selectedId = signal<string | null>(null);

  onCountryClick(id: string): void {
    this.selectedId.set(this.selectedId() === id ? null : id);
  }

  onSelectedIdChange(id: string | null): void {
    this.selectedId.set(id);
    // Refresh map fills after add/remove so visited colours update immediately.
    this.mapRef()?.refreshFills(id);
  }

  changeProjection(type: 'natural' | 'mercator' | 'orthographic'): void {
    this.mapRef()?.changeProjection(type);
  }

  projType = signal<'natural' | 'mercator' | 'orthographic'>('natural');

  setProjection(type: 'natural' | 'mercator' | 'orthographic'): void {
    this.projType.set(type);
    this.changeProjection(type);
  }
}
