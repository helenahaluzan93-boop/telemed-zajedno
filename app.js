const seedMeasurements = [
  { date: '2026-12-11', time: '08:10', systolic: 140, diastolic: 90, pulse: 80 },
  { date: '2026-12-12', time: '08:24', systolic: 120, diastolic: 80, pulse: 70 },
  { date: '2026-12-12', time: '19:05', systolic: 150, diastolic: 80, pulse: 100 },
  { date: '2026-12-13', time: '08:32', systolic: 150, diastolic: 60, pulse: 90 },
  { date: '2026-12-14', time: '08:15', systolic: 130, diastolic: 70, pulse: 80 },
  { date: '2026-12-14', time: '19:10', systolic: 120, diastolic: 80, pulse: 70 },
  { date: '2026-12-16', time: '08:42', systolic: 128, diastolic: 82, pulse: 72 }
];
const storageKey = 'telemed-krvni-tlak-mjerenja';
let measurements = JSON.parse(localStorage.getItem(storageKey) || 'null') || seedMeasurements;
const $ = (selector) => document.querySelector(selector);
const dateFormatter = new Intl.DateTimeFormat('hr-HR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const shortDateFormatter = new Intl.DateTimeFormat('hr-HR', { day: '2-digit', month: '2-digit' });

function save() { localStorage.setItem(storageKey, JSON.stringify(measurements)); }
function classifyMeasurement(item) {
  if (Number(item.systolic) >= 140 || Number(item.diastolic) >= 90) return 'high';
  if (Number(item.systolic) < 90 || Number(item.diastolic) < 60) return 'low';
  return 'normal';
}
const statusLabels = { high: 'Povišeno', low: 'Prenisko', normal: 'U granicama' };
const statusAdvice = {
  high: 'Ponovite mjerenje nakon odmora; ako se vrijednosti ponavljaju, javite se liječniku.',
  low: 'Ponovite mjerenje nakon odmora; ako se vrijednosti ponavljaju, javite se zdravstvenom djelatniku.',
  normal: 'Nastavite redovito pratiti tlak.'
};
function localDate(date = new Date()) { return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function displayDate(item) { const date = new Date(`${item.date}T${item.time || '00:00'}`); return `${dateFormatter.format(date)} u ${item.time || '--:--'}`; }
function formatShortDate(value) { return shortDateFormatter.format(new Date(`${value}T00:00`)); }

function renderSummary() {
  const sorted = [...measurements].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  const last = sorted.at(-1); if (!last) return;
  $('#last-bp').textContent = `${last.systolic}/${last.diastolic}`; $('#last-pulse').innerHTML = `${last.pulse} <span>otkucaja/min</span>`;
  $('#last-date').textContent = displayDate(last); const measurementStatus = classifyMeasurement(last); const status = $('#last-status');
  status.className = `status-pill ${measurementStatus}`; status.textContent = `● ${statusLabels[measurementStatus]}`;
  const recent = sorted.slice(-7); const systolic = Math.round(recent.reduce((sum, item) => sum + Number(item.systolic), 0) / recent.length); const diastolic = Math.round(recent.reduce((sum, item) => sum + Number(item.diastolic), 0) / recent.length);
  $('#average-bp').innerHTML = `${systolic}/${diastolic} <span>mmHg</span>`;
  const alertCard = $('#alert-card');
  alertCard.hidden = measurementStatus === 'normal';
  alertCard.className = `alert-card ${measurementStatus}`;
  if (measurementStatus !== 'normal') {
    $('#alert-title').textContent = measurementStatus === 'high' ? 'Vaše zadnje mjerenje je povišeno' : 'Vaše zadnje mjerenje je prenisko';
    $('#alert-copy').textContent = measurementStatus === 'high'
      ? `Zabilježeno je ${last.systolic}/${last.diastolic} mmHg. Sjednite mirno i ponovite mjerenje; ako se visoke vrijednosti ponavljaju, javite se liječniku. Kod ozbiljnih simptoma poput boli u prsima, otežanog disanja ili nesvjestice odmah nazovite 112.`
      : `Zabilježeno je ${last.systolic}/${last.diastolic} mmHg. Ponovite mjerenje nakon odmora; ako se niska vrijednost ponavlja, javite se zdravstvenom djelatniku. Kod ozbiljnih simptoma poput boli u prsima, otežanog disanja ili nesvjestice odmah nazovite 112.`;
  }
}
function renderHistory() {
  const body = $('#history-body');
  const sorted = measurements
      .map((item, index) => ({ item, index }))
      .sort((a, b) => `${b.item.date} ${b.item.time}`.localeCompare(`${a.item.date} ${a.item.time}`));
  body.innerHTML = sorted.length ? sorted.map(({ item, index }) => {
    const status = classifyMeasurement(item);
    return `<tr><td>${displayDate(item)}</td><td><strong>${item.systolic}</strong> mmHg</td><td><strong>${item.diastolic}</strong> mmHg</td><td>${item.pulse} otk/min</td><td><span class="status-text ${status}">● ${statusLabels[status]}</span><small class="measurement-advice">${statusAdvice[status]}</small></td><td><button class="delete-button" data-index="${index}">Obriši</button></td></tr>`;
  }).join('') : '<tr><td colspan="6">Još nema mjerenja</td></tr>';
}
function renderHistoryold() {
  const body = $('#history-body'); const sorted = [...measurements].sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
  body.innerHTML = sorted.length ? sorted.map(item => { const status = classifyMeasurement(item); return `<tr><td>${displayDate(item)}</td><td><strong>${item.systolic}</strong> mmHg</td><td><strong>${item.diastolic}</strong> mmHg</td><td>${item.pulse} otk/min</td><td><span class="status-text ${status}">● ${statusLabels[status]}</span><small class="measurement-advice">${statusAdvice[status]}</small></td></tr>`; }).join('') : '<tr><td colspan="5">Još nema mjerenja</td></tr>';
}

function renderChart() {
  const limit = $('#range-filter').value; let sorted = [...measurements].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  if (limit !== 'all') sorted = sorted.slice(-Number(limit)); const svg = $('#chart'); const width = 640; const height = 205; const y = value => height - ((Number(value) - 60) / 100) * height; const x = (_, index) => sorted.length === 1 ? width / 2 : (index / (sorted.length - 1)) * width;
  const points = key => sorted.map((item, index) => `${x(item, index)},${y(item[key])}`).join(' ');
  svg.innerHTML = `<polyline class="chart-line" stroke="#1265e5" points="${points('systolic')}"/><polyline class="chart-line" stroke="#aeb8c8" points="${points('diastolic')}"/>${sorted.map((item, index) => `<circle class="chart-point" fill="#1265e5" cx="${x(item,index)}" cy="${y(item.systolic)}" r="4"/><circle class="chart-point" fill="#aeb8c8" cx="${x(item,index)}" cy="${y(item.diastolic)}" r="4"/>`).join('')}`;
  $('#x-axis').innerHTML = sorted.map(item => `<span>${formatShortDate(item.date)}</span>`).join('');
}

function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('visible'); setTimeout(() => node.classList.remove('visible'), 3000); }
$('#measurement-form').addEventListener('submit', event => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.target)); values.date = toIsoDate(values.date); const error = $('#form-error');
  if (Number(values.systolic) <= Number(values.diastolic)) { error.textContent = 'Gornji tlak mora biti veći od donjeg.'; return; }
  const measurement = { ...values, systolic: Number(values.systolic), diastolic: Number(values.diastolic), pulse: Number(values.pulse) };
  measurements.push(measurement); save(); renderAll(); event.target.reset(); setDefaults();
  const status = classifyMeasurement(measurement);
  toast(status === 'normal' ? 'Mjerenje je uspješno spremljeno.' : `Upozorenje: izmjeren je ${status === 'high' ? 'povišen' : 'prenizak'} tlak.`);
});
function setDefaults() { $('#date').value = formatDateInput(); $('#time').value = new Date().toTimeString().slice(0, 5); }
function renderAll() { renderSummary(); renderHistory(); renderChart(); }
const shell = document.querySelector('.app-shell');
const menuButton = $('#menu-button');
const menuDropdown = $('#menu-dropdown');
const viewClassNames = { unos: 'entry', pregled: 'overview', povijest: 'history', savjeti: 'tips' };
function setView(view) {
  shell.classList.remove('view-entry', 'view-overview', 'view-history', 'view-tips');
  shell.classList.add(`view-${viewClassNames[view]}`);
  document.querySelectorAll('[data-view]').forEach(link => link.classList.toggle('active', link.dataset.view === view));
  menuDropdown.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false');
  if (view === 'unos') $('#systolic').focus();
}
menuButton.addEventListener('click', () => { const open = menuDropdown.classList.toggle('open'); menuButton.setAttribute('aria-expanded', String(open)); });
document.querySelectorAll('[data-view]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); setView(link.dataset.view); document.getElementById(link.getAttribute('href').slice(1)).scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
document.addEventListener('click', event => { if (!event.target.closest('.main-nav')) { menuDropdown.classList.remove('open'); menuButton.setAttribute('aria-expanded', 'false'); } });
const stethoscopeState = $('#stethoscope-state');
const peopleState = $('#people-state');
const heart = $('#heart');
const stethoscopeLogo = $('#stethoscope-logo');
const brandCopy = document.querySelector('.brand-copy');
const animatedPaths = [...peopleState.querySelectorAll('path, circle')];
// Logo animacija je uvodna animacija, a ne beskonačna render-petlja.
// Beskonačni requestAnimationFrame nepotrebno opterećuje preglednik i može
// učiniti da aplikacija izgleda kao da je zapela na logotipu.
const cycleDuration = 1800;
const transitionDuration = 1400;
const easeInOut = value => value < .5 ? 2 * value * value : 1 - ((-2 * value + 2) ** 2) / 2;
const clamp = value => Math.max(0, Math.min(1, value));
function geometryLength(element) { if (typeof element.getTotalLength === 'function') return element.getTotalLength(); const radius = Number(element.getAttribute('r') || 0); return 2 * Math.PI * radius; }
function preparePeopleDrawing() { animatedPaths.forEach(element => { const length = geometryLength(element); element.dataset.length = String(length); element.style.strokeDasharray = `${length}`; element.style.strokeDashoffset = `${length}`; }); }
function animateLogo(startTime) {
  const elapsed = performance.now() - startTime;
  if (elapsed < transitionDuration) {
    const progress = easeInOut(elapsed / transitionDuration); const drawProgress = easeInOut(clamp((elapsed - 550) / 3100)); const fadeProgress = easeInOut(clamp((elapsed - 700) / 2900));
    stethoscopeState.style.opacity = String(1 - fadeProgress); peopleState.style.opacity = String(fadeProgress);
    animatedPaths.forEach(element => { element.style.strokeDashoffset = String(Number(element.dataset.length) * (1 - drawProgress)); });
    heart.style.stroke = `rgb(${Math.round(77 - 16 * fadeProgress)},${Math.round(163 + 57 * fadeProgress)},${Math.round(255 - 123 * fadeProgress)})`;
    stethoscopeLogo.style.zIndex = elapsed > 2400 ? '0' : '2'; brandCopy.style.zIndex = elapsed > 2400 ? '2' : '1';
    requestAnimationFrame(() => animateLogo(startTime));
  } else {
    stethoscopeState.style.opacity = '0'; peopleState.style.opacity = '1'; animatedPaths.forEach(element => { element.style.strokeDashoffset = '0'; }); heart.style.stroke = '#3DDC84'; stethoscopeLogo.style.zIndex = '2'; brandCopy.style.zIndex = '1';
  }
}
preparePeopleDrawing(); requestAnimationFrame(() => animateLogo(performance.now()));
$('#scroll-to-form').addEventListener('click', () => { setView('unos'); $('#unos').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
$('#range-filter').addEventListener('change', renderChart); $('#close-alert').addEventListener('click', () => $('#alert-card').hidden = true);
const initialView = ['unos', 'pregled', 'povijest', 'savjeti'].includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : 'unos';
setView(initialView); setDefaults(); renderAll();
$('#history-body').addEventListener('click', event => {
  const button = event.target.closest('.delete-button');
  if (!button) return;
  if (!confirm('Želite li obrisati ovo mjerenje?')) return;
  measurements.splice(Number(button.dataset.index), 1);
  save();
  renderAll();
  toast('Mjerenje je obrisano.');
});
function formatDateInput(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}.${month}.${date.getFullYear()}.`;
}
function toIsoDate(text) {
  const match = String(text).trim().match(/^(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4})\.?$/);
  if (!match) return text;
  return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
}