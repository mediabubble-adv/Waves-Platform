import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import mysql from 'mysql2/promise';
import { createMysqlReservations } from '../../server/booking/mysql-reservations.mjs';

// Shared helper for integration tests. Each call gets its own database, which is dropped afterwards.
// Connection values come from the environment, with local defaults for the disposable test container.
export const connection = {
  host: process.env.BOOKING_TEST_MYSQL_HOST ?? '127.0.0.1',
  port: Number(process.env.BOOKING_TEST_MYSQL_PORT ?? 33306),
  user: process.env.BOOKING_TEST_MYSQL_USER ?? 'root',
  password: process.env.BOOKING_TEST_MYSQL_PASSWORD ?? 'test-only-root',
  timezone: 'Z',
  multipleStatements: true,
};

export async function withDatabase(run) {
  const database = `waves_booking_test_${randomUUID().replaceAll('-', '').slice(0, 16)}`;
  const admin = await mysql.createConnection(connection);
  await admin.query(`CREATE DATABASE \`${database}\``);
  const pool = mysql.createPool({ ...connection, database, connectionLimit: 4 });
  try {
    const schema = await readFile(new URL('../../server/booking/schema.sql', import.meta.url), 'utf8');
    await pool.query(schema);
    await run({ reservations: createMysqlReservations({ pool }), pool, database });
  } finally {
    await pool.end();
    await admin.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await admin.end();
  }
}
