'use strict';
/**
 * Storage for RxVoice. Uses SQLite (better-sqlite3) when the native module is
 * available and falls back to a plain JSON file otherwise, so the app always
 * starts. Both stores expose the same small API.
 */
const fs = require('fs');
const path = require('path');
const { normalizePrescription, todayIST } = require('./parser');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DEFAULT_SETTINGS = {
  doctorName: 'Dr. Anjali Sharma',
  qualification: 'MBBS, MD (Medicine)',
  regNo: 'UPMC 48213',
  clinicName: 'Sharma Clinic',
  clinicAddress: 'Sector 12, Greater Noida, Uttar Pradesh',
  clinicPhone: '+91 98100 00000',
};

const nameKey = (name) => String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------------------
// Backends: each returns { insert, all, get, getSetting, setSetting }
// ---------------------------------------------------------------------------

function openSqlite() {
  const Database = require('better-sqlite3');
  const db = new Database(path.join(DATA_DIR, 'rxvoice.db'));
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_name TEXT NOT NULL DEFAULT '',
      patient_key TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      data TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_rx_patient ON prescriptions (patient_key);
    CREATE INDEX IF NOT EXISTS idx_rx_created ON prescriptions (created_at);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  const insertStmt = db.prepare('INSERT INTO prescriptions (patient_name, patient_key, created_at, data) VALUES (?, ?, ?, ?)');
  const allStmt = db.prepare('SELECT id, created_at, data FROM prescriptions ORDER BY created_at DESC, id DESC');
  const getStmt = db.prepare('SELECT id, created_at, data FROM prescriptions WHERE id = ?');
  const getSettingStmt = db.prepare('SELECT value FROM settings WHERE key = ?');
  const setSettingStmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  const hydrate = (row) => (row ? Object.assign(JSON.parse(row.data), { id: row.id, createdAt: row.created_at }) : null);
  return {
    kind: 'sqlite',
    insert(record, createdAt) {
      const info = insertStmt.run(record.patient.name, nameKey(record.patient.name), createdAt, JSON.stringify(record));
      return Number(info.lastInsertRowid);
    },
    all: () => allStmt.all().map(hydrate),
    get: (id) => hydrate(getStmt.get(id)),
    getSetting(key) {
      const row = getSettingStmt.get(key);
      return row ? row.value : null;
    },
    setSetting: (key, value) => { setSettingStmt.run(key, value); },
  };
}

function openJson() {
  const file = path.join(DATA_DIR, 'rxvoice.json');
  let state = { seq: 0, prescriptions: [], settings: {} };
  try {
    if (fs.existsSync(file)) state = Object.assign(state, JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch (err) {
    console.warn('[db] could not read JSON store, starting empty:', err.message);
  }
  const flush = () => {
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, file);
  };
  const sorted = () => [...state.prescriptions].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : b.id - a.id));
  return {
    kind: 'json',
    insert(record, createdAt) {
      state.seq += 1;
      state.prescriptions.push(Object.assign({}, record, { id: state.seq, createdAt }));
      flush();
      return state.seq;
    },
    all: () => sorted().map((r) => JSON.parse(JSON.stringify(r))),
    get(id) {
      const row = state.prescriptions.find((r) => r.id === id);
      return row ? JSON.parse(JSON.stringify(row)) : null;
    },
    getSetting: (key) => (Object.prototype.hasOwnProperty.call(state.settings, key) ? state.settings[key] : null),
    setSetting(key, value) { state.settings[key] = value; flush(); },
  };
}

let store;
try {
  store = openSqlite();
} catch (err) {
  console.warn(`[db] SQLite not available (${String(err.message).split('\n')[0]}). Using JSON file store.`);
  store = openJson();
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Save a prescription. `options.createdAt` lets the seeder back-date demo data. */
function savePrescription(prescription, options) {
  const record = normalizePrescription(prescription);
  delete record.id;
  delete record.createdAt;
  record.confirmed = true;
  const createdAt = (options && options.createdAt) || new Date().toISOString();
  const id = store.insert(record, createdAt);
  return Object.assign(record, { id, createdAt });
}

function listPrescriptions(query) {
  const q = query || {};
  const needle = nameKey(q.patient);
  const limit = Math.max(1, Math.min(Number(q.limit) || 200, 1000));
  let rows = store.all();
  if (needle) rows = rows.filter((r) => nameKey(r.patient && r.patient.name).includes(needle));
  return rows.slice(0, limit);
}

function getPrescription(id) {
  const n = Number(id);
  return Number.isInteger(n) ? store.get(n) : null;
}

/** Most recent prescription for a patient: exact name first, then a partial match. */
function lastForPatient(name) {
  const needle = nameKey(name);
  if (!needle) return null;
  const rows = store.all();
  return rows.find((r) => nameKey(r.patient && r.patient.name) === needle)
    || rows.find((r) => nameKey(r.patient && r.patient.name).includes(needle))
    || null;
}

function listPatients() {
  const byName = new Map();
  for (const r of store.all()) {
    const key = nameKey(r.patient && r.patient.name);
    if (!key) continue;
    const existing = byName.get(key);
    if (existing) existing.visits += 1; // rows are newest first, so the first hit holds the latest details
    else byName.set(key, { name: r.patient.name, age: r.patient.age, gender: r.patient.gender, visits: 1, lastVisit: r.createdAt });
  }
  return [...byName.values()];
}

function stats() {
  const rows = store.all();
  const today = todayIST();
  const dayOf = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const todayCount = rows.filter((r) => dayOf(r.createdAt) === today).length;
  const medicineCount = rows.reduce((sum, r) => sum + (Array.isArray(r.medicines) ? r.medicines.length : 0), 0);
  // Estimate: writing by hand costs about 1 minute plus 30 seconds per medicine; dictation about 30 seconds.
  const avgMinutesSaved = rows.length ? Math.round((0.5 + 0.5 * (medicineCount / rows.length)) * 10) / 10 : 0;
  return { today: todayCount, totalPatients: listPatients().length, totalPrescriptions: rows.length, avgMinutesSaved };
}

function getSettings() {
  const out = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    const value = store.getSetting(key);
    out[key] = value === null || value === undefined ? DEFAULT_SETTINGS[key] : value;
  }
  return out;
}

function saveSettings(input) {
  const body = input && typeof input === 'object' ? input : {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (typeof body[key] === 'string') store.setSetting(key, body[key].trim().slice(0, 200));
  }
  return getSettings();
}

module.exports = {
  kind: store.kind, DATA_DIR, DEFAULT_SETTINGS,
  savePrescription, listPrescriptions, getPrescription, lastForPatient, listPatients, stats, getSettings, saveSettings,
  count: () => store.all().length,
};
