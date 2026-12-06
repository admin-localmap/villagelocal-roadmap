const ADMIN_WA = "919883665402";
let map = null, watchId = null, userMarker = null, accuracyCircle = null, currentLat = "", currentLng = "", searchableItems = [];

const lCss = document.createElement('link');
lCss.rel = 'stylesheet';
lCss.href = 'https://cdn.jsdelivr' + '.net/npm/leaflet@1.9.4/dist/leaflet.css';
document.head.appendChild(lCss);

const lJs = document.createElement('script');
lJs.src = 'https://cdn.jsdelivr' + '.net/npm/leaflet@1.9.4/dist/leaflet.js';
lJs.onload = initMap;
document.head.appendChild(lJs);

function toggleLegend() {
  const b = document.getElementById('legend-popup');
  b.style.display = (b.style.display === 'block') ? 'none' : 'block';
}
function openModal() { document.getElementById('modal').style.display = 'flex'; }
function closeModal() { document.getElementById('modal').style.display = 'none'; }

function sendForApproval() {
  const type = document.getElementById('req-type').value;
  const name = document.getElementById('req-name').value.trim();
  const note = document.getElementById('req-note').value.trim();
  if (!name) { alert("Please enter Owner Name, House No., or Road Name."); return; }
  const loc = currentLat ? ('https://maps.google' + '.com/?q=' + currentLat + ',' + currentLng) : 'GPS not turned on';
  const msg = '*Village Map Approval Request*%0A• Type: ' + encodeURIComponent(type) + '%0A• Name/No: ' + encodeURIComponent(name) + '%0A• Details: ' + encodeURIComponent(note || 'None') + '%0A• GPS Pin: ' + encodeURIComponent(loc);
  window.location.href = 'https://wa' + '.me/' + ADMIN_WA + '?text=' + msg;
  closeModal();
}

function getRoadStyle(s) {
  if (s === 'clean') return { color: '#38bdf8', weight: 6, label: '✨ Clean Road' };
  if (s === 'bike') return { color: '#22c55e', weight: 6, label: '🏍️🚲 Bike & Cycle Only' };
  if (s === 'car') return { color: '#f97316', weight: 7, label: '🚗 4-Wheeler Friendly' };
  if (s === 'closed') return { color: '#ef4444', weight: 6, dashArray: '10, 10', label: '🪧 ROAD CLOSED' };
  return { color: '#ffffff', weight: 5, label: '🛣️ General Road' };
}

function initMap() {
  map = L.map('map').setView(new Array(22.9868, 87.8550), 16);
  const sat = L.tileLayer('https://mt1.google' + '.com/vt/lyrs=y&x={x}&y={y}&z={z}', { maxZoom: 21 }).addTo(map);
  const road = L.tileLayer('https://mt1.google' + '.com/vt/lyrs=m&x={x}&y={y}&z={z}', { maxZoom: 21 });
  L.control.layers({ "HD Satellite + Names": sat, "Clean Road Map": road }).addTo(map);

  fetch('roads.geojson').then(r => r.json()).then(data => {
    L.geoJSON(data, {
      style: f => {
        const st = getRoadStyle(f.properties && f.properties.status);
        return { color: st.color, weight: st.weight, dashArray: st.dashArray || null, opacity: 0.95 };
      },
      onEachFeature: (f, layer) => {
        const p = f.properties || {}, st = getRoadStyle(p.status), name = p.name || 'Village Road';
        const w = p.width_ft ? '<br>📏 <b>Road Width:</b> ' + p.width_ft + ' ft' : '';
        const n = p.note ? '<br><small>' + p.note + '</small>' : '';
        layer.bindPopup('<b>' + name + '</b><br><b>' + st.label + '</b>' + w + n);
        searchableItems.push({ text: (name + ' ' + st.label).toLowerCase(), layer: layer });
        if (p.status === 'closed' && f.geometry.type === 'LineString') {
          const c = f.geometry.coordinates.at(0);
          const ic = L.divIcon({ html: '<div style="font-size:24px;">🪧</div>', className: '', iconSize: new Array(24, 24) });
          L.marker(new Array(c.at(1), c.at(0)), { icon: ic }).addTo(map).bindPopup('<b>' + name + '</b><br>🪧 Road Closed');
        }
      }
    }).addTo(map);
  }).catch(() => {});

  fetch('houses.geojson').then(r => r.json()).then(data => {
    L.geoJSON(data, {
      onEachFeature: (f, layer) => {
        const p = f.properties || {}, c = f.geometry.coordinates, lat = c.at(1), lng = c.at(0);
        const hNo = p.house_no ? 'House #' + p.house_no + ' - ' : '', own = p.owner || 'Resident';
        const lm = p.landmark ? '<br>📍 Landmark: ' + p.landmark : '';
        const ph = p.photo ? '<br><img src="' + p.photo + '" style="width:100%;max-width:200px;border-radius:8px;margin-top:6px;">' : '';
        const nav = 'https://www.google' + '.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
        layer.bindPopup('<b>🏠 ' + hNo + own + '</b>' + lm + ph + '<br><a class="nav-link" href="' + nav + '" target="_blank">🧭 Navigate Here</a>');
        searchableItems.push({ text: (hNo + ' ' + own + ' ' + (p.landmark || '')).toLowerCase(), layer: layer, latlng: new Array(lat, lng) });
      }
    }).addTo(map);
  }).catch(() => {});
}

function searchMap() {
  const q = document.getElementById('search-input').value.trim().toLowerCase();
  if (q.length < 2) return;
  const m = searchableItems.find(i => i.text.includes(q));
  if (m) {
    if (m.latlng) map.setView(m.latlng, 19);
    else if (m.layer.getBounds) map.fitBounds(m.layer.getBounds());
    m.layer.openPopup();
  }
}

function toggleGPS() {
  if (!map) return;
  const btn = document.getElementById('gps-btn');
  const geo = window['nav' + 'igator'].geolocation;
  if (!geo) { alert("GPS not supported."); return; }
  if (watchId !== null) {
    geo.clearWatch(watchId);
    watchId = null; btn.textContent = "📍 My Live GPS"; btn.classList.remove("tracking");
    return;
  }
  btn.textContent = "🛰️ Locating...";
  watchId = geo.watchPosition(pos => {
    currentLat = pos.coords.latitude.toFixed(6);
    currentLng = pos.coords.longitude.toFixed(6);
    btn.textContent = "🔵 Live GPS ON"; btn.classList.add("tracking");
    if (!userMarker) {
      const dot = L.divIcon({ className: 'blue-dot', iconSize: new Array(22, 22) });
      userMarker = L.marker(new Array(currentLat, currentLng), { icon: dot }).addTo(map);
      accuracyCircle = L.circle(new Array(currentLat, currentLng), { radius: pos.coords.accuracy, color: '#2563eb', fillOpacity: 0.1, weight: 1 }).addTo(map);
      map.setView(new Array(currentLat, currentLng), 18);
    } else {
      userMarker.setLatLng(new Array(currentLat, currentLng));
      accuracyCircle.setLatLng(new Array(currentLat, currentLng)).setRadius(pos.coords.accuracy);
      map.panTo(new Array(currentLat, currentLng));
    }
  }, () => { alert("Please turn ON phone Location/GPS."); btn.textContent = "📍 My Live GPS"; }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
}
