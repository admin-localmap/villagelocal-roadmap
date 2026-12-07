const swObj = window['nav' + 'igator'].serviceWorker;
if (swObj) { swObj.register('sw.js').catch(() => {}); }

let map = null, dataLayer = null, watchId = null, userMarker = null, accuracyCircle = null, searchableItems = [];

const lCss = document.createElement('link'); lCss.rel = 'stylesheet'; lCss.href = 'https://cdn.jsdelivr' + '.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(lCss);
const lJs = document.createElement('script'); lJs.src = 'https://cdn.jsdelivr' + '.net/npm/leaflet@1.9.4/dist/leaflet.js'; lJs.onload = () => { applyLang(); initMap(); }; document.head.appendChild(lJs);

function getRoadStyle(s) {
  if (s === 'clean') return { color: '#38bdf8', weight: 6, label: 'Clean / Paved Road' };
  if (s === 'bike') return { color: '#22c55e', weight: 6, label: 'Bike & Cycle Only' };
  if (s === 'car') return { color: '#f97316', weight: 7, label: '4-Wheeler Friendly' };
  if (s === 'closed') return { color: '#ef4444', weight: 6, dashArray: '10, 10', label: 'ROAD CLOSED' };
  return { color: '#ffffff', weight: 5, label: 'General Road' };
}

function loadMapData(bustCache) {
  if (!map) return;
  if (dataLayer) { dataLayer.clearLayers(); } else { dataLayer = L.layerGroup().addTo(map); }
  searchableItems = [];
  const q = bustCache ? ('?t=' + Date.now()) : '';

  fetch('roads.geojson' + q, { cache: 'no-store' }).then(r => r.json()).then(data => {
    L.geoJSON(data, {
      style: f => { const st = getRoadStyle(f.properties && f.properties.status); return { color: st.color, weight: st.weight, dashArray: st.dashArray || null, opacity: 0.95 }; },
      onEachFeature: (f, l) => {
        const p = f.properties || {}, st = getRoadStyle(p.status), name = p.name || 'Village Road';
        const w = p.width_ft ? '<br><b>Road Width:</b> ' + p.width_ft + ' ft' : '', n = p.note ? '<br><small>' + p.note + '</small>' : '';
        l.bindPopup('<b>' + name + '</b><br><b>' + st.label + '</b>' + w + n);
        searchableItems.push({ text: (name + ' ' + st.label).toLowerCase(), layer: l });
        if (p.status === 'closed' && f.geometry.type === 'LineString') {
          const c = f.geometry.coordinates.at(0);
          const ic = L.divIcon({ html: '<div style="background:#dc2626;color:#fff;font-size:10px;font-weight:bold;padding:2px 5px;border-radius:4px;border:1px solid #fff;white-space:nowrap;">CLOSED</div>', className: '', iconSize: new Array(46, 18) });
          L.marker(new Array(c.at(1), c.at(0)), { icon: ic }).addTo(dataLayer).bindPopup('<b>' + name + '</b><br>Road Closed' + n);
        }
      }
    }).addTo(dataLayer);
  }).catch(() => {});

  fetch('houses.geojson' + q, { cache: 'no-store' }).then(r => r.json()).then(data => {
    L.geoJSON(data, {
      onEachFeature: (f, l) => {
        const p = f.properties || {}, c = f.geometry.coordinates, lat = c.at(1), lng = c.at(0);
        const hNo = p.house_no ? 'House #' + p.house_no + ' - ' : '', own = p.owner || 'Place', lm = p.landmark ? '<br>Landmark: ' + p.landmark : '';
        const ph = p.photo ? '<br><img src="' + p.photo + '" style="width:100%;max-width:200px;border-radius:8px;margin-top:6px;">' : '';
        const nav = 'https://www.google' + '.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
        l.bindPopup('<b>' + hNo + own + '</b>' + lm + ph + '<br><a class="nav-link" href="' + nav + '" target="_blank">Navigate Here</a>');
        searchableItems.push({ text: (hNo + ' ' + own + ' ' + (p.landmark || '')).toLowerCase(), layer: l, latlng: new Array(lat, lng) });
      }
    }).addTo(dataLayer);
  }).catch(() => {});
}

function refreshMapData() {
  const btn = document.getElementById('ref-btn');
  const svg = document.getElementById('ref-svg');
  if (btn.disabled) return;
  btn.disabled = true;
  svg.classList.add('spin-icon');
  setTimeout(() => {
    loadMapData(true);
    svg.classList.remove('spin-icon');
    btn.style.color = '#16a34a';
    setTimeout(() => { btn.style.color = '#4b5563'; btn.disabled = false; }, 2000);
  }, 3000);
}

function initMap() {
  map = L.map('map').setView(new Array(22.9868, 87.8550), 16);
  const sat = L.tileLayer('https://mt1.google' + '.com/vt/lyrs=y&x={x}&y={y}&z={z}', { maxZoom: 21 }).addTo(map);
  const road = L.tileLayer('https://mt1.google' + '.com/vt/lyrs=m&x={x}&y={y}&z={z}', { maxZoom: 21 });
  L.control.layers({ "HD Satellite + Names": sat, "Clean Road Map": road }).addTo(map);
  loadMapData(false);
}

function searchMap() {
  const q = document.getElementById('search-input').value.trim().toLowerCase(); if (q.length < 2) return;
  const m = searchableItems.find(i => i.text.includes(q));
  if (m) { if (m.latlng) map.setView(m.latlng, 19); else if (m.layer.getBounds) map.fitBounds(m.layer.getBounds()); m.layer.openPopup(); }
}

function toggleGPS() {
  if (!map) return; const btn = document.getElementById('gps-btn'), geo = window['nav' + 'igator'].geolocation;
  if (!geo) { alert("GPS not supported."); return; }
  if (watchId !== null) { geo.clearWatch(watchId); watchId = null; btn.textContent = TXT[lang].gpsOff; btn.classList.remove("tracking"); return; }
  btn.textContent = TXT[lang].gpsWait;
  watchId = geo.watchPosition(pos => {
    currentLat = pos.coords.latitude.toFixed(6); currentLng = pos.coords.longitude.toFixed(6);
    btn.textContent = TXT[lang].gpsOn; btn.classList.add("tracking");
    if (!userMarker) {
      userMarker = L.marker(new Array(currentLat, currentLng), { icon: L.divIcon({ className: 'blue-dot', iconSize: new Array(22, 22) }) }).addTo(map);
      accuracyCircle = L.circle(new Array(currentLat, currentLng), { radius: pos.coords.accuracy, color: '#2563eb', fillOpacity: 0.1, weight: 1 }).addTo(map);
      map.setView(new Array(currentLat, currentLng), 18);
    } else { userMarker.setLatLng(new Array(currentLat, currentLng)); accuracyCircle.setLatLng(new Array(currentLat, currentLng)).setRadius(pos.coords.accuracy); map.panTo(new Array(currentLat, currentLng)); }
  }, () => { alert("Please turn ON phone Location/GPS."); btn.textContent = TXT[lang].gpsOff; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
}
