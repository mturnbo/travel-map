import {
  Component,
  ElementRef,
  AfterViewInit,
  computed,
  inject,
  signal,
  viewChild,
  ChangeDetectionStrategy,
  ViewEncapsulation,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import { Topology, GeometryCollection } from 'topojson-specification';
import { TravelService } from '../../core/services/travel.service';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { TagModule } from 'primeng/tag';

interface CountryFeature {
  id: string;
  name: string;
  properties: Record<string, unknown>;
}

const COLOR_DEFAULT  = '#4a7fa5';
const COLOR_HOVER    = '#6fa8d0';
const COLOR_VISITED  = '#22c55e';
const COLOR_VISITED_HOVER = '#16a34a';
const COLOR_OCEAN    = '#1a3a5c';
const COLOR_BORDER   = '#0f2744';

@Component({
  selector: 'app-map',
  standalone: true,
  // ViewEncapsulation.None is required so that D3-added SVG elements
  // (which have no Angular attribute selector) still receive component styles.
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    ButtonModule,
    DialogModule,
    TextareaModule,
    TagModule,
  ],
  templateUrl: './map.component.html',
  styleUrl: './map.component.scss',
})
export class MapComponent implements AfterViewInit {
  private readonly travelService = inject(TravelService);

  private svgEl = viewChild<ElementRef<SVGSVGElement>>('mapSvg');

  readonly selectedCountry = signal<CountryFeature | null>(null);
  readonly dialogVisible = signal(false);
  readonly notesDraft = signal('');
  readonly isLoading = signal(true);
  readonly projectionType = signal<'natural' | 'mercator' | 'orthographic'>('natural');

  readonly visitedCount = this.travelService.visitedCount;
  readonly isSelectedVisited = computed(() => {
    const c = this.selectedCountry();
    return c ? this.travelService.isVisited(c.id) : false;
  });

  private svg!: d3.Selection<SVGSVGElement, unknown, null, undefined>;
  private g!: d3.Selection<SVGGElement, unknown, null, undefined>;
  private projection!: d3.GeoProjection;
  private path!: d3.GeoPath;
  private worldData!: Topology;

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

  private initMap(): void {
    const host = this.svgEl()?.nativeElement;
    if (!host) return;

    const width  = host.clientWidth  || 960;
    const height = host.clientHeight || 500;

    this.svg = d3.select(host).attr('viewBox', `0 0 ${width} ${height}`);
    this.svg.selectAll('*').remove();

    this.svg
      .append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', COLOR_OCEAN);

    this.g = this.svg.append('g');
    this.buildProjection(width, height);
    this.renderCountries();
    this.applyZoom(width, height);
  }

  private buildProjection(width: number, height: number): void {
    const type = this.projectionType();
    if (type === 'mercator') {
      this.projection = d3.geoMercator()
        .scale(width / 2 / Math.PI)
        .translate([width / 2, height / 2]);
    } else if (type === 'orthographic') {
      this.projection = d3.geoOrthographic()
        .scale(Math.min(width, height) / 2 - 10)
        .translate([width / 2, height / 2]);
    } else {
      this.projection = d3.geoNaturalEarth1()
        .scale(width / 2 / Math.PI)
        .translate([width / 2, height / 2]);
    }
    this.path = d3.geoPath().projection(this.projection);
  }

  private renderCountries(): void {
    const countries = topojson.feature(
      this.worldData,
      this.worldData.objects['countries'] as GeometryCollection
    );

    this.g
      .selectAll<SVGPathElement, CountryFeature>('path.country')
      .data(countries.features as unknown as CountryFeature[])
      .join('path')
      .attr('class', 'country')
      .attr('d', (d) => this.path(d as unknown as d3.GeoPermissibleObjects) ?? '')
      .attr('fill', (d) =>
        this.travelService.isVisited(String(d.id)) ? COLOR_VISITED : COLOR_DEFAULT
      )
      .on('click', (_event, d) => this.onCountryClick(d))
      .on('mouseover', (_event, d) => {
        const visited = this.travelService.isVisited(String(d.id));
        d3.select(_event.currentTarget as SVGPathElement)
          .attr('fill', visited ? COLOR_VISITED_HOVER : COLOR_HOVER);
      })
      .on('mouseout', (_event, d) => {
        const visited = this.travelService.isVisited(String(d.id));
        d3.select(_event.currentTarget as SVGPathElement)
          .attr('fill', visited ? COLOR_VISITED : COLOR_DEFAULT);
      });

    this.g
      .append('path')
      .datum(
        topojson.mesh(
          this.worldData,
          this.worldData.objects['countries'] as GeometryCollection,
          (a, b) => a !== b
        )
      )
      .attr('fill', 'none')
      .attr('stroke', COLOR_BORDER)
      .attr('stroke-width', '0.5')
      .attr('pointer-events', 'none')
      .attr('d', this.path as unknown as (d: d3.GeoPermissibleObjects) => string);
  }

  private applyZoom(width: number, height: number): void {
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .translateExtent([[0, 0], [width, height]])
      .on('zoom', (event) => this.g.attr('transform', event.transform));

    this.svg.call(zoom);
  }

  private refreshCountryColors(): void {
    if (!this.g) return;
    this.g
      .selectAll<SVGPathElement, CountryFeature>('path.country')
      .attr('fill', (d) =>
        this.travelService.isVisited(String(d.id)) ? COLOR_VISITED : COLOR_DEFAULT
      );
  }

  onCountryClick(feature: CountryFeature): void {
    const id = String(feature.id);
    this.selectedCountry.set({ ...feature, id });
    const entry = this.travelService.getEntry(id);
    this.notesDraft.set(entry?.notes ?? '');
    this.dialogVisible.set(true);
  }

  toggleVisited(): void {
    const c = this.selectedCountry();
    if (!c) return;
    this.travelService.toggleCountry(c.id, c.name ?? `Country ${c.id}`);
    this.refreshCountryColors();
  }

  saveNotes(): void {
    const c = this.selectedCountry();
    if (!c) return;
    this.travelService.updateNotes(c.id, this.notesDraft());
    this.dialogVisible.set(false);
  }

  changeProjection(type: 'natural' | 'mercator' | 'orthographic'): void {
    this.projectionType.set(type);
    this.initMap();
  }
}
