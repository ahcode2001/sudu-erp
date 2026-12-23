const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const env = require('../config/env');

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

function getLocalIsoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

function wrapDatabase(db, dbPath) {
  const isMemory = dbPath === ':memory:';
  const resolvedPath = isMemory ? null : path.resolve(dbPath);

  function persist() {
    if (isMemory) return;
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    const tempPath = `${resolvedPath}.tmp`;
    fs.writeFileSync(tempPath, Buffer.from(db.export()));
    fs.renameSync(tempPath, resolvedPath);
  }

  function all(sql, params = []) {
    const stmt = db.prepare(sql);
    try {
      if (params.length > 0) stmt.bind(params);
      const rows = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject());
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  function get(sql, params = []) {
    const stmt = db.prepare(sql);
    try {
      if (params.length > 0) stmt.bind(params);
      return stmt.step() ? stmt.getAsObject() : null;
    } finally {
      stmt.free();
    }
  }

  function run(sql, params = []) {
    db.run(sql, params);
    return db.getRowsModified();
  }

  function close() {
    persist();
    db.close();
  }

  return { raw: db, all, get, run, persist, close };
}

function seedIfEmpty(database) {
  const row = database.get('SELECT COUNT(*) AS count FROM production_orders');
  if (row && row.count > 0) return;

  const year = new Date().getFullYear();
  const sampleOrders = [
    { orderId: `PO-${year}-1001`, productName: 'CNC Aluminum Housing A7', quantity: 450, status: 'In Progress', offset: 2 },
    { orderId: `PO-${year}-1002`, productName: 'Brushless Motor Stator V4', quantity: 1200, status: 'Pending', offset: 4 },
    { orderId: `PO-${year}-1003`, productName: 'Hydraulic Valve Manifold', quantity: 180, status: 'Pending', offset: 7 },
    { orderId: `PO-${year}-1004`, productName: 'IoT Sensor PCB Assembly', quantity: 2500, status: 'In Progress', offset: 10 },
    { orderId: `PO-${year}-1005`, productName: 'Optical Encoder Disk Rev C', quantity: 95, status: 'Completed', offset: -2 },
    { orderId: `PO-${year}-1006`, productName: 'Servo Actuator Bracket', quantity: 320, status: 'Pending', offset: -1 },
  ];

  database.raw.run('BEGIN TRANSACTION');
  try {
    sampleOrders.forEach((item, index) => {
      const createdAt = new Date(Date.now() - (sampleOrders.length - index) * 3600 * 1000).toISOString();
      database.run(
        `INSERT INTO production_orders (
          order_id, product_name, quantity, status, due_date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.orderId, item.productName, item.quantity, item.status, getLocalIsoDate(item.offset), createdAt, createdAt]
      );
    });
    database.raw.run('COMMIT');
    database.persist();
  } catch (err) {
    database.raw.run('ROLLBACK');
    throw err;
  }
}

async function createDatabase(dbPath = env.dbPath, { seed = true } = {}) {
  const SQL = await initSqlJs();
  const isMemory = dbPath === ':memory:';
  const resolvedPath = isMemory ? null : path.resolve(dbPath);

  const fileBuffer = !isMemory && fs.existsSync(resolvedPath)
    ? fs.readFileSync(resolvedPath)
    : undefined;

  const db = new SQL.Database(fileBuffer);
  const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
  db.exec(schemaSql);

  const database = wrapDatabase(db, dbPath);
  if (seed) {
    seedIfEmpty(database);
  } else {
    database.persist();
  }

  return database;
}

module.exports = { createDatabase, getLocalIsoDate };