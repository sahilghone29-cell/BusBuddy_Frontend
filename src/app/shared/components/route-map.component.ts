import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, SimpleChanges, ViewChild, signal } from '@angular/core';
import * as L from 'leaflet';
import { Route } from '../../core/models/api.model';

@Component({
  selector: 'app-route-map',
  standalone: true,
  template: `
    <div class="map-shell">
      <div class="map-toolbar">
        <div>
          <strong>{{ route?.sourceCity }} &rarr; {{ route?.destinationCity }}</strong>
          <span class="badge badge-info" style="margin-inline-start: 0.5rem;">OpenStreetMap Corridor</span>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" (click)="toggleSimulatedTracking()">
          {{ simulatedActive() ? 'Stop Demo GPS Simulation' : 'Preview Simulated Bus Tracking (Demo)' }}
        </button>
      </div>
      @if (simulatedActive()) {
        <div class="demo-gps-banner" role="status">
          <span class="badge badge-demo">DEMO / SIMULATED MODE</span>
          <span>No hardware GPS feed connected. Showing illustrative simulated corridor progress ({{ progressPct() }}%).</span>
        </div>
      }
      <div #mapContainer class="map-canvas" [style.block-size.px]="heightPx" aria-label="Interactive route map"></div>
    </div>
  `,
  styles: [`
    .map-shell { border: 1px solid var(--bb-slate-200); border-radius: var(--bb-radius-md); overflow: hidden; background: #fff; }
    .map-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.75rem 1rem; border-block-end: 1px solid var(--bb-slate-200); background: var(--bb-slate-100); }
    .demo-gps-banner { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; padding: 0.55rem 1rem; background: #eef2ff; color: #312e81; font-size: 0.8125rem; border-block-end: 1px solid #c7d2fe; }
    .map-canvas { inline-size: 100%; z-index: 1; }
  `]
})
export class RouteMapComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('mapContainer') mapContainer!: ElementRef<HTMLDivElement>;
  @Input() route: Route | null = null;
  @Input() heightPx = 320;

  readonly simulatedActive = signal(false);
  readonly progressPct = signal(35);

  private map: L.Map | null = null;
  private layerGroup: L.LayerGroup | null = null;
  private simMarker: L.CircleMarker | null = null;
  private simTimer: ReturnType<typeof setInterval> | null = null;

  ngAfterViewInit(): void {
    this.initMap();
    this.renderRoute();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['route'] && this.map) {
      this.renderRoute();
    }
  }

  ngOnDestroy(): void {
    this.stopSimulation();
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
  }

  private initMap(): void {
    this.map = L.map(this.mapContainer.nativeElement, {
      center: [19.076, 73.5],
      zoom: 6,
      scrollWheelZoom: false
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);
    this.layerGroup = L.layerGroup().addTo(this.map);
  }

  private renderRoute(): void {
    if (!this.map || !this.layerGroup || !this.route) return;
    this.layerGroup.clearLayers();
    this.stopSimulation();

    const points: [number, number][] = [];
    if (this.route.stops && this.route.stops.length > 0) {
      for (const stop of this.route.stops) {
        points.push([stop.latitude, stop.longitude]);
        L.circleMarker([stop.latitude, stop.longitude], {
          radius: stop.stopOrder === 1 || stop.stopOrder === this.route.stops.length ? 8 : 5,
          color: '#0f294a',
          fillColor: stop.stopOrder === 1 ? '#15803d' : (stop.stopOrder === this.route.stops.length ? '#b91c1c' : '#1d6fe8'),
          fillOpacity: 0.95,
          weight: 2
        })
          .bindPopup(`<strong>${stop.stopName}</strong><br>${stop.cityName} (+${stop.arrivalOffsetMinutes} min)`)
          .addTo(this.layerGroup);
      }
    } else {
      points.push([this.route.sourceLat, this.route.sourceLng], [this.route.destLat, this.route.destLng]);
    }

    const line = L.polyline(points, { color: '#1d6fe8', weight: 4, opacity: 0.85, dashArray: '8 6' }).addTo(this.layerGroup);
    this.map.fitBounds(line.getBounds().pad(0.22));
    setTimeout(() => this.map?.invalidateSize(), 150);
  }

  toggleSimulatedTracking(): void {
    if (this.simulatedActive()) {
      this.stopSimulation();
    } else {
      this.startSimulation();
    }
  }

  private startSimulation(): void {
    if (!this.map || !this.layerGroup || !this.route) return;
    this.simulatedActive.set(true);
    let step = 0.25;
    this.updateSimMarker(step);
    this.simTimer = setInterval(() => {
      step = step >= 0.95 ? 0.1 : step + 0.08;
      this.updateSimMarker(step);
    }, 1800);
  }

  private updateSimMarker(t: number): void {
    if (!this.route || !this.layerGroup) return;
    const lat = this.route.sourceLat + (this.route.destLat - this.route.sourceLat) * t;
    const lng = this.route.sourceLng + (this.route.destLng - this.route.sourceLng) * t;
    this.progressPct.set(Math.round(t * 100));
    if (this.simMarker) {
      this.simMarker.setLatLng([lat, lng]);
    } else {
      this.simMarker = L.circleMarker([lat, lng], {
        radius: 9,
        color: '#ffffff',
        fillColor: '#f59e0b',
        fillOpacity: 1,
        weight: 3
      })
        .bindPopup('<strong>Demo Simulated Bus Position</strong><br>Illustrative tracking only')
        .addTo(this.layerGroup);
    }
  }

  private stopSimulation(): void {
    this.simulatedActive.set(false);
    if (this.simTimer) {
      clearInterval(this.simTimer);
      this.simTimer = null;
    }
    if (this.simMarker && this.layerGroup) {
      this.layerGroup.removeLayer(this.simMarker);
      this.simMarker = null;
    }
  }
}
