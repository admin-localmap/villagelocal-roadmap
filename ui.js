const ADMIN_WA = "919883665402";
let lang = "en", currentLat = "", currentLng = "";

const TOTO_DRIVERS = [
  { name: "Kush Patra", area: "Teskona", phone: "9641135406" },
  { name: "Sudarshan Patra", area: "Teskona", phone: "8145540978" }
];

const OMNI_DRIVERS = [
  { name: "Ashish Kundu", area: "Teskona", phone: "8945967803" },
  { name: "Alok Mukherjee", area: "Teskona", phone: "9609124970" },
  { name: "Sushanta Dandapat", area: "Teskona", phone: "9064966058" }
];

function toggleLang() { lang = (lang === "en") ? "bn" : "en"; applyLang(); }

function renderDrivers(boxId, list) {
  const callLabel = TXT[lang].callTxt;
  document.getElementById(boxId).innerHTML = list.map(d =>
    '<div class="drv-row"><div><b>' + d.name + '</b> (' + d.area + ')<br><span style="color:#475569;">' + d.phone + '</span></div>' +
    '<a class="call-pill" href="tel:' + d.phone + '">' + callLabel + '</a></div>'
  ).join('');
}

function toggleDrv(id) {
  const el = document.getElementById(id);
  el.style.display = (el.style.display === 'block') ? 'none' : 'block';
}

function applyLang() {
  const t = TXT[lang];
  document.getElementById('lang-btn').textContent = t.langBtn;
  document.getElementById('search-input').placeholder = t.search;
  document.getElementById('guide-btn').textContent = t.guideBtn;
  document.getElementById('sos-btn').textContent = t.sosBtn;
  document.getElementById('suggest-btn').textContent = t.suggestBtn;
  document.getElementById('gps-btn').textContent = (typeof watchId !== 'undefined' && watchId !== null) ? t.gpsOn : t.gpsOff;
  document.getElementById('legend-popup').innerHTML = t.legend;
  document.getElementById('m-title').textContent = t.mTitle;
  document.getElementById('m-sub').textContent = t.mSub;
  document.getElementById('m-cancel').textContent = t.cancel;
  document.getElementById('send-btn').textContent = t.send;
  document.getElementById('sos-title').textContent = t.sosTitle;
  document.getElementById('sos-sub').textContent = t.sosSub;
  document.getElementById('btn-toto').textContent = t.btnToto;
  document.getElementById('btn-omni').textContent = t.btnOmni;
  document.getElementById('sos-112').textContent = t.sos112;
  document.getElementById('sos-108').textContent = t.sos108;
  document.getElementById('sos-1098').textContent = t.sos1098;
  document.getElementById('sos-wa').textContent = t.sosWa;
  document.getElementById('sos-close').textContent = t.close;
  renderDrivers('toto-list', TOTO_DRIVERS);
  renderDrivers('omni-list', OMNI_DRIVERS);
  const sel = document.getElementById('req-type'), prev = sel.value || 'house';
  sel.innerHTML = '<option value="house">' + t.optHouse + '</option><option value="place">' + t.optPlace + '</option><option value="closed">' + t.optClosed + '</option>';
  sel.value = prev; updateFormFields();
}

function toggleLegend() { const b = document.getElementById('legend-popup'); b.style.display = (b.style.display === 'block') ? 'none' : 'block'; }
function openModal() { document.getElementById('modal').style.display = 'flex'; updateFormFields(); }
function closeModal() { document.getElementById('modal').style.display = 'none'; }
function openSOS() { document.getElementById('sos-modal').style.display = 'flex'; }
function closeSOS() { document.getElementById('sos-modal').style.display = 'none'; }

function updateFormFields() {
  const t = TXT[lang], val = document.getElementById('req-type').value, box = document.getElementById('dynamic-fields');
  if (val === 'house') box.innerHTML = '<input id="f1" type="text" placeholder="' + t.fHouse1 + '" /><input id="f2" type="text" placeholder="' + t.fHouse2 + '" /><input id="f3" type="text" placeholder="' + t.fHouse3 + '" /><div class="photo-tip">' + t.photoTip + '</div>';
  else if (val === 'place') box.innerHTML = '<input id="f1" type="text" placeholder="' + t.fPlace1 + '" /><input id="f2" type="text" placeholder="' + t.fPlace2 + '" /><input id="f3" type="text" placeholder="' + t.fPlace3 + '" />';
  else box.innerHTML = '<input id="f1" type="text" placeholder="' + t.fClosed1 + '" /><input id="f2" type="text" placeholder="' + t.fClosed2 + '" /><input id="f3" type="text" placeholder="' + t.fClosed3 + '" />';
}

function getExactGPS(cb) {
  if (currentLat && currentLng) { cb(currentLat, currentLng); return; }
  const geo = window['nav' + 'igator'].geolocation;
  if (geo) geo.getCurrentPosition(p => cb(p.coords.latitude.toFixed(6), p.coords.longitude.toFixed(6)), () => cb("", ""), { enableHighAccuracy: true, timeout: 6000 });
  else cb("", "");
}

function shareEmergencyWA() {
  const btn = document.getElementById('sos-wa'); btn.textContent = TXT[lang].gpsWait;
  getExactGPS((lat, lng) => {
    btn.textContent = TXT[lang].sosWa;
    const pin = lat ? ('https://maps.google' + '.com/?q=' + lat + ',' + lng) : 'Location unavailable';
    window.location.href = 'https://wa' + '.me/?text=' + encodeURIComponent('🚨 EMERGENCY! I need help here: ' + pin);
  });
}

function sendForApproval() {
  const t = document.getElementById('req-type').value, v1 = document.getElementById('f1').value.trim(), v2 = document.getElementById('f2').value.trim(), v3 = document.getElementById('f3').value.trim();
  if (!v1) { alert("Please fill in the required (*) field."); return; }
  if (t === 'closed' && !v2) { alert("Please enter the reason why the road is closed."); return; }
  const btn = document.getElementById('send-btn'); btn.textContent = TXT[lang].gpsWait;
  getExactGPS((lat, lng) => {
    btn.textContent = TXT[lang].send;
    const gps = lat ? (lat + ', ' + lng + '%0A• Map Pin: https://maps.google' + '.com/?q=' + lat + ',' + lng) : 'GPS denied';
    let body = '';
    if (t === 'house') body = '*🏠 New House Approval*%0A• Owner: ' + encodeURIComponent(v1) + '%0A• House No: ' + encodeURIComponent(v2 || 'N/A') + '%0A• Landmark: ' + encodeURIComponent(v3 || 'None') + '%0A• Lat/Long: ' + gps + '%0A_(Attaching gate photo below)_';
    else if (t === 'place') body = '*🏪 Missing Place Approval*%0A• Place: ' + encodeURIComponent(v1) + '%0A• Category: ' + encodeURIComponent(v2 || 'Landmark') + '%0A• Note: ' + encodeURIComponent(v3 || 'None') + '%0A• Lat/Long: ' + gps;
    else body = '*🪧 Road Closed Alert*%0A• Road: ' + encodeURIComponent(v1) + '%0A• Reason: ' + encodeURIComponent(v2) + '%0A• Landmark: ' + encodeURIComponent(v3 || 'None') + '%0A• Lat/Long: ' + gps;
    window.location.href = 'https://wa' + '.me/' + ADMIN_WA + '?text=' + body; closeModal();
  });
}

