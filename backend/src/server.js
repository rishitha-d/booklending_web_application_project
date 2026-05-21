import http from 'http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { createListenClient } from './db/listen.js';
import authRoutes from './routes/auth.js';
import booksRoutes from './routes/books.js';
import borrowingsRoutes from './routes/borrowings.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CORS_ORIGIN || 'http://localhost:5173', methods: ['GET', 'POST'] },
});

app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/books', booksRoutes);
app.use('/api/borrowings', borrowingsRoutes);
app.use('/api/admin', adminRoutes);

/** PostgreSQL LISTEN → Socket.io: live updates when DB changes (including direct SQL in pgAdmin) */
async function setupPgListen() {
  const client = createListenClient();
  await client.connect();
  await client.query('LISTEN books_changed');
  await client.query('LISTEN borrowings_changed');
  await client.query('LISTEN users_changed');

  client.on('notification', (msg) => {
    try {
      const payload = JSON.parse(msg.payload);
      io.emit(msg.channel, payload);
    } catch (e) {
      console.error('Invalid NOTIFY payload', e);
    }
  });

  client.on('error', (err) => {
    console.error('LISTEN client error', err);
  });

  console.log('PostgreSQL LISTEN active: books_changed, borrowings_changed, users_changed');
}

io.on('connection', (socket) => {
  socket.emit('connected', { message: 'Real-time updates enabled' });
});

const PORT = process.env.PORT || 5000;

setupPgListen()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start LISTEN client. Check DATABASE_URL.', err);
    process.exit(1);
  });
