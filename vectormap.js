import { restaurantLatLng } from './streetmap.js?v=v27';

// Vector base map: MapLibre GL with OpenFreeMap tiles. app.js falls back to the
// offline Leaflet snapshot in streetmap.js when WebGL or the tile service is unavailable.
const ofm = 'https://tiles.openfreemap.org';
const name = ['coalesce', ['get', 'name:zh'], ['get', 'name']];
const width = (low, high) => ['interpolate', ['exponential', 1.5], ['zoom'], 12, low, 18, high];
const roads = (classes) => ['all', ['match', ['get', 'class'], classes, true, false], ['!=', ['get', 'brunnel'], 'tunnel']];

// Palette follows the app: warm beige ground, white streets, amber arterials and accents.
const style = {
  version: 8,
  glyphs: `${ofm}/fonts/{fontstack}/{range}.pbf`,
  sprite: `${ofm}/sprites/ofm_f384/ofm`,
  sources: { omt: { type: 'vector', url: `${ofm}/planet`, attribution: '© <a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' } },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '#f1ede4' } },
    { id: 'residential', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['residential', 'suburb', 'neighbourhood'], true, false], paint: { 'fill-color': '#ebe6db' } },
    { id: 'campus', type: 'fill', source: 'omt', 'source-layer': 'landuse', filter: ['match', ['get', 'class'], ['school', 'university', 'college', 'stadium', 'pitch'], true, false], paint: { 'fill-color': '#e6e0d2' } },
    { id: 'green', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wood', 'farmland'], true, false], paint: { 'fill-color': '#dbe3cc', 'fill-opacity': .9 } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': '#d6e0c5' } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': '#c9dbe0' } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': '#c9dbe0', 'line-width': width(1, 5) } },
    { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15, filter: roads(['path', 'track']), paint: { 'line-color': '#d8d2c4', 'line-width': 1, 'line-dasharray': [2, 2] } },
    { id: 'minor-case', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['minor', 'service']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ddd6c7', 'line-width': width(1.6, 14) } },
    { id: 'minor', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['minor', 'service']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': width(.8, 11) } },
    { id: 'mid-case', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['secondary', 'tertiary']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ddd6c7', 'line-width': width(2.6, 22) } },
    { id: 'mid', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['secondary', 'tertiary']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': width(1.6, 18) } },
    { id: 'major-glow', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['primary', 'trunk', 'motorway']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#f0cf6d', 'line-opacity': .3, 'line-blur': 6, 'line-width': width(8, 46) } },
    { id: 'major-case', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['primary', 'trunk', 'motorway']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ddd6c7', 'line-width': width(3.6, 28) } },
    { id: 'major', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: roads(['primary', 'trunk', 'motorway']), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'class'], 'motorway', '#f2d27a', '#f8e4a6'], 'line-width': width(2.4, 24) } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 13, filter: ['all', ['match', ['get', 'class'], ['rail', 'transit'], true, false], ['!=', ['get', 'brunnel'], 'tunnel']], paint: { 'line-color': '#a9b9bc', 'line-width': width(1, 3), 'line-dasharray': [3, 2] } },
    { id: 'building-flat', type: 'fill', source: 'omt', 'source-layer': 'building', maxzoom: 14.5, paint: { 'fill-color': '#e2dbcd' } },
    { id: 'building', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14, paint: {
      'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6], 0, '#e4ddcf', 40, '#ddd5c5', 120, '#d3c9b6'],
      'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
      'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
      'fill-extrusion-opacity': ['interpolate', ['linear'], ['zoom'], 14, 0, 14.6, .92],
      'fill-extrusion-vertical-gradient': true,
    } },
    { id: 'water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', layout: { 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': 11 }, paint: { 'text-color': '#5f8a96', 'text-halo-color': '#f1ede4', 'text-halo-width': 1.2 } },
    { id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13.5, layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 10.5, 18, 13], 'text-letter-spacing': .08, 'text-max-angle': 30 }, paint: { 'text-color': '#7a766c', 'text-halo-color': '#f1ede4', 'text-halo-width': 1.6 } },
    { id: 'metro', type: 'symbol', source: 'omt', 'source-layer': 'poi', filter: ['all', ['==', ['get', 'class'], 'railway'], ['match', ['get', 'subclass'], ['subway', 'station'], true, false]], layout: { 'icon-image': 'railway_metro', 'icon-size': .8, 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-size': 11.5, 'text-offset': [0, 1.2], 'text-anchor': 'top' }, paint: { 'text-color': '#2f6267', 'text-halo-color': '#f1ede4', 'text-halo-width': 1.6, 'icon-opacity': .9 } },
    { id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['match', ['get', 'class'], ['suburb', 'quarter', 'neighbourhood'], true, false], layout: { 'text-field': name, 'text-font': ['Noto Sans Bold'], 'text-size': 13, 'text-letter-spacing': .25 }, paint: { 'text-color': '#9a968b', 'text-halo-color': '#f1ede4', 'text-halo-width': 1.5 } },
  ],
};


function circle([lng, lat], radius, steps = 72) {
  const ring = [];
  const kx = 111320 * Math.cos(lat * Math.PI / 180);
  for (let i = 0; i <= steps; i++) {
    const angle = i / steps * 2 * Math.PI;
    ring.push([lng + Math.cos(angle) * radius / kx, lat + Math.sin(angle) * radius / 110574]);
  }
  return ring;
}

// Each fog layer is a large rectangle with a circular hole per lit store; three radii soften the edge.
function fogData(points) {
  const outer = [[121.40, 31.20], [121.62, 31.20], [121.62, 31.40], [121.40, 31.40], [121.40, 31.20]];
  return {
    type: 'FeatureCollection',
    features: [260, 190, 130].map((radius, index) => ({
      type: 'Feature', properties: { step: index },
      geometry: { type: 'Polygon', coordinates: [outer, ...points.map((point) => circle(point, radius).reverse())] },
    })),
  };
}

export function vectorMapAvailable() {
  if (!window.maplibregl) return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

const toLngLat = ([lat, lng]) => [lng, lat];

export function createVectorMap(element, origin, radius, { onSelect, onGroup, onZoom, onFail }) {
  const [lat, lng] = restaurantLatLng(origin.location);
  const center = [lng, lat];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Fit the 1.5 km circle (plus a margin) into the shorter side of the board.
  const homeZoom = () => {
    const size = Math.max(240, Math.min(element.clientWidth, element.clientHeight));
    const metresPerPixel = radius * 2.2 / size;
    return Math.log2(40075016 * Math.cos(lat * Math.PI / 180) / (512 * metresPerPixel));
  };
  const home = () => ({ center, zoom: homeZoom(), pitch: 42, bearing: -16 });
  const map = new maplibregl.Map({
    container: element, style, ...home(), maxPitch: 65, minZoom: 12.5, maxZoom: 19,
    maxBounds: [[121.44, 31.25], [121.58, 31.36]], scrollZoom: false,
    attributionControl: { compact: true }, fadeDuration: reducedMotion ? 0 : 300,
  });
  map.addControl(new maplibregl.ScaleControl({ unit: 'metric', maxWidth: 90 }), 'bottom-left');

  let loaded = false;
  let failed = false;
  let shops = { type: 'FeatureCollection', features: [] };
  let fogPoints = [];
  let popup;
  const fail = () => {
    if (loaded || failed) return;
    failed = true;
    clearTimeout(timer);
    map.remove();
    onFail();
  };
  // Give the online style 10 seconds; after that the offline snapshot takes over.
  const timer = setTimeout(fail, 10000);
  map.on('error', (event) => {
    const message = event.error?.message || '';
    console.warn('vector map', message);
    if (event.sourceId === 'omt' || /style|sprite|glyph|fetch|network/i.test(message)) fail();
  });
  const zoomChanged = () => onZoom(map.getZoom() <= map.getMinZoom() + .01, map.getZoom() >= map.getMaxZoom() - .01);
  map.on('zoomend', zoomChanged);

  map.on('load', () => {
    loaded = true;
    clearTimeout(timer);
    map.setLight({ anchor: 'viewport', color: '#fff4dc', intensity: .35, position: [1.4, 210, 40] });

    map.addSource('fog', { type: 'geojson', data: fogData([center, ...fogPoints]) });
    [.42, .32, .24].forEach((opacity, step) => map.addLayer({
      id: `fog-${step}`, type: 'fill', source: 'fog', filter: ['==', ['get', 'step'], step],
      paint: { 'fill-color': '#f7f3ea', 'fill-opacity': opacity, 'fill-antialias': false },
    }, 'water-name'));

    map.addSource('rings', { type: 'geojson', data: { type: 'FeatureCollection', features: [[500, '#e3b341', '500 m'], [1500, '#1c1c1a', '1.5 km']].map(([r, color, label]) => ({
      type: 'Feature', properties: { color, label }, geometry: { type: 'LineString', coordinates: circle(center, r, 144) },
    })) } });
    map.addLayer({ id: 'rings', type: 'line', source: 'rings', paint: { 'line-color': ['get', 'color'], 'line-width': 1.6, 'line-opacity': .7, 'line-dasharray': [3, 3] } });
    map.addLayer({ id: 'ring-labels', type: 'symbol', source: 'rings', layout: { 'symbol-placement': 'line', 'symbol-spacing': 420, 'text-field': ['get', 'label'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, -.8] }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': '#f1ede4', 'text-halo-width': 2 } });

    map.addSource('shops', { type: 'geojson', data: shops, cluster: true, clusterRadius: 42, clusterMaxZoom: 16,
      clusterProperties: { lit: ['+', ['case', ['get', 'lit'], 1, 0]] } });
    const isCluster = ['has', 'point_count'];
    const single = ['!', isCluster];
    map.addLayer({ id: 'cluster-glow', type: 'circle', source: 'shops', filter: ['all', isCluster, ['>', ['get', 'lit'], 0]], paint: { 'circle-color': '#e3b341', 'circle-opacity': .25, 'circle-blur': 1, 'circle-radius': ['interpolate', ['linear'], ['get', 'point_count'], 2, 24, 50, 40] } });
    map.addLayer({ id: 'clusters', type: 'circle', source: 'shops', filter: isCluster, paint: {
      'circle-color': ['interpolate', ['linear'], ['get', 'point_count'], 2, '#ffffff', 20, '#fbf3dc', 50, '#f7e6ae'],
      'circle-radius': ['interpolate', ['linear'], ['get', 'point_count'], 2, 13, 10, 17, 50, 26],
      'circle-stroke-width': 2, 'circle-stroke-color': ['case', ['>', ['get', 'lit'], 0], '#e3b341', '#1c1c1a'], 'circle-stroke-opacity': ['case', ['>', ['get', 'lit'], 0], 1, .35],
      'circle-pitch-alignment': 'viewport',
    } });
    map.addLayer({ id: 'cluster-count', type: 'symbol', source: 'shops', filter: isCluster, layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#1c1c1a' } });
    map.addLayer({ id: 'shop-glow', type: 'circle', source: 'shops', filter: ['all', single, ['get', 'lit']], paint: { 'circle-color': '#e3b341', 'circle-radius': 20, 'circle-blur': 1, 'circle-opacity': .45 } });
    map.addLayer({ id: 'shop-selected', type: 'circle', source: 'shops', filter: ['all', single, ['get', 'selected']], paint: { 'circle-color': 'transparent', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 13, 18, 17], 'circle-stroke-width': 2.5, 'circle-stroke-color': '#1c1c1a', 'circle-pitch-alignment': 'viewport' } });
    map.addLayer({ id: 'shops', type: 'circle', source: 'shops', filter: single, paint: {
      'circle-color': ['case', ['get', 'lit'], '#e3b341', '#ffffff'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14, 8, 18, 12],
      'circle-stroke-width': 1.6, 'circle-stroke-color': ['case', ['get', 'lit'], '#1c1c1a', '#9a968b'], 'circle-pitch-alignment': 'viewport',
    } });
    map.addLayer({ id: 'shop-icons', type: 'symbol', source: 'shops', filter: single, layout: { 'icon-image': ['get', 'icon'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 14, .55, 18, .8], 'icon-allow-overlap': true,
      'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-offset': [0, 1.4], 'text-anchor': 'top', 'text-max-width': 9, 'text-optional': true },
    paint: { 'icon-opacity': ['case', ['get', 'lit'], 1, .75], 'text-color': ['case', ['get', 'lit'], '#8a6a12', '#4a4a44'], 'text-halo-color': '#f1ede4', 'text-halo-width': 1.6, 'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.2, 0, 16.6, 1] } });

    // The label sits above the dot so stores in the same building stay visible below it.
    const el = document.createElement('div');
    el.className = 'vector-origin';
    el.innerHTML = '<span>创智天地 10 号楼</span>';
    new maplibregl.Marker({ element: el, pitchAlignment: 'viewport' }).setLngLat(center).addTo(map);

    map.on('click', 'clusters', async (event) => {
      const [feature] = event.features;
      const source = map.getSource('shops');
      const id = feature.properties.cluster_id;
      const [zoom, leaves] = await Promise.all([source.getClusterExpansionZoom(id), source.getClusterLeaves(id, Infinity, 0)]);
      onGroup(leaves.map((leaf) => leaf.properties.id));
      map.easeTo({ center: feature.geometry.coordinates, zoom: Math.min(zoom + .2, map.getMaxZoom()), duration: reducedMotion ? 0 : 600 });
    });
    map.on('click', 'shops', (event) => onSelect(event.features[0].properties.id));
    for (const layer of ['clusters', 'shops']) {
      map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
    }
    zoomChanged();
  });

  return {
    vector: true,
    map,
    center: [lat, lng],
    setShops(features) {
      shops = { type: 'FeatureCollection', features };
      if (loaded) map.getSource('shops').setData(shops);
    },
    setFog(points) {
      fogPoints = points.map(toLngLat);
      if (loaded) map.getSource('fog').setData(fogData([center, ...fogPoints]));
    },
    reset() {
      popup?.remove();
      map.easeTo({ ...home(), duration: reducedMotion ? 0 : 700 });
    },
    focus(point) {
      map.easeTo({ center: toLngLat(point), zoom: Math.max(16.6, map.getZoom()), duration: reducedMotion ? 0 : 600 });
    },
    popup(point, html, id) {
      popup?.remove();
      popup = new maplibregl.Popup({ offset: 16, maxWidth: '280px', className: 'shop-popup' })
        .setLngLat(toLngLat(point)).setHTML(html).addTo(map);
      popup.shopId = id;
    },
    // Keep an open popup in sync after the store is lit or unlit.
    refreshPopup(id, html) {
      if (popup?.isOpen() && popup.shopId === id) popup.setHTML(html);
    },
    pulse(points) {
      if (reducedMotion) return;
      for (const point of points) {
        const el = document.createElement('div');
        el.className = 'lit-pulse';
        const marker = new maplibregl.Marker({ element: el, pitchAlignment: 'viewport' }).setLngLat(toLngLat(point)).addTo(map);
        setTimeout(() => marker.remove(), 3000);
      }
    },
    zoomIn: () => map.zoomIn({ duration: reducedMotion ? 0 : 300 }),
    zoomOut: () => map.zoomOut({ duration: reducedMotion ? 0 : 300 }),
    resize: () => map.resize(),
  };
}
