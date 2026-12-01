import mongoose from 'mongoose';
const { Schema, model } = mongoose;

const opts = { timestamps: true };

// FR-01: pengguna internal (Admin & Pemilik). Password disimpan hash (NFR-01).
const User = model('User', new Schema({
  username: { type: String, required: true, unique: true, trim: true },
  password: { type: String, required: true },
  nama: { type: String, required: true },
  role: { type: String, enum: ['Admin', 'Pemilik'], required: true },
}, opts));

// FR-02: produk ikan asin
const Product = model('Product', new Schema({
  kode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  nama: { type: String, required: true, trim: true },
  jenis: { type: String, default: '' },
  harga: { type: Number, required: true, min: 0 },
  satuan: { type: String, required: true, default: 'kg' },
  stok: { type: Number, default: 0, min: 0 },
  stokMinimum: { type: Number, default: 10, min: 0 }, // FR-13
}, opts));

// FR-03: pemasok
const Supplier = model('Supplier', new Schema({
  nama: { type: String, required: true, trim: true },
  alamat: { type: String, default: '' },
  telepon: { type: String, default: '' },
}, opts));

const itemSchema = {
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  kode: String,
  nama: String,
  satuan: String,
  harga: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 0.0001 },
  subtotal: Number,
};

// FR-05: pembelian dari pemasok
const Purchase = model('Purchase', new Schema({
  noPembelian: { type: String, unique: true },
  supplier: { type: Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierNama: String,
  items: [new Schema(itemSchema, { _id: false })],
  total: Number,
  status: { type: String, enum: ['Menunggu', 'Diterima'], default: 'Menunggu' },
  tanggalDiterima: Date,
  catatan: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

// FR-06: penjualan
const Sale = model('Sale', new Schema({
  noNota: { type: String, unique: true },
  pelanggan: { type: String, default: 'Umum' },
  items: [new Schema(itemSchema, { _id: false })],
  total: Number,
  pembayaran: {
    bayar: { type: Number, default: 0 },
    metode: { type: String, enum: ['Tunai', 'Transfer', 'QRIS', 'Lainnya'], default: 'Tunai' },
    status: { type: String, enum: ['Lunas', 'Belum Lunas'], default: 'Lunas' },
  },
  kembalian: { type: Number, default: 0 },
  sumber: { type: String, enum: ['Toko', 'Pesanan'], default: 'Toko' },
  order: { type: Schema.Types.ObjectId, ref: 'Order' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

// FR-09 / FR-10: pesanan pelanggan
const Order = model('Order', new Schema({
  noPesanan: { type: String, unique: true },
  pelanggan: { type: String, required: true },
  kontak: { type: String, required: true },
  alamat: { type: String, default: '' },
  metode: { type: String, enum: ['Ambil di Toko', 'Dikirim'], default: 'Ambil di Toko' },
  sumber: { type: String, enum: ['Website', 'WhatsApp', 'Toko'], default: 'Website' },
  items: [new Schema(itemSchema, { _id: false })],
  total: Number,
  catatan: String,
  status: { type: String, enum: ['Baru', 'Dikonfirmasi', 'Diproses', 'Selesai', 'Dibatalkan'], default: 'Baru' },
  sale: { type: Schema.Types.ObjectId, ref: 'Sale' },
}, opts));

// FR-04 / FR-14: riwayat mutasi stok
const StockHistory = model('StockHistory', new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  kode: String,
  nama: String,
  jenis: { type: String, enum: ['Pembelian', 'Penjualan', 'Penyesuaian', 'Pembatalan'], required: true },
  perubahan: Number,
  stokSebelum: Number,
  stokSesudah: Number,
  referensi: String,
  catatan: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts));

const Counter = model('Counter', new Schema({ _id: String, seq: { type: Number, default: 0 } }));

export { User, Product, Supplier, Purchase, Sale, Order, StockHistory, Counter };
