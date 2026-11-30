'use strict';
/**
 * Vercel entry point for the hosted demo. It runs the same Express app as the
 * Docker image, as a serverless function that answers every /api/* request.
 *
 * Vercel's file system is read-only except for /tmp, so the demo keeps its data
 * there. That data is temporary: it is re-seeded whenever a new instance starts.
 * The Docker setup is unchanged and keeps its data in a volume.
 */
process.env.DATA_DIR = process.env.DATA_DIR || '/tmp/rxvoice';

const { app } = require('../server/index.js');
const db = require('../server/db');
const { seedIfEmpty } = require('../server/seed');

try {
  seedIfEmpty(db);
} catch (err) {
  console.warn('[seed] skipped:', err.message);
}

module.exports = app;
