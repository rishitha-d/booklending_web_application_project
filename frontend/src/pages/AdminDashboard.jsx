import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import Layout from '../components/Layout';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

const emptyBook = { title: '', author: '', isbn: '', totalQuantity: 1, availableQuantity: 1 };

export default function AdminDashboard() {
  const { token } = useAuth();
  const [tab, setTab] = useState('books');
  const [books, setBooks] = useState([]);
  const [borrowings, setBorrowings] = useState([]);
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState(emptyBook);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  const loadBooks = useCallback(async () => {
    try {
      setBooks(await api.books(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  const loadBorrowings = useCallback(async () => {
    try {
      setBorrowings(await api.allBorrowings(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await api.users(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  const loadLogs = useCallback(async () => {
    try {
      setLogs(await api.logs(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  useEffect(() => {
    loadBooks();
    loadBorrowings();
    loadUsers();
    loadLogs();
  }, [loadBooks, loadBorrowings, loadUsers, loadLogs]);

  const onDbBooksChange = useCallback(() => {
    loadBooks();
    loadBorrowings();
  }, [loadBooks, loadBorrowings]);

  const onDbBorrowingsChange = useCallback(() => {
    loadBorrowings();
    loadUsers();
  }, [loadBorrowings, loadUsers]);

  useSocket(onDbBooksChange, onDbBorrowingsChange);

  const saveBook = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = {
        title: form.title,
        author: form.author,
        isbn: form.isbn || undefined,
        totalQuantity: parseInt(form.totalQuantity, 10),
        availableQuantity: parseInt(form.availableQuantity, 10),
      };
      if (editingId) {
        await api.updateBook(token, editingId, body);
      } else {
        await api.createBook(token, body);
      }
      setForm(emptyBook);
      setEditingId(null);
      await loadBooks();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (b) => {
    setEditingId(b.id);
    setForm({
      title: b.title,
      author: b.author,
      isbn: b.isbn || '',
      totalQuantity: b.total_quantity,
      availableQuantity: b.available_quantity,
    });
  };

  const removeBook = async (id) => {
    if (!confirm('Delete this book?')) return;
    setError('');
    try {
      await api.deleteBook(token, id);
      await loadBooks();
    } catch (err) {
      setError(err.message);
    }
  };

  const markReturned = async (id) => {
    setError('');
    try {
      await api.returnBook(token, id);
      await Promise.all([loadBorrowings(), loadBooks()]);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Layout title="New Cities — Admin" badge={<span className="live-badge">Live updates</span>}>
      <div className="tabs">
        {['books', 'borrowings', 'users', 'logs'].map((t) => (
          <button key={t} type="button" className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
            {t === 'books' && 'Books'}
            {t === 'borrowings' && 'Borrowings'}
            {t === 'users' && 'Users'}
            {t === 'logs' && 'Activity log'}
          </button>
        ))}
      </div>

      {error && <p className="error-msg" style={{ marginBottom: '1rem' }}>{error}</p>}

      {tab === 'books' && (
        <>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>{editingId ? 'Edit book' : 'Add book'}</h2>
            <form onSubmit={saveBook} className="form-grid form-grid-2">
              <div>
                <label className="label">Title</label>
                <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div>
                <label className="label">Author</label>
                <input className="input" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} required />
              </div>
              <div>
                <label className="label">ISBN</label>
                <input className="input" value={form.isbn} onChange={(e) => setForm({ ...form, isbn: e.target.value })} />
              </div>
              <div>
                <label className="label">Total copies</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={form.totalQuantity}
                  onChange={(e) => setForm({ ...form, totalQuantity: e.target.value })}
                  required
                />
              </div>
              {editingId && (
                <div>
                  <label className="label">Available copies</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={form.availableQuantity}
                    onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                    required
                  />
                </div>
              )}
              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update' : 'Add book'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyBook);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Author</th>
                  <th>ISBN</th>
                  <th>Available / Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {books.map((b) => (
                  <tr key={b.id}>
                    <td>{b.title}</td>
                    <td>{b.author}</td>
                    <td>{b.isbn || '—'}</td>
                    <td>
                      {b.available_quantity} / {b.total_quantity}
                    </td>
                    <td style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-ghost" onClick={() => startEdit(b)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => removeBook(b.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'borrowings' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Due</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {borrowings.map((br) => (
                <tr key={br.id}>
                  <td>
                    {br.full_name}
                    <br />
                    <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{br.email}</span>
                  </td>
                  <td>{br.title}</td>
                  <td>{formatDate(br.borrowed_at)}</td>
                  <td>{formatDate(br.due_date)}</td>
                  <td>
                    <span className={`status status-${br.status}`}>{br.status}</span>
                  </td>
                  <td>
                    {(br.status === 'active' || br.status === 'overdue') && (
                      <button type="button" className="btn btn-ghost" onClick={() => markReturned(br.id)}>
                        Mark returned
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!borrowings.length && <p className="empty">No borrowings yet</p>}
        </div>
      )}

      {tab === 'users' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Active loans</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.active_loans}</td>
                  <td>{formatDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'logs' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td>{new Date(l.created_at).toLocaleString()}</td>
                  <td>{l.full_name || '—'}</td>
                  <td>{l.action}</td>
                  <td style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                    {l.details ? JSON.stringify(l.details) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
