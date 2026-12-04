import './style.css';
import data from './data/seat-data.json';
import { longTables } from './layout.js';
import { loadMode, saveMode, loadArrived, saveArrived } from './storage.js';
import { createZoom } from './zoom.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

const parties = data.parties ?? [];
const seatParty = new Map(parties.flatMap(p => p.seats.map(s => [s, p])));
const seatEls = new Map();
// Registration mode is switched off for now: everyone lands in พาเข้างาน.
// Set FORCED_MODE to null to bring back the mode chooser.
const FORCED_MODE = 'usher';
let mode = FORCED_MODE ?? loadMode();
let arrived = loadArrived();

const zoom = createZoom($('#map'), $('#room'));

function buildMap() {
  for (const { section, zone, rows } of longTables()) {
    const table = el('div', 'long-table');
    table.dataset.zone = zone;
    const surface = el('div', 'surface');
    surface.style.gridRow = `1 / span ${rows.length}`;
    surface.append(el('span', null, zone));
    table.append(surface);
    rows.forEach((pair, i) => pair.forEach((label, side) => {
      const seat = el('div', 'seat');
      seat.dataset.seat = label;
      seat.style.gridColumn = side === 0 ? 1 : 3;
      seat.style.gridRow = i + 1;
      table.append(seat);
      seatEls.set(label, seat);
    }));
    $(`#${section}`).append(table);
  }
}

function renderSeats() {
  for (const [label, seat] of seatEls) {
    const party = seatParty.get(label);
    seat.replaceChildren(el('span', 'seat-label', label));
    seat.className = 'seat';
    delete seat.dataset.side;
    if (!party) { seat.title = `${label} · ว่าง`; continue; }
    const isMain = party.mainSeat === label;
    seat.classList.add('occupied');
    if (!isMain) seat.classList.add('companion');
    if (party.side) seat.dataset.side = party.side;
    seat.append(el('span', 'seat-name', isMain ? party.name : `+${party.name}`));
    seat.title = `${label} · ${party.name}${isMain ? '' : ' (ผู้ติดตาม)'}`;
    if (arrived[party.mainSeat]) seat.classList.add('arrived');
    if (mode === 'register' && isMain) {
      seat.classList.add('has-check');
      const wrap = el('label', 'seat-check');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = Boolean(arrived[party.mainSeat]);
      box.setAttribute('aria-label', `${party.name} มาถึงแล้ว`);
      box.addEventListener('change', () => setArrived(party, box.checked));
      wrap.append(box);
      seat.append(wrap);
    }
  }
  highlight();
  renderCounter();
}

function renderCounter() {
  const c = $('#counter');
  c.hidden = mode !== 'register';
  if (c.hidden) return;
  const total = parties.reduce((n, p) => n + p.seats.length, 0);
  const came = parties.filter(p => arrived[p.mainSeat]).reduce((n, p) => n + p.seats.length, 0);
  c.textContent = `มาแล้ว ${came}/${total}`;
}

function setArrived(party, on) {
  if (on) arrived[party.mainSeat] = Date.now();
  else delete arrived[party.mainSeat];
  saveArrived(arrived);
  renderSeats();
  renderResults();
}

const query = () => $('#q').value.trim().toLocaleLowerCase();

function matches() {
  const q = query();
  if (!q) return [];
  const byName = parties.filter(p => p.name.toLocaleLowerCase().includes(q));
  const bySeat = parties.filter(p => !byName.includes(p) && p.seats.some(s => s.toLocaleLowerCase() === q));
  return [...bySeat, ...byName];
}

/** Seat element for an exactly typed seat label, even an empty seat. */
const typedSeat = () => [...seatEls].find(([label]) => label.toLocaleLowerCase() === query())?.[1];

function highlight() {
  const q = query();
  $('#room').classList.toggle('searching', Boolean(q));
  for (const seat of seatEls.values()) seat.classList.remove('match', 'main');
  for (const p of matches()) for (const s of p.seats) {
    seatEls.get(s)?.classList.add('match');
    if (s === p.mainSeat) seatEls.get(s)?.classList.add('main');
  }
  typedSeat()?.classList.add('match', 'main');
}

function flash(seat) {
  seat.classList.remove('flash');
  void seat.offsetWidth;
  seat.classList.add('flash');
}

function renderResults() {
  const box = $('#results');
  const q = query();
  $('#clear').hidden = !q;
  box.hidden = !q;
  box.replaceChildren();
  if (!q) return;
  const found = matches();
  if (!found.length) { box.append(el('div', 'no-results', typedSeat() ? 'ที่นั่งว่าง' : 'ไม่พบชื่อนี้')); return; }
  for (const p of found) {
    const row = el('div', 'result');
    const dot = el('span', 'dot');
    dot.dataset.side = p.side ?? '';
    const main = el('button', 'result-main');
    main.type = 'button';
    const sideText = p.side === 'bride' ? ' · เจ้าสาว' : p.side === 'groom' ? ' · เจ้าบ่าว' : '';
    main.append(el('span', 'result-name', p.name), el('span', 'result-seats', `ที่นั่ง ${p.seats.join(', ')} · ${p.seats.length} คน${sideText}`));
    main.addEventListener('click', () => {
      const seat = seatEls.get(p.mainSeat);
      if (seat) { zoom.focus(seat); flash(seat); }
    });
    row.append(dot, main);
    if (mode === 'register') {
      const on = Boolean(arrived[p.mainSeat]);
      const lab = el('label', `arrive${on ? ' on' : ''}`);
      const cb = el('input');
      cb.type = 'checkbox';
      cb.checked = on;
      cb.addEventListener('change', () => setArrived(p, cb.checked));
      lab.append(cb, document.createTextNode(on ? 'มาแล้ว' : 'มาถึง'));
      row.append(lab);
    }
    box.append(row);
  }
}

function onSearch() {
  renderResults();
  highlight();
  const first = matches()[0];
  const seat = first ? seatEls.get(first.mainSeat) : typedSeat();
  if (seat) zoom.focus(seat);
  else if (!query()) zoom.fit(true);
}

function setMode(next) {
  mode = next;
  saveMode(mode);
  $('#chooser').hidden = true;
  $('#mode-pill').textContent = mode === 'register' ? 'โต๊ะลงทะเบียน' : 'พาเข้างาน';
  renderSeats();
  renderResults();
}

document.querySelectorAll('.mode-btn').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('#change-mode').hidden = Boolean(FORCED_MODE);
$('#change-mode').addEventListener('click', () => { $('#chooser').hidden = false; });
$('#q').addEventListener('input', onSearch);
$('#clear').addEventListener('click', () => { $('#q').value = ''; onSearch(); $('#q').focus(); });
$('#zoom-in').addEventListener('click', () => zoom.zoomBy(1.4));
$('#zoom-out').addEventListener('click', () => zoom.zoomBy(1 / 1.4));
$('#zoom-fit').addEventListener('click', () => zoom.fit(true));

buildMap();
if (mode) setMode(mode);
else { $('#chooser').hidden = false; renderSeats(); }
requestAnimationFrame(() => zoom.fit());
