import { Router } from 'express';
import { Product, Supplier, Purchase, Sale, Order, StockHistory } from '../models/index.js';
import { auth, wrap, HttpError } from '../middleware/auth.js';

const r = Router();

// ---------- Produk (FR-02) ----------
r.get('/products', auth('Admin', 'Pemilik'), wrap(async (req, res) => {
  const q = req.query.q ? { $or: [{ nama: new RegExp(req.query.q, 'i') }, { kode: new RegExp(req.query.q, 'i') }] } : {};
  res.json(await Product.find(q).sort({ nama: 1 }));
}));

r.post('/products', auth('Admin'), wrap(async (req, res) => {
  const { kode, nama, jenis, harga, satuan, stok, stokMinimum } = req.body;
  if (!kode || !nama || harga === undefined || harga === '') throw new HttpError(400, 'Kode, nama, dan harga wajib diisi.');
  if (await Product.exists({ kode: String(kode).toUpperCase() })) throw new HttpError(400, 'Kode produk sudah digunakan.');
  const p = await Product.create({ kode, nama, jenis, harga, satuan, stok: Math.max(0, Number(stok) || 0), stokMinimum });
  res.status(201).json(p);
}));

r.put('/products/:id', auth('Admin'), wrap(async (req, res) => {
  // Stok tidak diubah dari sini; gunakan penyesuaian stok agar tercatat di riwayat.
  const { kode, nama, jenis, harga, satuan, stokMinimum } = req.body;
  const dup = await Product.exists({ kode: String(kode).toUpperCase(), _id: { $ne: req.params.id } });
  if (dup) throw new HttpError(400, 'Kode produk sudah digunakan.');
  const p = await Product.findByIdAndUpdate(req.params.id, { kode, nama, jenis, harga, satuan, stokMinimum }, { new: true, runValidators: true });
  if (!p) throw new HttpError(404, 'Produk tidak ditemukan.');
  res.json(p);
}));

r.delete('/products/:id', auth('Admin'), wrap(async (req, res) => {
  const id = req.params.id;
  const used = (await Purchase.exists({ 'items.product': id })) || (await Sale.exists({ 'items.product': id }))
    || (await Order.exists({ 'items.product': id })) || (await StockHistory.exists({ product: id }));
  if (used) throw new HttpError(400, 'Produk tidak dapat dihapus karena sudah terikat riwayat transaksi.');
  await Product.findByIdAndDelete(id);
  res.json({ message: 'Produk dihapus.' });
}));

// ---------- Pemasok (FR-03) ----------
r.get('/suppliers', auth('Admin', 'Pemilik'), wrap(async (req, res) => res.json(await Supplier.find().sort({ nama: 1 }))));

r.post('/suppliers', auth('Admin'), wrap(async (req, res) => {
  if (!req.body.nama) throw new HttpError(400, 'Nama pemasok wajib diisi.');
  res.status(201).json(await Supplier.create(req.body));
}));

r.put('/suppliers/:id', auth('Admin'), wrap(async (req, res) => {
  const s = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!s) throw new HttpError(404, 'Pemasok tidak ditemukan.');
  res.json(s);
}));

r.delete('/suppliers/:id', auth('Admin'), wrap(async (req, res) => {
  if (await Purchase.exists({ supplier: req.params.id })) throw new HttpError(400, 'Pemasok tidak dapat dihapus karena sudah memiliki transaksi pembelian.');
  await Supplier.findByIdAndDelete(req.params.id);
  res.json({ message: 'Pemasok dihapus.' });
}));

// ---------- Penyesuaian stok / stok opname (FR-04) ----------
r.post('/stock/adjust', auth('Admin'), wrap(async (req, res) => {
  const { productId, stokBaru, catatan } = req.body;
  const baru = Number(stokBaru);
  if (!productId || Number.isNaN(baru)) throw new HttpError(400, 'Produk dan jumlah stok baru wajib diisi.');
  if (baru < 0) throw new HttpError(400, 'Stok tidak boleh bernilai negatif.');
  const p = await Product.findById(productId);
  if (!p) throw new HttpError(404, 'Produk tidak ditemukan.');
  const sebelum = p.stok;
  p.stok = baru;
  await p.save();
  await StockHistory.create({
    product: p._id, kode: p.kode, nama: p.nama, jenis: 'Penyesuaian', perubahan: baru - sebelum,
    stokSebelum: sebelum, stokSesudah: baru, referensi: 'Stok Opname', catatan, createdBy: req.user.id,
  });
  res.json(p);
}));

export default r;
