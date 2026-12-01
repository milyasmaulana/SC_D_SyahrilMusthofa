import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Product, Supplier } from './models/index.js';

await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/pd_hikmah');

const hash = (p) => bcrypt.hashSync(p, 10);
await User.deleteMany({});
await User.create([
  { username: 'admin', password: hash('admin123'), nama: 'Admin PD. Hikmah', role: 'Admin' },
  { username: 'pemilik', password: hash('pemilik123'), nama: 'Pemilik PD. Hikmah', role: 'Pemilik' },
]);

if ((await Product.countDocuments()) === 0) {
  await Product.create([
    { kode: 'IKN-001', nama: 'Ikan Asin Jambal Roti', jenis: 'Jambal', harga: 85000, satuan: 'kg', stok: 40, stokMinimum: 10 },
    { kode: 'IKN-002', nama: 'Ikan Asin Peda', jenis: 'Peda', harga: 45000, satuan: 'kg', stok: 8, stokMinimum: 15 },
    { kode: 'IKN-003', nama: 'Ikan Asin Teri Medan', jenis: 'Teri', harga: 95000, satuan: 'kg', stok: 25, stokMinimum: 10 },
    { kode: 'IKN-004', nama: 'Ikan Asin Gabus', jenis: 'Gabus', harga: 120000, satuan: 'kg', stok: 18, stokMinimum: 8 },
    { kode: 'IKN-005', nama: 'Ikan Asin Cumi', jenis: 'Cumi', harga: 110000, satuan: 'kg', stok: 60, stokMinimum: 20 },
  ]);
}
if ((await Supplier.countDocuments()) === 0) {
  await Supplier.create([
    { nama: 'CV Samudra Jaya', alamat: 'Pelabuhan Pangandaran', telepon: '081234567890' },
    { nama: 'UD Laut Makmur', alamat: 'TPI Cilacap', telepon: '082345678901' },
  ]);
}
console.log('Seed selesai. Login: admin/admin123 dan pemilik/pemilik123');
await mongoose.disconnect();
