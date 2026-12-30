const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const initSqlJs = require('sql.js');
const env = require('./env');

let activeClient = null; // 'mysql' | 'sqlite'
let mysqlPool = null;
let sqliteDb = null;

function persistSqlite() {
  if (!sqliteDb) return;
  const dir = path.dirname(env.SQLITE_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const data = sqliteDb.export();
  const buffer = Buffer.from(data);
  const tmpFile = `${env.SQLITE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, buffer);
  fs.renameSync(tmpFile, env.SQLITE_FILE);
}

async function tryInitMysql() {
  const pool = mysql.createPool({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
  });
  const conn = await pool.getConnection();
  conn.release();
  mysqlPool = pool;
  activeClient = 'mysql';
  console.log(`[DB] Connected to MySQL (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
}

async function initSqlite() {
  const SQL = await initSqlJs();
  if (fs.existsSync(env.SQLITE_FILE)) {
    const fileBuffer = fs.readFileSync(env.SQLITE_FILE);
    sqliteDb = new SQL.Database(fileBuffer);
  } else {
    sqliteDb = new SQL.Database();
  }
  sqliteDb.run('PRAGMA foreign_keys = ON;');
  activeClient = 'sqlite';
  console.log(`[DB] Using persistent SQLite database at ${env.SQLITE_FILE}`);
  console.log('[DB] Tip: Set DB_CLIENT=mysql in backend/.env and import backend/database/schema.sql to use MySQL.');
}

async function connectDb() {
  if (activeClient) return activeClient;

  if (env.DB_CLIENT === 'mysql') {
    await tryInitMysql();
    return activeClient;
  }
  if (env.DB_CLIENT === 'sqlite') {
    await initSqlite();
    return activeClient;
  }

  // auto mode
  try {
    await tryInitMysql();
  } catch (err) {
    console.warn(`[DB] MySQL unavailable (${err.code || err.message}), falling back to local SQLite.`);
    await initSqlite();
  }
  return activeClient;
}

function getClient() {
  return activeClient;
}

function normalizeParams(params) {
  return (params || []).map((v) => {
    if (v === undefined) return null;
    if (typeof v === 'boolean') return v ? 1 : 0;
    return v;
  });
}

async function query(sql, params = []) {
  const safeParams = normalizeParams(params);
  if (activeClient === 'mysql') {
    const [rows] = await mysqlPool.execute(sql, safeParams);
    return rows;
  }

  const stmt = sqliteDb.prepare(sql);
  try {
    stmt.bind(safeParams);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

async function execute(sql, params = []) {
  const safeParams = normalizeParams(params);
  if (activeClient === 'mysql') {
    const [result] = await mysqlPool.execute(sql, safeParams);
    return {
      insertId: result.insertId,
      affectedRows: result.affectedRows,
    };
  }

  sqliteDb.run(sql, safeParams);
  const lastRow = sqliteDb.exec('SELECT last_insert_rowid() AS id, changes() AS ch;');
  const insertId = lastRow[0]?.values?.[0]?.[0] || 0;
  const affectedRows = lastRow[0]?.values?.[0]?.[1] || 0;
  persistSqlite();
  return { insertId, affectedRows };
}

async function execRaw(sql) {
  if (activeClient === 'mysql') {
    const statements = sql
      .split(';')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const stmt of statements) {
      await mysqlPool.query(stmt);
    }
    return;
  }
  sqliteDb.exec(sql);
  persistSqlite();
}

module.exports = {
  connectDb,
  getClient,
  query,
  queryOne,
  execute,
  execRaw,
  persistSqlite,
};
