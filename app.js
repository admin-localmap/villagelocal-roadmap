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
function openModal() { document.getElementById('modal').style.display = 'flex'; updateFormFields(); }
function closeModal() { document.getElementById('modal').style.display = 'none'; }

function updateFormFields() {
  const t = document.getElementById('req-type').value;
  const box = document.getElementById('dynamic-fields');
  if (t === 'house') {
    box.innerHTML = '<input id="f1" type="text" placeholder="Owner Name *" />' +
      '<input id="f2" type="text" placeholder="House Number (if any)" />' +
      '<input id="f3" type="text" placeholder="Nearest Landmark (Temple, Pond, Club...)" />' +
      '<div class="photo-tip">📸 <b>Gate Photo:</b> After tapping Send, attach your front gate/house photo right inside WhatsApp!</div>';
  } else if (t === 'place') {
    box.innerHTML = '<input id="f1" type="text" placeholder="Place Name (e.g., Maa Tara Tea Shop) *" />' +
      '<input id="f2" type="text" placeholder="Category (Tea Shop, School, Medical, Temple...)" />' +
      '<input id="f3" type="text" placeholder="Nearest Landmark / Extra Note" />';
  } else {
    box.innerHTML = '<input id="f1" type="text" placeholder="Road or Shortcut Name *" />' +
      '<input id="f2" type="text" placeholder="Reason Why Closed (Waterlogged, Repair, Blocked...) *" />' +
      '<input id="f3" type="text" placeholder="Nearest Landmark (Optional)" />';
  }
}

function sendForApproval() {
  const t = document.getElementById('req-type').value;
  const v1 = document.getElementById('f1').value.trim();
  const v2 = document.getElementById('f2').value.trim();
  const v3 = document.getElementById('f3').value.trim();
  if (!v1) { alert("Please fill in the required (*) field."); return; }
  if (t === 'closed' && !v2) { alert("Please enter the reason why the road is closed."); return; }

  const btn = document.getElementById('send-btn');
  btn.textContent = "🛰️ Getting GPS...";

  const launchWhatsApp = (lat, lng) => {
    btn.textContent = "📲 Send via WhatsApp";
    const gpsLine = lat ? (lat + ', ' + lng + '%0A• Map Pin: https://maps.google' + '.com/?q=' + lat + ',' + lng) : 'GPS permission denied';
    let body = '';
    if (t === 'house') {
      body = '*🏠 New House Approval Request*%0A• Owner Name: ' + encodeURIComponent(v1) +
             '%0A• House No: ' + encodeURIComponent(v2 || 'N/A') +
             '%0A• Nearest Landmark: ' + encodeURIComponent(v3 || 'None') +
             '%0A• Lat/Long: ' + gpsLine + '%0A_(Attaching house/gate photo below)_';
    } else if (t === 'place') {
      body = '*🏪 Missing Place Approval Request*%0A• Place Name: ' + encodeURIComponent(v1) +
             '%0A• Category: ' + encodeURIComponent(v2 || 'Landmark') +
             '%0A• Landmark/Note: ' + encodeURIComponent(v3 || 'None') +
             '%0A• Lat/Long: ' + gpsLine;
    } else {
      body = '*🪧 Road Closed Alert (Approval)*%0A• Road Name: ' + encodeURIComponent(v1) +
             '%0A• Reason Closed: ' + encodeURIComponent(v2) +
             '%0A• Landmark: ' + encodeURIComponent(v3 || 'None') +
             '%0A• Lat/Long: ' + gpsLine;
    }
    window.location.href = 'https://wa' + '.me/' + ADMIN_WA + '?text=' + body;
    closeModal();
  };

  if (currentLat && currentLng) {
    launchWhatsApp(currentLat, currentLng);
  } else {
    const geo = window['nav' + 'igator'].geolocation;
    if (geo) {
      geo.getCurrentPosition(
        p => launchWhatsApp(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6)),
        () => launchWhatsApp("", ""),
        { enableHighAccuracy: true, timeout: 6000 }
      );
    } else {
      launchWhatsApp("", "");
    }
  }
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
          L.marker(new Array(c.at(1), c.at(0)), { icon: ic }).addTo(map).bindPopup('<b>' + name + '</b><br>🪧 Road Closed' + n);
        }
      }
    }).addTo(map);
  }).catch(() => {});

  fetch('houses.geojson').then(r => r.json()).then(data => {
    L.geoJSON(data, {
      onEachFeature: (f, layer) => {
        const p = f.properties || {}, c = f.geometry.coordinates, lat = c.at(1), lng = c.at(0);
        const hNo = p.house_no ? 'House #' + p.house_no + ' - ' : '', own = p.owner || 'Place';
        const lm = p.landmark ? '<br>📍 Landmark: ' + p.landmark : '';
        const ph = p.photo ? '<br><img src="' + p.photo + '" style="width:100%;max-width:200px;border-radius:8px;margin-top:6px;">' : '';
        const nav = 'https://www.google' + '.com/maps/dir/?api=1&destination=' + lat + ',' + lng;
        layer.bindPopup('<b>📍 ' + hNo + own + '</b>' + lm + ph + '<br><a class="nav-link" href="' + nav + '" target="_blank">🧭 Navigate Here</a>');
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
