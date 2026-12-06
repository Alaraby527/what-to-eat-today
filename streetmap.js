// The restaurant catalog uses GCJ-02. OpenStreetMap stores WGS84 coordinates.
function gcjOffset(latitude, longitude) {
  const x = longitude - 105;
  const y = latitude - 35;
  const wave = (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
  const latitudeShift = -100 + 2 * x + 3 * y + .2 * y * y + .1 * x * y + .2 * Math.sqrt(Math.abs(x))
    + wave + (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3
    + (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y / 30 * Math.PI)) * 2 / 3;
  const longitudeShift = 300 + x + 2 * y + .1 * x * x + .1 * x * y + .1 * Math.sqrt(Math.abs(x))
    + wave + (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3
    + (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
  const radians = latitude * Math.PI / 180;
  const eccentricity = .006693421622965943;
  const ellipsoid = 1 - eccentricity * Math.sin(radians) ** 2;
  const earthRadius = 6378245;
  return [
    latitudeShift * 180 / (earthRadius * (1 - eccentricity) / ellipsoid ** 1.5 * Math.PI),
    longitudeShift * 180 / (earthRadius / Math.sqrt(ellipsoid) * Math.cos(radians) * Math.PI),
  ];
}

export function restaurantLatLng(location) {
  const [longitude, latitude] = location.split(',').map(Number);
  let lat = latitude;
  let lng = longitude;
  // Two iterations are sufficient at the precision of the catalog coordinates.
  for (let iteration = 0; iteration < 2; iteration++) {
    const [latOffset, lngOffset] = gcjOffset(lat, lng);
    lat = latitude - latOffset;
    lng = longitude - lngOffset;
  }
  return [lat, lng];
}

const streetGroups = new WeakMap();

function drawStreets(group, streets) {
  const { layers, labels } = streets;
  const area = (shapes, fillColor, color = fillColor) => L.polygon(shapes || [], {
    fillColor, fillOpacity: 1, color, weight: .65, interactive: false,
  }).addTo(group);
  const line = (paths, color, weight) => L.polyline(paths || [], {
    color, weight, opacity: 1, interactive: false,
  }).addTo(group);
  area(layers.campus, '#e9e7db');
  area(layers.green, '#d5e4c8', '#c5d9b9');
  area(layers.water, '#b5d4dc');
  line(layers.streams, '#b5d4dc', 2.5);
  area(layers.buildings, '#e3dcd3', '#dcd2c7');
  line(layers.street, '#dfd5c6', 3.6);
  line(layers.street, '#fffaf0', 2.5);
  line(layers.arterial, '#cfba96', 6);
  line(layers.arterial, '#f8e5b7', 4);

  for (const [kind, name, position, rotation = 0] of labels) {
    const label = document.createElement('span');
    label.className = 'street-label ' + kind;
    label.style.setProperty('--label-angle', rotation + 'deg');
    label.textContent = name;
    L.marker(position, {
      icon: L.divIcon({ className: 'street-label-anchor', html: label, iconSize: [0, 0], iconAnchor: [0, 0] }),
      interactive: false, keyboard: false, zIndexOffset: kind === 'station' ? 100 : 0,
    }).addTo(group);
  }
}

export function createStreetMap(element, origin, radius) {
  const center = restaurantLatLng(origin.location);
  const bounds = L.latLng(center).toBounds(radius * 2);
  const map = L.map(element, {
    zoomControl: false,
    attributionControl: false,
    preferCanvas: true,
    scrollWheelZoom: false,
    zoomSnap: .25,
    zoomDelta: 1,
    minZoom: 13.25,
    maxZoom: 18.25,
    maxBounds: [[31.284, 121.483], [31.327, 121.536]],
    maxBoundsViscosity: 1,
  });
  const reset = () => map.fitBounds(bounds, { padding: [14, 14], animate: false });
  reset();
  L.control.scale({ imperial: false, maxWidth: 90, position: 'bottomleft' }).addTo(map);
  L.marker(center, {
    icon: L.divIcon({ className: 'street-origin', html: '<span>创智天地 10 号楼</span>', iconSize: [13, 13], iconAnchor: [6, 6] }),
    interactive: false, keyboard: false, zIndexOffset: 110,
  }).addTo(map);
  return { map, reset };
}

export function clearStreetMap(map) {
  const group = streetGroups.get(map);
  if (!group) return;
  group.clearLayers();
  map.removeLayer(group);
  streetGroups.delete(map);
}

export function drawStreetMap(map, streets) {
  clearStreetMap(map);
  const group = L.layerGroup().addTo(map);
  streetGroups.set(map, group);
  drawStreets(group, streets);
}

export async function fetchStreets(timeout = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(new URL('./assets/streets.json', import.meta.url), { signal: controller.signal });
    if (!response.ok) throw new Error('Street map unavailable');
    const streets = await response.json();
    if (!streets?.layers) throw new Error('Empty street map');
    return streets;
  } finally {
    clearTimeout(timer);
  }
}
