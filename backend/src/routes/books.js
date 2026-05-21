import { Router } from 'express';
import pool from '../db/pool.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { logActivity } from '../utils/log.js';

const router = Router();

router.get('/', authenticate, async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, title, author, isbn, total_quantity, available_quantity, created_at, updated_at
       FROM books ORDER BY title`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch books' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM books WHERE id = $1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Book not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch book' });
  }
});

router.post('/', authenticate, requireAdmin, async (req, res) => {
  const { title, author, isbn, totalQuantity } = req.body;
  if (!title || !author) {
    return res.status(400).json({ error: 'Title and author required' });
  }
  const total = Math.max(0, parseInt(totalQuantity, 10) || 1);
  try {
    const { rows } = await pool.query(
      `INSERT INTO books (title, author, isbn, total_quantity, available_quantity)
       VALUES ($1, $2, $3, $4, $4)
       RETURNING *`,
      [title.trim(), author.trim(), isbn?.trim() || null, total]
    );
    await logActivity(req.user.id, 'book_created', { bookId: rows[0].id, title });
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'ISBN already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to create book' });
  }
});

router.put('/:id', authenticate, requireAdmin, async (req, res) => {
  const { title, author, isbn, totalQuantity, availableQuantity } = req.body;
  try {
    const current = await pool.query('SELECT * FROM books WHERE id = $1', [req.params.id]);
    if (!current.rows[0]) return res.status(404).json({ error: 'Book not found' });

    const book = current.rows[0];
    const newTotal = totalQuantity !== undefined ? Math.max(0, parseInt(totalQuantity, 10)) : book.total_quantity;
    let newAvailable =
      availableQuantity !== undefined ? Math.max(0, parseInt(availableQuantity, 10)) : book.available_quantity;

    if (newAvailable > newTotal) {
      return res.status(400).json({ error: 'Available quantity cannot exceed total' });
    }

    const { rows } = await pool.query(
      `UPDATE books SET
         title = COALESCE($1, title),
         author = COALESCE($2, author),
         isbn = COALESCE($3, isbn),
         total_quantity = $4,
         available_quantity = $5
       WHERE id = $6
       RETURNING *`,
      [
        title?.trim() ?? book.title,
        author?.trim() ?? book.author,
        isbn !== undefined ? (isbn?.trim() || null) : book.isbn,
        newTotal,
        newAvailable,
        req.params.id,
      ]
    );
    await logActivity(req.user.id, 'book_updated', { bookId: rows[0].id });
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'ISBN already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to update book' });
  }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res) => {
  try {
    const active = await pool.query(
      `SELECT 1 FROM borrowings WHERE book_id = $1 AND status IN ('active', 'overdue') LIMIT 1`,
      [req.params.id]
    );
    if (active.rows.length) {
      return res.status(400).json({ error: 'Cannot delete book with active borrowings' });
    }
    const { rows } = await pool.query('DELETE FROM books WHERE id = $1 RETURNING id, title', [
      req.params.id,
    ]);
    if (!rows[0]) return res.status(404).json({ error: 'Book not found' });
    await logActivity(req.user.id, 'book_deleted', { bookId: rows[0].id, title: rows[0].title });
    res.json({ message: 'Book deleted', id: rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete book' });
  }
});

export default router;
