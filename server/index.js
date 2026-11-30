'use strict';
/**
 * RxVoice server: one Express process that serves the JSON API and the built
 * frontend on the same port. Starts with no .env file and no secret keys.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');

const db = require('./db');
const { seedIfEmpty } = require('./seed');
const { parseSmart, aiKeySet } = require('./ai');
const { normalizePrescription, computeWarnings } = require('./parser');
const { buildInstructions } = require('./instructions');

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const DIST_DIR = path.join(__dirname, '..', 'dist');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));

const wrap = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const instructionLang = (value) => (String(value || 'hi').toLowerCase().startsWith('en') ? 'en' : 'hi');

// ---------------------------------------------------------------------------
// API
// ---------------------------------------------------------------------------

app.get('/api/health', (req, res) => {
  const keySet = aiKeySet();
  res.json({ ok: true, name: 'rxvoice', db: db.kind, aiKeySet: keySet, engine: keySet ? 'ai' : 'rules' });
});

app.post('/api/parse', wrap(async (req, res) => {
  const body = req.body || {};
  const text = typeof body.text === 'string' ? body.text.slice(0, 5000) : '';
  if (!text.trim()) return res.status(400).json({ error: 'Nothing to parse. Speak or type the prescription first.' });
  const result = await parseSmart(text, body.lang);
  res.json(result);
}));

// Re-check warnings after the doctor edits the form.
app.post('/api/warnings', (req, res) => {
  const prescription = normalizePrescription(req.body && req.body.prescription);
  res.json({ warnings: computeWarnings(prescription) });
});

app.post('/api/prescriptions', (req, res) => {
  const body = req.body || {};
  if (body.confirmed !== true) {
    return res.status(400).json({ error: 'The doctor must confirm the prescription before it is saved.' });
  }
  const prescription = normalizePrescription(body);
  if (!prescription.patient.name) return res.status(400).json({ error: 'Patient name is required.' });
  if (!prescription.medicines.length && !prescription.advice) {
    return res.status(400).json({ error: 'Add at least one medicine or some advice before saving.' });
  }
  const settings = db.getSettings();
  if (!prescription.doctor) prescription.doctor = settings.doctorName;
  if (!prescription.clinic) prescription.clinic = settings.clinicName;
  // Confirming means the doctor has checked every row.
  prescription.medicines.forEach((med) => { med.unclear = false; });
  res.status(201).json(db.savePrescription(prescription));
});

app.get('/api/prescriptions', (req, res) => {
  res.json({ items: db.listPrescriptions({ patient: req.query.patient, limit: req.query.limit }) });
});

app.get('/api/prescriptions/last', (req, res) => {
  const found = db.lastForPatient(req.query.patient);
  if (!found) return res.status(404).json({ error: 'No earlier prescription found for this patient.' });
  res.json(found);
});

app.get('/api/prescriptions/:id', (req, res) => {
  const found = db.getPrescription(req.params.id);
  if (!found) return res.status(404).json({ error: 'Prescription not found.' });
  res.json(found);
});

app.get('/api/patient-instructions/:id', (req, res) => {
  const found = db.getPrescription(req.params.id);
  if (!found) return res.status(404).json({ error: 'Prescription not found.' });
  res.json(buildInstructions(found, instructionLang(req.query.lang)));
});

app.post('/api/patient-instructions', (req, res) => {
  const body = req.body || {};
  const prescription = normalizePrescription(body.prescription);
  res.json(buildInstructions(prescription, instructionLang(body.lang)));
});

app.get('/api/patients', (req, res) => res.json({ items: db.listPatients() }));
app.get('/api/stats', (req, res) => res.json(db.stats()));
app.get('/api/settings', (req, res) => res.json(db.getSettings()));
app.put('/api/settings', (req, res) => res.json(db.saveSettings(req.body)));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route.' }));

// ---------------------------------------------------------------------------
// Frontend (built by Vite into /dist)
// ---------------------------------------------------------------------------

const FALLBACK_PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>RxVoice</title>
<style>body{font-family:system-ui,sans-serif;background:#f7f5f0;color:#1c2b2a;display:grid;place-items:center;min-height:100vh;margin:0}
main{max-width:34rem;padding:2rem}h1{color:#0f766e;margin:0 0 .5rem}code{background:#e7e3d9;padding:.15rem .4rem;border-radius:.3rem}</style>
</head><body><main><h1>RxVoice</h1>
<p>RxVoice API is running; frontend not built &mdash; run <code>npm run build</code>.</p>
<p>API health: <a href="/api/health">/api/health</a></p></main></body></html>`;

if (fs.existsSync(DIST_DIR)) app.use(express.static(DIST_DIR, { index: false, maxAge: '1h' }));

app.get('*', (req, res) => {
  if (fs.existsSync(INDEX_HTML)) return res.sendFile(INDEX_HTML);
  res.status(200).type('html').send(FALLBACK_PAGE);
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request is too large.' });
  console.error('[server]', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

function start() {
  try {
    const added = seedIfEmpty(db);
    if (added) console.log(`[seed] added ${added} demo prescriptions`);
  } catch (err) {
    console.warn('[seed] skipped:', err.message);
  }
  return app.listen(PORT, HOST, () => {
    console.log(`RxVoice is running on http://localhost:${PORT}`);
    console.log(`  storage: ${db.kind} (${db.DATA_DIR})`);
    console.log(`  parser:  ${aiKeySet() ? 'AI key found, AI-assisted parsing on' : 'AI key not set, using built-in parser'}`);
  });
}

if (require.main === module) start();

module.exports = { app, start };
