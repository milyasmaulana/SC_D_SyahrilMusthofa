import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { auth, signToken, wrap, HttpError } from '../middleware/auth.js';

const r = Router();

// FR-01: login (logout dilakukan di klien dengan menghapus token)
r.post('/login', wrap(async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) throw new HttpError(400, 'Username dan password wajib diisi.');
  const user = await User.findOne({ username: String(username).trim() });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new HttpError(401, 'Username atau password salah.');
  }
  res.json({ token: signToken(user), user: { id: user._id, nama: user.nama, role: user.role, username: user.username } });
}));

r.get('/me', auth(), wrap(async (req, res) => {
  const user = await User.findById(req.user.id).select('-password');
  if (!user) throw new HttpError(401, 'Pengguna tidak ditemukan.');
  res.json(user);
}));

export default r;
