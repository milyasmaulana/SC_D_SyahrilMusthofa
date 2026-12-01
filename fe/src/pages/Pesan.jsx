import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, num } from '../utils.js';
import { Alert, Field, useMsg } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import { PublicHeader, PublicFooter } from '../components/PublicShell.jsx';

// FR-09 Membuat Pesanan Pelanggan (03 · Buat Pesanan)
export default function Pesan() {
  const [params] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({}); // id -> qty
  const [pick, setPick] = useState('');
  const [form, setForm] = useState({ pelanggan: '', kontak: '', metode: 'Ambil di Toko', alamat: '', catatan: '' });
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const { msg, err, clear } = useMsg();

  useEffect(() => {
    api.get('/catalog').then((list) => {
      setProducts(list);
      const first = params.get('produk');
      if (first && list.some((p) => p._id === first && p.tersedia)) setCart({ [first]: 1 });
    }).catch(err);
  }, []); // eslint-disable-line

  const lines = useMemo(() => Object.entries(cart).map(([id, qty]) => ({ p: products.find((x) => x._id === id), qty })).filter((l) => l.p), [cart, products]);
  const total = lines.reduce((s, l) => s + l.p.harga * (Number(l.qty) || 0), 0);
  const step = done ? 3 : lines.length === 0 ? 1 : 2;

  const setQty = (id, v) => setCart((c) => ({ ...c, [id]: v }));
  const remove = (id) => setCart((c) => { const n = { ...c }; delete n[id]; return n; });

  async function submit(e) {
    e.preventDefault(); clear();
    if (lines.length === 0) return err(new Error('Pilih minimal satu produk.'));
    for (const l of lines) {
      if (!(Number(l.qty) > 0)) return err(new Error(`Jumlah ${l.p.nama} harus lebih dari 0.`));
      if (Number(l.qty) > l.p.stok) return err(new Error(`Stok ${l.p.nama} hanya tersisa ${num(l.p.stok)} ${l.p.satuan}.`));
    }
    setBusy(true);
    try {
      const r = await api.post('/orders', { ...form, items: lines.map((l) => ({ productId: l.p._id, qty: Number(l.qty) })) });
      setDone(r); setCart({});
    } catch (x) { err(x); } finally { setBusy(false); }
  }

  const Step = ({ n, label }) => (
    <div className="row" style={{ gap: 8 }}>
      <span className="avatar" style={{ width: 28, height: 28, fontSize: 13, background: step >= n ? 'var(--ink)' : 'var(--sand)', color: step >= n ? '#fff' : 'var(--muted)' }}>{n}</span>
      <b style={{ color: step >= n ? 'var(--ink)' : 'var(--muted)' }}>{label}</b>
    </div>
  );

  return (
    <>
      <PublicHeader />
      <div className="pub-wrap">
        <section>
          <h1>Buat Pesanan</h1>
          <p className="muted" style={{ margin: '4px 0 18px' }}>Pilih produk, isi data kontak, lalu kirim pesanan Anda.</p>
          <div className="row" style={{ gap: 28, marginBottom: 22 }}><Step n={1} label="Pilih Produk" /><Step n={2} label="Data Pesanan" /><Step n={3} label="Konfirmasi" /></div>

          {done ? (
            <div className="card">
              <span className="checkcircle"><Icon name="check" size={28} /></span>
              <h2 style={{ fontSize: 22 }}>Pesanan berhasil dikirim</h2>
              <p className="muted" style={{ margin: '8px 0' }}>Simpan nomor pesanan ini untuk mengecek status.</p>
              <div style={{ fontSize: 28, fontWeight: 800, margin: '10px 0' }}>{done.noPesanan}</div>
              <p className="muted">Total {rupiah(done.total)}. Pembayaran dilakukan saat pengambilan atau pengiriman.</p>
              <div className="row" style={{ marginTop: 18 }}>
                <Link className="btn" to={`/lacak?no=${done.noPesanan}`}>Cek Status Pesanan</Link>
                <button className="btn alt" onClick={() => setDone(null)}>Buat Pesanan Baru</button>
              </div>
            </div>
          ) : (
            <form id="pesan" onSubmit={submit}>
              <Alert msg={msg} />
              <div className="card">
                <h2>Produk yang dipesan</h2>
                <div className="row" style={{ marginBottom: 12 }}>
                  <select style={{ flex: 1 }} value={pick} onChange={(e) => { const id = e.target.value; if (id) setCart((c) => ({ ...c, [id]: c[id] || 1 })); setPick(''); }}>
                    <option value="">+ Tambah produk…</option>
                    {products.map((p) => <option key={p._id} value={p._id} disabled={!p.tersedia}>{p.nama} — {rupiah(p.harga)}/{p.satuan}{p.tersedia ? '' : ' (habis)'}</option>)}
                  </select>
                </div>
                {lines.length === 0 && <p className="muted">Belum ada produk dipilih.</p>}
                {lines.map((l) => (
                  <div className="cart-line" key={l.p._id}>
                    <div><span className="strong">{l.p.nama}</span>
                      <div className="muted">{rupiah(l.p.harga)} / {l.p.satuan}{l.p.stok <= 15 && <span style={{ color: 'var(--amber)' }}> · ● Stok tersisa {num(l.p.stok)} {l.p.satuan}</span>}</div></div>
                    <div className="row">
                      <input type="number" min="0" max={l.p.stok} step="any" value={l.qty} onChange={(e) => setQty(l.p._id, e.target.value)} />
                      <span className="muted">{l.p.satuan}</span>
                      <span className="strong" style={{ minWidth: 100, textAlign: 'right' }}>{rupiah(l.p.harga * (Number(l.qty) || 0))}</span>
                      <button type="button" className="iconbtn" aria-label="Hapus" onClick={() => remove(l.p._id)}><Icon name="trash" size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="card">
                <h2>Metode pengambilan</h2>
                <label className={`radio ${form.metode === 'Ambil di Toko' ? 'on' : ''}`}>
                  <input type="radio" checked={form.metode === 'Ambil di Toko'} onChange={() => setForm({ ...form, metode: 'Ambil di Toko' })} />
                  <div><b>Ambil di toko</b><div className="muted">Pasar Cikurubuk, Tasikmalaya</div></div>
                </label>
                <label className={`radio ${form.metode === 'Dikirim' ? 'on' : ''}`}>
                  <input type="radio" checked={form.metode === 'Dikirim'} onChange={() => setForm({ ...form, metode: 'Dikirim' })} />
                  <div style={{ flex: 1 }}><b>Dikirim</b>
                    {form.metode === 'Dikirim' && <textarea rows="2" style={{ marginTop: 8 }} placeholder="Alamat pengiriman wajib diisi" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} required />}
                  </div>
                </label>
              </div>

              <div className="card">
                <h2>Data pemesan</h2>
                <div className="grid2">
                  <Field label="Nama"><input value={form.pelanggan} onChange={(e) => setForm({ ...form, pelanggan: e.target.value })} required /></Field>
                  <Field label="No. WhatsApp / Telepon"><input value={form.kontak} onChange={(e) => setForm({ ...form, kontak: e.target.value })} required /></Field>
                </div>
                <Field label="Catatan (opsional)"><input value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} /></Field>
              </div>
            </form>
          )}
        </section>

        <aside className="card" style={{ position: 'sticky', top: 92 }}>
          <h2>Ringkasan Pesanan</h2>
          {lines.length === 0 && <p className="muted">Belum ada produk.</p>}
          {lines.map((l) => <div className="sumrow" key={l.p._id}><span style={{ color: 'var(--ink)' }}>{l.p.nama} × {num(l.qty)} {l.p.satuan}</span><b>{rupiah(l.p.harga * (Number(l.qty) || 0))}</b></div>)}
          <div className="sumrow total">Total<b>{rupiah(total)}</b></div>
          <div className="hint">Pembayaran dilakukan saat pengambilan atau pengiriman dan dicatat oleh admin.</div>
          {!done && <button className="btn block" form="pesan" disabled={busy || lines.length === 0}>{busy ? 'Mengirim…' : 'Kirim Pesanan'}</button>}
          <p className="muted" style={{ marginTop: 14 }}><b style={{ color: 'var(--ink)' }}>Setelah pesanan dikirim</b><br />Anda akan menerima nomor pesanan. Simpan untuk mengecek status.</p>
        </aside>
      </div>
      <PublicFooter />
    </>
  );
}
