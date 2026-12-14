'use strict';
/* db.js — 极简 JSON 文件持久化（零依赖） */
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function defaultDb() { return { users: [], orders: [] }; }

function ensureDir() { try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) {} }

function readDb() {
  ensureDir();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return defaultDb();
    if (!Array.isArray(d.users)) d.users = [];
    if (!Array.isArray(d.orders)) d.orders = [];
    return d;
  } catch (e) {
    return defaultDb();
  }
}

function writeDb(d) {
  ensureDir();
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(d, null, 2));
  fs.renameSync(tmp, DB_FILE);
}

module.exports = { readDb, writeDb, DB_FILE };
