const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const TABLES = [
  'settings',
  'users',
  'categories',
  'products',
  'shopping_lists',
  'shopping_list_items',
  'orders',
  'order_items',
  'agent_purchase_submissions',
  'substitutions',
  'order_status_history',
  'notifications',
  'whatsapp_logs',
  'activity_logs',
  'contact_messages',
];

function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  const s = String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${s}'`;
}

async function run() {
  await db.connectDb();

  const lines = [
    '-- ============================================================',
    '-- NEWHIGHLAND SERVICE & TRADING — MySQL Data Export',
    `-- Generated: ${new Date().toISOString()}`,
    '-- ============================================================',
    '',
    'USE newhighland_db;',
    'SET NAMES utf8mb4;',
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
  ];

  const counts = {};
  for (const table of TABLES) {
    const rows = await db.query(`SELECT * FROM ${table}`);
    counts[table] = rows.length;
    lines.push(`-- Table: ${table} (${rows.length} rows)`);
    lines.push(`TRUNCATE TABLE \`${table}\`;`);
    if (rows.length > 0) {
      const cols = Object.keys(rows[0]);
      const colList = cols.map((c) => `\`${c}\``).join(', ');
      for (const row of rows) {
        const vals = cols.map((c) => sqlVal(row[c])).join(', ');
        lines.push(`INSERT INTO \`${table}\` (${colList}) VALUES (${vals});`);
      }
    }
    lines.push('');
  }

  lines.push('SET FOREIGN_KEY_CHECKS = 1;');
  lines.push('');

  const seedSql = lines.join('\n');
  const seedPath = path.resolve(__dirname, '../../database/seed.sql');
  fs.writeFileSync(seedPath, seedSql, 'utf8');

  const schemaSql = fs.readFileSync(path.resolve(__dirname, '../../database/schema.sql'), 'utf8');
  const fullPath = path.resolve(__dirname, '../../database/newhighland_full_mysql.sql');
  fs.writeFileSync(fullPath, `${schemaSql}\n\n${seedSql}`, 'utf8');

  console.log('Exported row counts:', JSON.stringify(counts, null, 2));
  console.log('Created:', seedPath, `(${fs.statSync(seedPath).size} bytes)`);
  console.log('Created:', fullPath, `(${fs.statSync(fullPath).size} bytes)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
