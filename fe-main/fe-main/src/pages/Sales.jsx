import { useEffect, useMemo, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, num, tgl } from '../utils.js';
import { Alert, PageHeader, statusBadge, useMsg } from '../components/ui.jsx';

// FR-06 Mencatat Penjualan (kasir) -> FR-07 Nota
export default function Sales() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [recent, setRecent] = useState([]);
  const [cart, setCart] = useState([]); // {productId, qty}
  const [pick, setPick] = useState('');
  const [f, setF] = useState({ pelanggan: '', metode: 'Tunai', statusBayar: 'Lunas', bayar: '' });
  const [busy, setBusy] = useState(false);
  const { msg, ok, err, clear } = useMsg();

  const load = () => {
    api.get('/products').then(setProducts).catch(err);
    api.get('/sales').then((s) => setRecent(s.slice(0, 8))).catch(() => {});
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  const lines = useMemo(() => cart.map((c) => ({ ...c, p: products.find((x) => x._id === c.productId) })).filter((l) => l.p), [cart, products]);
  const total = lines.reduce((s, l) => s + l.p.harga * (Number(l.qty) || 0), 0);
  const kembali = (Number(f.bayar) || 0) - total;

  function add() {
    if (!pick) return;
    setCart((c) => c.some((x) => x.productId === pick) ? c : [...c, { productId: pick, qty: 1 }]);
    setPick('');
  }
  const setQty = (id, v) => setCart((c) => c.map((x) => (x.productId === id ? { ...x, qty: v } : x)));
  const remove = (id) => setCart((c) => c.filter((x) => x.productId !== id));

  async function submit(e) {
    e.preventDefault(); clear();
    if (lines.length === 0) return err(new Error('Pilih minimal satu produk.'));
    for (const l of lines) if (Number(l.qty) > l.p.stok) return err(new Error(`Stok ${l.p.nama} tidak mencukupi (tersedia ${num(l.p.stok)} ${l.p.satuan}).`));
    setBusy(true);
    try {
      const sale = await api.post('/sales', { ...f, items: lines.map((l) => ({ productId: l.productId, qty: Number(l.qty) })) });
      ok(`Transaksi ${sale.noNota} tersimpan.`);
      nav(`/admin/nota/${sale._id}`, { state: { baru: true } });
    } catch (x) { err(x); load(); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Penjualan" subtitle="Catat transaksi penjualan, hitung total, dan cetak nota" />
      <Alert msg={msg} />
      <div className="card">
        <div className="row" style={{ marginBottom: '.75rem' }}>
          <select style={{ flex: 1, minWidth: 200 }} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">— pilih produk —</option>
            {products.map((p) => <option key={p._id} value={p._id} disabled={p.stok <= 0}>{p.nama} — {rupiah(p.harga)}/{p.satuan} (stok {num(p.stok)})</option>)}
          </select>
          <button type="button" className="btn" onClick={add}>Tambah</button>
        </div>
        <form onSubmit={submit}>
          <div className="table-wrap"><table>
            <thead><tr><th>Produk</th><th className="num">Harga</th><th style={{ width: 110 }}>Jumlah</th><th className="num">Subtotal</th><th></th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.productId}><td>{l.p.nama}</td><td className="num">{rupiah(l.p.harga)}/{l.p.satuan}</td>
                  <td><input type="number" min="0.01" step="any" value={l.qty} onChange={(e) => setQty(l.productId, e.target.value)} /></td>
                  <td className="num">{rupiah(l.p.harga * (Number(l.qty) || 0))}</td>
                  <td><button type="button" className="btn danger sm" onClick={() => remove(l.productId)}>×</button></td></tr>
              ))}
              {lines.length === 0 && <tr><td colSpan="5" className="muted">Keranjang kosong.</td></tr>}
            </tbody>
            <tfoot><tr><th colSpan="3">Total</th><th className="num">{rupiah(total)}</th><th></th></tr></tfoot>
          </table></div>

          <div className="grid2" style={{ marginTop: '1rem' }}>
            <div className="field"><label>Nama pelanggan (opsional)</label><input value={f.pelanggan} onChange={(e) => setF({ ...f, pelanggan: e.target.value })} /></div>
            <div className="field"><label>Metode pembayaran</label>
              <select value={f.metode} onChange={(e) => setF({ ...f, metode: e.target.value })}><option>Tunai</option><option>Transfer</option><option>QRIS</option><option>Lainnya</option></select></div>
            <div className="field"><label>Status pembayaran</label>
              <select value={f.statusBayar} onChange={(e) => setF({ ...f, statusBayar: e.target.value })}><option>Lunas</option><option>Belum Lunas</option></select></div>
            <div className="field"><label>Jumlah bayar (Rp)</label><input type="number" min="0" value={f.bayar} onChange={(e) => setF({ ...f, bayar: e.target.value })} /></div>
          </div>
          {f.statusBayar === 'Lunas' && f.bayar !== '' && <p className={kembali < 0 ? 'alert err' : 'muted'}>{kembali < 0 ? `Kurang ${rupiah(-kembali)}` : `Kembalian: ${rupiah(kembali)}`}</p>}
          <button className="btn" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan & Cetak Nota'}</button>
        </form>
      </div>

      <div className="card">
        <h2>Transaksi Terakhir</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Nota</th><th>Waktu</th><th>Pelanggan</th><th className="num">Total</th><th>Bayar</th><th></th></tr></thead>
          <tbody>{recent.map((s) => (
            <tr key={s._id}><td>{s.noNota}</td><td>{tgl(s.createdAt)}</td><td>{s.pelanggan}</td><td className="num">{rupiah(s.total)}</td>
              <td>{statusBadge(s.pembayaran.status)}</td><td><Link to={`/admin/nota/${s._id}`}>Nota</Link></td></tr>
          ))}
          {recent.length === 0 && <tr><td colSpan="6" className="muted">Belum ada transaksi.</td></tr>}</tbody>
        </table></div>
      </div>
    </>
  );
}
