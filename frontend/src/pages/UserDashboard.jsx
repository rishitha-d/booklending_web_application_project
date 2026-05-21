import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import Layout from '../components/Layout';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export default function UserDashboard() {
  const { token } = useAuth();
  const [tab, setTab] = useState('catalog');
  const [books, setBooks] = useState([]);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);

  const loadBooks = useCallback(async () => {
    try {
      setBooks(await api.books(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  const loadHistory = useCallback(async () => {
    try {
      setHistory(await api.myBorrowings(token));
    } catch (e) {
      setError(e.message);
    }
  }, [token]);

  useEffect(() => {
    loadBooks();
    loadHistory();
  }, [loadBooks, loadHistory]);

  useSocket(loadBooks, loadHistory);

  const returnBook = async (id) => {
    setBusy(id);
    setError('');
    try {
      await api.returnBook(token, id);
      await Promise.all([loadBooks(), loadHistory()]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Layout title="New Cities Library" badge={<span className="live-badge">Live updates</span>}>
      <div className="tabs">
        <button type="button" className={`tab ${tab === 'catalog' ? 'active' : ''}`} onClick={() => setTab('catalog')}>
          Available books
        </button>
        <button type="button" className={`tab ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
          My borrow history
        </button>
      </div>

      {error && <p className="error-msg" style={{ marginBottom: '1rem' }}>{error}</p>}

      {tab === 'catalog' && (
        <div className="card table-wrap">
          <p className="view-only-note" style={{ marginBottom: '1rem' }}>
            Browse the catalog only. To borrow a book, visit the library desk — staff will assign it to your account.
          </p>
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Available</th>
              </tr>
            </thead>
            <tbody>
              {books.map((b) => (
                <tr key={b.id}>
                  <td>{b.title}</td>
                  <td>{b.author}</td>
                  <td>
                    <span
                      className={`availability-pill ${b.available_quantity < 1 ? 'out' : ''}`}
                    >
                      {b.available_quantity} / {b.total_quantity}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!books.length && <p className="empty">No books in catalog</p>}
        </div>
      )}

      {tab === 'history' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th>Borrowed</th>
                <th>Return by</th>
                <th>Returned</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>
                    <strong>{h.title}</strong>
                    <br />
                    <span style={{ color: 'var(--muted)', fontSize: '0.85rem' }}>{h.author}</span>
                  </td>
                  <td>{formatDate(h.borrowed_at)}</td>
                  <td>{formatDate(h.due_date)}</td>
                  <td>{formatDate(h.returned_at)}</td>
                  <td>
                    <span className={`status status-${h.status}`}>{h.status}</span>
                  </td>
                  <td>
                    {(h.status === 'active' || h.status === 'overdue') && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        disabled={busy === h.id}
                        onClick={() => returnBook(h.id)}
                      >
                        Return
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!history.length && <p className="empty">No borrow history yet</p>}
        </div>
      )}
    </Layout>
  );
}
