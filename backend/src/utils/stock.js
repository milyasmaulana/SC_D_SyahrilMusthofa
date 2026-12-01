import { Product, StockHistory, Counter } from '../models/index.js';
import { HttpError } from '../middleware/auth.js';

// Nomor dokumen berurutan per hari, mis. NOTA-20261129-0001
export async function nextNumber(prefix) {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const c = await Counter.findOneAndUpdate({ _id: `${prefix}-${ymd}` }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return `${prefix}-${ymd}-${String(c.seq).padStart(4, '0')}`;
}

// Bangun baris item dari input {productId, qty} dengan harga dari database (bukan dari klien).
export async function buildItems(rawItems, priceField = 'harga', customPrices = false) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) throw new HttpError(400, 'Minimal satu produk harus dipilih.');
  const merged = new Map();
  for (const r of rawItems) {
    const qty = Number(r.qty);
    if (!r.productId || !(qty > 0)) throw new HttpError(400, 'Produk dan jumlah harus valid (lebih dari 0).');
    const prev = merged.get(String(r.productId));
    merged.set(String(r.productId), { ...r, qty: (prev?.qty || 0) + qty });
  }
  const items = [];
  for (const r of merged.values()) {
    const p = await Product.findById(r.productId);
    if (!p) throw new HttpError(400, 'Produk tidak ditemukan.');
    const harga = customPrices && Number(r.harga) >= 0 && r.harga !== undefined ? Number(r.harga) : p[priceField];
    items.push({ product: p._id, kode: p.kode, nama: p.nama, satuan: p.satuan, harga, qty: r.qty, subtotal: harga * r.qty });
  }
  return items;
}

export const sumTotal = (items) => items.reduce((s, i) => s + i.subtotal, 0);

async function log(product, jenis, perubahan, sesudah, referensi, userId, catatan) {
  await StockHistory.create({
    product: product._id, kode: product.kode, nama: product.nama, jenis, perubahan,
    stokSebelum: sesudah - perubahan, stokSesudah: sesudah, referensi, catatan, createdBy: userId,
  });
}

// Kurangi stok secara atomik. Jika salah satu gagal, yang sudah berkurang dikembalikan (NFR-02).
// Mengembalikan fungsi rollback agar pemanggil dapat membatalkan bila langkah berikutnya gagal.
export async function decrementStock(items) {
  const done = [];
  const rollback = async () => {
    for (const d of done) await Product.updateOne({ _id: d.product }, { $inc: { stok: d.qty } });
  };
  try {
    for (const it of items) {
      const r = await Product.updateOne({ _id: it.product, stok: { $gte: it.qty } }, { $inc: { stok: -it.qty } });
      if (r.modifiedCount === 0) throw new HttpError(400, `Stok ${it.nama} tidak mencukupi.`);
      done.push(it);
    }
  } catch (e) {
    await rollback();
    throw e;
  }
  return rollback;
}

export async function logSale(items, ref, userId) {
  for (const it of items) {
    const p = await Product.findById(it.product);
    await log(p, 'Penjualan', -it.qty, p.stok, ref, userId);
  }
}

export async function incrementStock(items, jenis, ref, userId, catatan) {
  for (const it of items) {
    const p = await Product.findByIdAndUpdate(it.product, { $inc: { stok: it.qty } }, { new: true });
    await log(p, jenis, it.qty, p.stok, ref, userId, catatan);
  }
}
