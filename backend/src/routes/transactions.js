import { Router } from 'express';
import { Purchase, Sale, Supplier, Product, Order, StockHistory } from '../models/index.js';
import { auth, wrap, HttpError } from '../middleware/auth.js';
import { buildItems, sumTotal, nextNumber, decrementStock, logSale, incrementStock } from '../utils/stock.js';

const r = Router();

// ---------- Pembelian (FR-05) ----------
r.get('/purchases', auth('Admin', 'Pemilik'), wrap(async (req, res) => {
  res.json(await Purchase.find().sort({ createdAt: -1 }));
}));

r.post('/purchases', auth('Admin'), wrap(async (req, res) => {
  const { supplierId, items: raw, diterima, catatan } = req.body;
  const supplier = await Supplier.findById(supplierId);
  if (!supplier) throw new HttpError(400, 'Pemasok wajib dipilih.');
  const items = await buildItems(raw, 'harga', true); // harga beli diinput Admin
  if (items.some((i) => !(i.harga > 0))) throw new HttpError(400, 'Harga beli harus lebih dari 0.');
  const purchase = await Purchase.create({
    noPembelian: await nextNumber('BELI'), supplier: supplier._id, supplierNama: supplier.nama,
    items, total: sumTotal(items), catatan, createdBy: req.user.id,
  });
  if (diterima) await receive(purchase, req.user.id);
  res.status(201).json(await Purchase.findById(purchase._id));
}));

async function receive(purchase, userId) {
  // Klaim atomik agar stok tidak bertambah dua kali.
  const claimed = await Purchase.findOneAndUpdate(
    { _id: purchase._id, status: 'Menunggu' }, { status: 'Diterima', tanggalDiterima: new Date() }, { new: true });
  if (!claimed) throw new HttpError(400, 'Pembelian ini sudah dikonfirmasi diterima.');
  await incrementStock(claimed.items, 'Pembelian', claimed.noPembelian, userId, `Dari ${claimed.supplierNama}`);
}

r.patch('/purchases/:id/receive', auth('Admin'), wrap(async (req, res) => {
  const p = await Purchase.findById(req.params.id);
  if (!p) throw new HttpError(404, 'Pembelian tidak ditemukan.');
  await receive(p, req.user.id);
  res.json(await Purchase.findById(p._id));
}));

// ---------- Penjualan (FR-06, FR-07) ----------
r.get('/sales', auth('Admin', 'Pemilik'), wrap(async (req, res) => {
  res.json(await Sale.find().sort({ createdAt: -1 }));
}));

r.get('/sales/:id', auth('Admin', 'Pemilik'), wrap(async (req, res) => {
  const s = await Sale.findById(req.params.id).populate('createdBy', 'nama');
  if (!s) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  res.json(s);
}));

r.post('/sales', auth('Admin'), wrap(async (req, res) => {
  const { pelanggan, items: raw, bayar, metode, statusBayar } = req.body;
  const items = await buildItems(raw); // harga dari database
  const total = sumTotal(items);
  const status = statusBayar === 'Belum Lunas' ? 'Belum Lunas' : 'Lunas';
  const jumlahBayar = Number(bayar) || 0;
  if (status === 'Lunas' && jumlahBayar < total) throw new HttpError(400, 'Jumlah bayar kurang dari total transaksi.');

  const rollback = await decrementStock(items); // validasi stok + kurangi atomik
  try {
    const sale = await Sale.create({
      noNota: await nextNumber('NOTA'), pelanggan: pelanggan || 'Umum', items, total,
      pembayaran: { bayar: jumlahBayar, metode: metode || 'Tunai', status },
      kembalian: status === 'Lunas' ? jumlahBayar - total : 0, createdBy: req.user.id,
    });
    await logSale(items, sale.noNota, req.user.id);
    res.status(201).json(sale);
  } catch (e) {
    await rollback(); // NFR-02: batalkan pengurangan stok jika penyimpanan gagal
    throw e;
  }
}));

// Hanya Admin yang dapat menghapus transaksi; stok dikembalikan.
r.delete('/sales/:id', auth('Admin'), wrap(async (req, res) => {
  const s = await Sale.findById(req.params.id);
  if (!s) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  await incrementStock(s.items, 'Pembatalan', s.noNota, req.user.id, 'Transaksi dihapus');
  await Sale.findByIdAndDelete(s._id);
  res.json({ message: 'Transaksi dihapus dan stok dikembalikan.' });
}));

// ---------- Pesanan (FR-08 s/d FR-11) ----------
// Katalog publik (FR-08)
r.get('/catalog', wrap(async (req, res) => {
  const list = await Product.find().sort({ nama: 1 }).select('kode nama jenis harga satuan stok');
  res.json(list.map((p) => ({ ...p.toObject(), tersedia: p.stok > 0 })));
}));

async function createOrder(body, sumber) {
  const { pelanggan, kontak, alamat, metode, items: raw, catatan } = body;
  if (!pelanggan || !kontak) throw new HttpError(400, 'Nama dan kontak pelanggan wajib diisi.');
  if (metode === 'Dikirim' && !alamat) throw new HttpError(400, 'Alamat pengiriman wajib diisi.');
  const items = await buildItems(raw);
  for (const it of items) { // FR-09: validasi ketersediaan stok
    const p = await Product.findById(it.product);
    if (p.stok < it.qty) throw new HttpError(400, `Stok ${p.nama} tidak mencukupi (tersedia ${p.stok} ${p.satuan}).`);
  }
  return Order.create({
    noPesanan: await nextNumber('PSN'), pelanggan, kontak, alamat, metode: metode || 'Ambil di Toko',
    sumber, items, total: sumTotal(items), catatan,
  });
}

r.post('/orders', wrap(async (req, res) => {
  const o = await createOrder(req.body, 'Website');
  res.status(201).json({ noPesanan: o.noPesanan, total: o.total, status: o.status });
}));

// Lacak pesanan (FR-11) - hanya data minimal, tanpa kontak.
r.get('/orders/track/:no', wrap(async (req, res) => {
  const o = await Order.findOne({ noPesanan: String(req.params.no).trim().toUpperCase() });
  if (!o) throw new HttpError(404, 'Nomor pesanan tidak ditemukan.');
  res.json({ noPesanan: o.noPesanan, status: o.status, pelanggan: o.pelanggan, metode: o.metode, items: o.items, total: o.total, createdAt: o.createdAt, updatedAt: o.updatedAt });
}));

r.get('/orders', auth('Admin'), wrap(async (req, res) => {
  res.json(await Order.find().sort({ createdAt: -1 }));
}));

// Admin menginput pesanan dari WhatsApp / langsung ke toko (FR-10)
r.post('/orders/manual', auth('Admin'), wrap(async (req, res) => {
  const sumber = ['WhatsApp', 'Toko'].includes(req.body.sumber) ? req.body.sumber : 'WhatsApp';
  const o = await createOrder(req.body, sumber);
  res.status(201).json(o);
}));

const FLOW = {
  Baru: ['Dikonfirmasi', 'Dibatalkan'],
  Dikonfirmasi: ['Diproses', 'Dibatalkan'],
  Diproses: ['Selesai', 'Dibatalkan'],
  Selesai: [], Dibatalkan: [],
};

r.patch('/orders/:id/status', auth('Admin'), wrap(async (req, res) => {
  const { status, metodeBayar } = req.body;
  const o = await Order.findById(req.params.id);
  if (!o) throw new HttpError(404, 'Pesanan tidak ditemukan.');
  if (!FLOW[o.status].includes(status)) throw new HttpError(400, `Status tidak dapat diubah dari ${o.status} ke ${status}.`);

  if (status === 'Selesai') {
    // Pesanan selesai -> tercatat sebagai penjualan dan stok berkurang (atomik).
    const rollback = await decrementStock(o.items);
    try {
      const sale = await Sale.create({
        noNota: await nextNumber('NOTA'), pelanggan: o.pelanggan, items: o.items, total: o.total,
        pembayaran: { bayar: o.total, metode: metodeBayar || 'Tunai', status: 'Lunas' }, sumber: 'Pesanan',
        order: o._id, createdBy: req.user.id,
      });
      await logSale(o.items, sale.noNota, req.user.id);
      o.sale = sale._id;
    } catch (e) { await rollback(); throw e; }
  }
  o.status = status;
  await o.save();
  res.json(o);
}));

export default r;
