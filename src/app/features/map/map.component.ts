import {
  Component,
  ElementRef,
  AfterViewInit,
  inject,
  signal,
  input,
  output,
  effect,
  untracked,
  viewChild,
  ChangeDetectionStrategy,
  ViewEncapsulation,
} from '@angular/core';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { Topology, GeometryCollection } from 'topojson-specification';
import { TravelService } from '../../core/services/travel.service';

interface GeoFeature {
  id: string | number;
  type: string;
  properties: Record<string, unknown>;
  geometry: unknown;
}

const C_DEFAULT        = '#4a7fa5';
const C_HOVER          = '#6fa8d0';
const C_VISITED        = '#22c55e';
const C_VISITED_HOVER  = '#16a34a';
const C_SELECTED       = '#f59e0b';
const C_OCEAN          = '#1a3a5c';
const C_BORDER         = '#0f2744';

@Component({
  selector: 'app-map',
  standalone: true,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="map-wrap">
      @if (isLoading()) {
        <div class="map-loading">
          <i class="pi pi-spin pi-spinner"></i>
          <span>Loading map…</span>
        </div>
      }
      <svg #mapSvg class="world-svg"></svg>
    </div>
  `,
  styleUrl: './map.component.scss',
})
export class MapComponent implements AfterViewInit {
  private readonly travelService = inject(TravelService);

  /** Highlighted country id (selected for editing). */
  readonly highlightedId = input<string | null>(null);
  /** Emits the numeric id of the country the user clicked. */
  readonly countryClick = output<string>();

  readonly projectionType = signal<'natural' | 'mercator' | 'orthographic'>('natural');

  private svgEl = viewChild<ElementRef<SVGSVGElement>>('mapSvg');
  readonly isLoading = signal(true);

  private svg!: d3.Selection<SVGSVGElement, unknown, null, undefined>;
  private g!: d3.Selection<SVGGElement, unknown, null, undefined>;
  private projection!: d3.GeoProjection;
  private path!: d3.GeoPath;
  private worldData!: Topology;

  constructor() {
    // Re-apply fills when the highlighted country changes.
    effect(() => {
      const id = this.highlightedId();
      untracked(() => this.refreshFills(id));
    });
  }

  ngAfterViewInit(): void {
    this.loadAndRender();
  }

  private async loadAndRender(): Promise<void> {
    const data = await d3.json<Topology>('/countries-110m.json');
    if (!data) return;
    this.worldData = data;
    this.isLoading.set(false);
    this.initMap();
  }

  changeProjection(type: 'natural' | 'mercator' | 'orthographic'): void {
    this.projectionType.set(type);
    if (this.worldData) this.initMap();
  }

  refreshFills(selectedId: string | null = this.highlightedId()): void {
    if (!this.g) return;
    this.g.selectAll<SVGPathElement, GeoFeature>('path.country')
      .attr('fill', (d) => {
        const id = String(d.id);
        if (id === selectedId)            return C_SELECTED;
        if (this.travelService.isVisited(id)) return C_VISITED;
        return C_DEFAULT;
      });
  }

  private initMap(): void {
    const host = this.svgEl()?.nativeElement;
    if (!host) return;

    const width  = host.clientWidth  || 960;
    const height = host.clientHeight || 500;

    this.svg = d3.select(host).attr('viewBox', `0 0 ${width} ${height}`);
    this.svg.selectAll('*').remove();

    this.svg.append('rect')
      .attr('width', width).attr('height', height)
      .attr('fill', C_OCEAN);

    this.g = this.svg.append('g');
    this.buildProjection(width, height);
    this.renderCountries();
    this.applyZoom(width, height);
  }

  private buildProjection(width: number, height: number): void {
    const type = this.projectionType();
    if (type === 'mercator') {
      this.projection = d3.geoMercator()
        .scale(width / 2 / Math.PI).translate([width / 2, height / 2]);
    } else if (type === 'orthographic') {
      this.projection = d3.geoOrthographic()
        .scale(Math.min(width, height) / 2 - 10).translate([width / 2, height / 2]);
    } else {
      this.projection = d3.geoNaturalEarth1()
        .scale(width / 2 / Math.PI).translate([width / 2, height / 2]);
    }
    this.path = d3.geoPath().projection(this.projection);
  }

  private renderCountries(): void {
    const countries = topojson.feature(
      this.worldData,
      this.worldData.objects['countries'] as GeometryCollection
    );
    const selectedId = this.highlightedId();

    this.g.selectAll<SVGPathElement, GeoFeature>('path.country')
      .data(countries.features as unknown as GeoFeature[])
      .join('path')
      .attr('class', 'country')
      .attr('d', (d) => this.path(d as unknown as d3.GeoPermissibleObjects) ?? '')
      .attr('fill', (d) => {
        const id = String(d.id);
        if (id === selectedId)                return C_SELECTED;
        if (this.travelService.isVisited(id)) return C_VISITED;
        return C_DEFAULT;
      })
      .on('click', (_e, d) => this.countryClick.emit(String(d.id)))
      .on('mouseover', (event, d) => {
        const id = String(d.id);
        if (id === selectedId) return;
        const visited = this.travelService.isVisited(id);
        d3.select(event.currentTarget as SVGPathElement)
          .attr('fill', visited ? C_VISITED_HOVER : C_HOVER);
      })
      .on('mouseout', (event, d) => {
        const id = String(d.id);
        if (id === selectedId) return;
        const visited = this.travelService.isVisited(id);
        d3.select(event.currentTarget as SVGPathElement)
          .attr('fill', visited ? C_VISITED : C_DEFAULT);
      });

    this.g.append('path')
      .datum(topojson.mesh(
        this.worldData,
        this.worldData.objects['countries'] as GeometryCollection,
        (a, b) => a !== b
      ))
      .attr('fill', 'none')
      .attr('stroke', C_BORDER)
      .attr('stroke-width', '0.5')
      .attr('pointer-events', 'none')
      .attr('d', this.path as unknown as (d: d3.GeoPermissibleObjects) => string);
  }

  private applyZoom(width: number, height: number): void {
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .translateExtent([[0, 0], [width, height]])
      .on('zoom', (e) => this.g.attr('transform', e.transform));
    this.svg.call(zoom);
  }
}
