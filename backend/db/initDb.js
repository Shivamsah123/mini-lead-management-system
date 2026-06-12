const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const { Pool } = require('pg');

async function initializeDatabase() {
  // Step 1: Connect to default 'postgres' database to create our target database if it doesn't exist
  const adminPool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres', // connect to default postgres db first
    password: process.env.DB_PASSWORD || 'manager',
    port: parseInt(process.env.DB_PORT || '5432', 10),
  });

  try {
    console.log('Checking if database "lead_management" exists...');
    const dbName = process.env.DB_DATABASE || 'lead_management';

    // Check if database exists
    const checkResult = await adminPool.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName]
    );

    if (checkResult.rows.length === 0) {
      console.log(`Database "${dbName}" not found. Creating it...`);
      await adminPool.query(`CREATE DATABASE ${dbName}`);
      console.log(`Database "${dbName}" created successfully!`);
    } else {
      console.log(`Database "${dbName}" already exists. Skipping creation.`);
    }
  } catch (err) {
    console.error('Error checking/creating database:', err.message);
    throw err;
  } finally {
    await adminPool.end();
  }

  // Step 2: Connect to target database and run schema + seed
  const appPool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_DATABASE || 'lead_management',
    password: process.env.DB_PASSWORD || 'manager',
    port: parseInt(process.env.DB_PORT || '5432', 10),
  });

  try {
    console.log('\nConnecting to lead_management database...');

    // Read and execute schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log('Executing schema (creating tables, indexes)...');
    await appPool.query(schemaSql);
    console.log('✓ Schema executed successfully.');

    // Read and execute seed.sql
    const seedPath = path.join(__dirname, 'seed.sql');
    const seedSql = fs.readFileSync(seedPath, 'utf8');
    console.log('Executing seed data (inserting test users and leads)...');
    await appPool.query(seedSql);
    console.log('✓ Seed data inserted successfully.');

    console.log('\n✅ Database initialization completed successfully!');
    console.log('\n--- Test Credentials ---');
    console.log('Manager  : manager@leadsys.com  / password123');
    console.log('Agent 1  : alice@leadsys.com    / password123');
    console.log('Agent 2  : bob@leadsys.com      / password123');
    console.log('Admin    : admin@leadsys.com    / password123');
    console.log('------------------------\n');
  } catch (error) {
    console.error('Error initializing database:', error.message);
    throw error;
  } finally {
    await appPool.end();
  }
}

// Run if called directly
if (require.main === module) {
  initializeDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = initializeDatabase;
