const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const migrationPath = path.join(
  __dirname,
  '..',
  '..',
  'db',
  'migrations',
  '001_series_and_watchlist.sql'
);

const runMigration = async () => {
  let client;

  try {
    const migration = fs.readFileSync(migrationPath, 'utf8');
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query(migration);
    await client.query('COMMIT');
    console.log('Database migration applied successfully.');
  } catch (err) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Database rollback failed:', rollbackError);
      }
    }
    console.error('Database migration failed:', err);
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
};

runMigration();
