import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import pool from '../db/pool.js';

dotenv.config();

const books = [
  ['The Great Gatsby', 'F. Scott Fitzgerald', '9780743273565', 5],
  ['To Kill a Mockingbird', 'Harper Lee', '9780061120084', 3],
  ['1984', 'George Orwell', '9780451524935', 4],
  ['Pride and Prejudice', 'Jane Austen', '9780141439518', 2],
];

async function seed() {
  const hash = await bcrypt.hash('password123', 10);

  await pool.query(
    `INSERT INTO users (email, password_hash, full_name, role) VALUES
     ($1, $2, 'Library Admin', 'admin'),
     ($3, $2, 'Jane Reader', 'user')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    ['admin@library.com', hash, 'user@library.com']
  );

  for (const [title, author, isbn, qty] of books) {
    await pool.query(
      `INSERT INTO books (title, author, isbn, total_quantity, available_quantity)
       VALUES ($1, $2, $3, $4, $4)
       ON CONFLICT (isbn) DO NOTHING`,
      [title, author, isbn, qty]
    );
  }

  console.log('Seed complete.');
  console.log('  admin@library.com / password123 (admin)');
  console.log('  user@library.com  / password123 (user)');
  await pool.end();
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
