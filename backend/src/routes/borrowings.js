import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { logActivity } from '../utils/log.js';

const router = Router();
const BORROW_DAYS = () => parseInt(process.env.BORROW_DAYS || '14', 10);

async function refreshOverdue() {
  await pool.query(
    `UPDATE borrowings SET status = 'overdue'
     WHERE status = 'active' AND due_date < CURRENT_DATE AND returned_at IS NULL`
  );
}

router.get('/my', authenticate, async (req, res) => {
  try {
    await refreshOverdue();
    const { rows } = await pool.query(
      `SELECT b.id, b.borrowed_at, b.due_date, b.returned_at, b.status,
              bk.id AS book_id, bk.title, bk.author, bk.isbn
       FROM borrowings b
       JOIN books bk ON bk.id = b.book_id
       WHERE b.user_id = $1
       ORDER BY b.borrowed_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch borrow history' });
  }
});

router.get('/all', authenticate, requireAdmin, async (_req, res) => {
  try {
    await refreshOverdue();
    const { rows } = await pool.query(
      `SELECT br.id, br.borrowed_at, br.due_date, br.returned_at, br.status,
              u.id AS user_id, u.full_name, u.email,
              bk.id AS book_id, bk.title, bk.author
       FROM borrowings br
       JOIN users u ON u.id = br.user_id
       JOIN books bk ON bk.id = br.book_id
       ORDER BY br.borrowed_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch borrowings' });
  }
});

router.post('/borrow', authenticate, async (req, res) => {
  if (req.user.role === 'admin') {
    return res.status(400).json({ error: 'Admins cannot borrow books in this demo' });
  }
  const { bookId } = req.body;
  if (!bookId) return res.status(400).json({ error: 'bookId required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const bookRes = await client.query(
      'SELECT id, title, available_quantity FROM books WHERE id = $1 FOR UPDATE',
      [bookId]
    );
    const book = bookRes.rows[0];
    if (!book) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Book not found' });
    }
    if (book.available_quantity < 1) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'No copies available' });
    }

    const existing = await client.query(
      `SELECT 1 FROM borrowings WHERE user_id = $1 AND book_id = $2 AND status IN ('active', 'overdue')`,
      [req.user.id, bookId]
    );
    if (existing.rows.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'You already have an active loan for this book' });
    }

    const days = BORROW_DAYS();
    const { rows } = await client.query(
      `INSERT INTO borrowings (user_id, book_id, due_date)
       VALUES ($1, $2, CURRENT_DATE + $3::INTEGER)
       RETURNING *`,
      [req.user.id, bookId, days]
    );

    await client.query(
      'UPDATE books SET available_quantity = available_quantity - 1 WHERE id = $1',
      [bookId]
    );

    await client.query('COMMIT');
    await logActivity(req.user.id, 'book_borrowed', { bookId, borrowingId: rows[0].id });
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Borrow failed' });
  } finally {
    client.release();
  }
});

router.post('/return/:id', authenticate, async (req, res) => {
  const borrowingId = req.params.id;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const brRes = await client.query(
      `SELECT * FROM borrowings WHERE id = $1 FOR UPDATE`,
      [borrowingId]
    );
    const br = brRes.rows[0];
    if (!br) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Borrowing not found' });
    }
    if (req.user.role !== 'admin' && br.user_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Not your borrowing' });
    }
    if (br.status === 'returned') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Already returned' });
    }

    const { rows } = await client.query(
      `UPDATE borrowings SET returned_at = NOW(), status = 'returned' WHERE id = $1 RETURNING *`,
      [borrowingId]
    );
    await client.query(
      'UPDATE books SET available_quantity = available_quantity + 1 WHERE id = $1',
      [br.book_id]
    );
    await client.query('COMMIT');
    await logActivity(req.user.id, 'book_returned', { borrowingId, bookId: br.book_id });
    res.json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Return failed' });
  } finally {
    client.release();
  }
});

export default router;
