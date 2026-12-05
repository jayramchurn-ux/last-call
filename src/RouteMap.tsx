import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { VIBES } from './data/vibes';
import { geocode } from './geo';
import type { Store } from './store';
import type { Crawl, Place } from './types';
import { directionsUrl } from './util';
import { cloud, type Dot } from './cloud';
import { myPlayer } from './session';

const esc = (t: string) => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function pin(label: string, bg: string, ink: string, cur: boolean) {
  const size = cur ? 38 : 30;
  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div class="pin${cur ? ' cur' : ''}" style="width:${size}px;height:${size}px;background:${bg};color:${ink}">${esc(label)}</div>`,
  });
}

/** Map of the whole route. Looks up any stop it does not have a location for, once. */
export function RouteMap({ store, crawl, current, height = 300, live }: { store: Store; crawl: Crawl; current?: number; height?: number; live?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const meDot = useRef<L.CircleMarker | null>(null);
  const [looking, setLooking] = useState(0);
  const [missing, setMissing] = useState<string[]>([]);
  const [dots, setDots] = useState<Dot[]>([]);
  const [sharing, setSharing] = useState(false);
  const dotLayer = useRef<L.LayerGroup | null>(null);
  const share = useRef<{ share(d: Dot | null): void; stop(): void } | null>(null);
  const watchId = useRef<number | null>(null);
  const me = myPlayer(store);
  const code = live ? store.room?.code : undefined;

  // Everyone's dots, over Realtime presence. Nothing is stored.
  useEffect(() => {
    if (!code) return;
    share.current = cloud().dots(code, setDots);
    return () => { share.current?.stop(); share.current = null; if (watchId.current != null) navigator.geolocation?.clearWatch(watchId.current); };
  }, [code]);

  const toggleShare = () => {
    if (!me || !share.current || !navigator.geolocation) return;
    if (sharing) {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null; share.current.share(null); setSharing(false); return;
    }
    watchId.current = navigator.geolocation.watchPosition(pos => {
      share.current?.share({ pid: me.id, name: me.name, color: me.color, lat: pos.coords.latitude, lng: pos.coords.longitude, at: Date.now() });
    }, () => setSharing(false), { enableHighAccuracy: true, maximumAge: 15000 });
    setSharing(true);
  };

  useEffect(() => {
    if (!box.current || map.current) return;
    map.current = L.map(box.current, { zoomControl: false, attributionControl: true });
    // Free OpenStreetMap tiles, no key. Darkened in CSS (.map .leaflet-tile-pane) to match the app.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map.current);
    L.control.zoom({ position: 'bottomright' }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    dotLayer.current = L.layerGroup().addTo(map.current);
    map.current.setView([55.9521, -3.1893], 14);
    return () => { map.current?.remove(); map.current = null; };
  }, []);

  // Look up any places we do not know yet.
  useEffect(() => {
    let live = true;
    const todo: [string, Place][] = [];
    if (crawl.start.name && crawl.start.lat == null) todo.push(['start', crawl.start]);
    if (crawl.finish?.name && crawl.finish.lat == null) todo.push(['finish', crawl.finish]);
    crawl.stops.forEach(st => { if (st.lat == null && st.name) todo.push([st.id, st]); });
    if (!todo.length) return;
    setLooking(todo.length);
    (async () => {
      const lost: string[] = [];
      for (const [id, p] of todo) {
        const hit = await geocode(p, crawl.city);
        if (!live) return;
        if (hit) store.setCoords(crawl.id, id, hit[0], hit[1]); else lost.push(p.name);
        setLooking(n => n - 1);
      }
      setMissing(lost);
    })();
    return () => { live = false; };
    // Only when the set of places changes.
  }, [crawl.id, crawl.stops.map(s => s.id + s.name + s.addr).join('|'), crawl.start.name]);

  // Draw pins and the line.
  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    const add = (p: Place, label: string, bg: string, ink: string, cur: boolean, from?: Place) => {
      if (p.lat == null || p.lng == null) return;
      pts.push([p.lat, p.lng]);
      L.marker([p.lat, p.lng], { icon: pin(label, bg, ink, cur), zIndexOffset: cur ? 1000 : 0 })
        .bindPopup(`<b>${esc(p.name)}</b><br><a href="${directionsUrl(p, from)}" target="_blank" rel="noreferrer">Walking directions</a>`)
        .addTo(g);
    };
    add(crawl.start, 'S', '#F4E9D4', '#17100C', false);
    crawl.stops.forEach((st, i) => {
      // Keep the bonus round a secret until you get there.
      if (st.bonus && (current == null || current < i)) return;
      const v = VIBES[st.vibe];
      const prev = i === 0 ? crawl.start : crawl.stops[i - 1];
      add(st, st.bonus ? '?' : String(i + 1), v.accent, v.ink, i === current, prev);
    });
    const fin = crawl.finish?.name ? crawl.finish : crawl.start;
    if (fin.lat != null && fin.lng != null) pts.push([fin.lat, fin.lng]);
    if (crawl.finish?.name) add(crawl.finish, 'F', '#F4E9D4', '#17100C', false);
    if (pts.length > 1) {
      L.polyline(pts, { color: '#000', weight: 7, opacity: 0.35 }).addTo(g);
      L.polyline(pts, { color: '#F4E9D4', weight: 3, opacity: 0.85, dashArray: '2 8', lineCap: 'round' }).addTo(g);
      // Bright line for the leg you are walking now.
      if (current != null) {
        const a = current === 0 ? crawl.start : crawl.stops[current - 1];
        const b = crawl.stops[current];
        if (a?.lat != null && b?.lat != null) L.polyline([[a.lat, a.lng!], [b.lat, b.lng!]], { color: VIBES[b.vibe].accent, weight: 6 }).addTo(g);
      }
      m.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 16 });
    } else if (pts.length === 1) m.setView(pts[0], 15);
  }, [crawl, current]);

  useEffect(() => {
    const g = dotLayer.current; if (!g) return;
    g.clearLayers();
    for (const d of dots) {
      L.marker([d.lat, d.lng], {
        zIndexOffset: 2000,
        icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: `<div class="dotpin" style="background:${esc(d.color)}"></div><div class="dotlabel">${esc(d.name)}</div>` }),
      }).addTo(g);
    }
  }, [dots]);

  const locate = () => {
    const m = map.current;
    if (!m || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => {
      const ll: L.LatLngExpression = [pos.coords.latitude, pos.coords.longitude];
      if (!meDot.current) meDot.current = L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#4DA3FF', fillOpacity: 1 }).addTo(m);
      else meDot.current.setLatLng(ll);
      m.setView(ll, 16);
    }, () => { /* refused or unavailable */ }, { enableHighAccuracy: true, timeout: 8000 });
  };

  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div ref={box} className="map" style={{ height }} />
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="small">
          {dots.length > 0 && !looking ? `${dots.length} on the map. ` : ''}{looking > 0 ? `Finding ${looking} place${looking === 1 ? '' : 's'} on the map…` : missing.length ? `Could not find ${missing.join(', ')}. Check the address.` : 'Tap a pin for directions.'}
        </span>
        <div className="row" style={{ flex: '0 0 auto', gap: 6 }}>
          {code && me && <button className="btn sm alt" type="button" onClick={toggleShare}>{sharing ? 'Stop sharing' : 'Share my dot'}</button>}
          <button className="btn sm ghost" type="button" onClick={locate}>Where am I?</button>
        </div>
      </div>
    </div>
  );
}
