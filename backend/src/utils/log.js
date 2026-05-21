import pool from '../db/pool.js';

export async function logActivity(userId, action, details = {}) {
  await pool.query(
    `INSERT INTO activity_log (user_id, action, details) VALUES ($1, $2, $3)`,
    [userId, action, JSON.stringify(details)]
  );
}
