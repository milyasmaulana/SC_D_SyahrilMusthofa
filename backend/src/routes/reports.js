import { Router } from 'express';
import { Purchase, Sale, Product, StockHistory } from '../models/index.js';
import { auth, wrap } from '../middleware/auth.js';

const r = Router();
const owner = auth('Pemilik', 'Admin'); // Pemilik utama; Admin boleh membantu melihat

function range(q) {
  const f = {};
  if (q.from) f.$gte = new Date(`${q.from}T00:00:00`);
  if (q.to) f.$lte = new Date(`${q.to}T23:59:59.999`);
  return Object.keys(f).length ? { createdAt: f } : {};
}

// FR-12: laporan per periode
r.get('/reports/sales', owner, wrap(async (req, res) => {
  const rows = await Sale.find(range(req.query)).sort({ createdAt: 1 });
  res.json({ rows, total: rows.reduce((s, x) => s + x.total, 0), jumlah: rows.length });
}));

r.get('/reports/purchases', owner, wrap(async (req, res) => {
  const rows = await Purchase.find(range(req.query)).sort({ createdAt: 1 });
  res.json({ rows, total: rows.reduce((s, x) => s + x.total, 0), jumlah: rows.length });
}));

r.get('/reports/stock', owner, wrap(async (req, res) => {
  const rows = await Product.find().sort({ nama: 1 });
  res.json({ rows, nilai: rows.reduce((s, p) => s + p.stok * p.harga, 0) });
}));

// FR-13: peringatan stok menipis
r.get('/alerts/low-stock', owner, wrap(async (req, res) => {
  res.json(await Product.find({ $expr: { $lte: ['$stok', '$stokMinimum'] } }).sort({ stok: 1 }));
}));

// FR-14: riwayat transaksi & mutasi stok (kronologis)
r.get('/history/:type', owner, wrap(async (req, res) => {
  const { type } = req.params;
  const model = { sales: Sale, purchases: Purchase, stock: StockHistory }[type];
  if (!model) return res.status(404).json({ message: 'Jenis riwayat tidak dikenal.' });
  res.json(await model.find(range(req.query)).sort({ createdAt: -1 }).limit(500));
}));

// Ringkasan dashboard
r.get('/dashboard', owner, wrap(async (req, res) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const month = new Date(start.getFullYear(), start.getMonth(), 1);
  const sum = async (Model, from) => {
    const a = await Model.aggregate([{ $match: { createdAt: { $gte: from } } }, { $group: { _id: null, total: { $sum: '$total' }, n: { $sum: 1 } } }]);
    return { total: a[0]?.total || 0, jumlah: a[0]?.n || 0 };
  };
  const lowCount = await Product.countDocuments({ $expr: { $lte: ['$stok', '$stokMinimum'] } });
  res.json({
    penjualanHariIni: await sum(Sale, start),
    penjualanBulanIni: await sum(Sale, month),
    pembelianBulanIni: await sum(Purchase, month),
    produk: await Product.countDocuments(),
    stokMenipis: lowCount,
  });
}));

export default r;
