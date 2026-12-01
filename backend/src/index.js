import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import master from './routes/master.js';
import transactions from './routes/transactions.js';
import reports from './routes/reports.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api', master);
app.use('/api', transactions);
app.use('/api', reports);

app.use('/api', (_req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.code === 11000) return res.status(400).json({ message: 'Data duplikat, nilai sudah digunakan.' });
  if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ message: err.status ? err.message : 'Terjadi kesalahan pada server.' });
});

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET) { console.error('JWT_SECRET belum diatur di .env'); process.exit(1); }

mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pd_hikmah')
  .then(() => app.listen(PORT, () => console.log(`Server berjalan di http://localhost:${PORT}`)))
  .catch((e) => { console.error('Gagal terhubung ke MongoDB:', e.message); process.exit(1); });
