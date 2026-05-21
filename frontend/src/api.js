const API = '/api';

function headers(token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function request(path, options = {}) {
  const res = await fetch(`${API}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const api = {
  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password }),
    }),
  register: (email, password, fullName) =>
    request('/auth/register', {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password, fullName }),
    }),
  me: (token) => request('/auth/me', { headers: headers(token) }),
  books: (token) => request('/books', { headers: headers(token) }),
  createBook: (token, body) =>
    request('/books', { method: 'POST', headers: headers(token), body: JSON.stringify(body) }),
  updateBook: (token, id, body) =>
    request(`/books/${id}`, { method: 'PUT', headers: headers(token), body: JSON.stringify(body) }),
  deleteBook: (token, id) =>
    request(`/books/${id}`, { method: 'DELETE', headers: headers(token) }),
  myBorrowings: (token) => request('/borrowings/my', { headers: headers(token) }),
  allBorrowings: (token) => request('/borrowings/all', { headers: headers(token) }),
  borrow: (token, bookId) =>
    request('/borrowings/borrow', {
      method: 'POST',
      headers: headers(token),
      body: JSON.stringify({ bookId }),
    }),
  returnBook: (token, borrowingId) =>
    request(`/borrowings/return/${borrowingId}`, { method: 'POST', headers: headers(token) }),
  users: (token) => request('/admin/users', { headers: headers(token) }),
  logs: (token) => request('/admin/logs', { headers: headers(token) }),
};
