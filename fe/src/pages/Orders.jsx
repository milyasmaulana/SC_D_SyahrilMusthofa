import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, tgl, num } from '../utils.js';
import { Alert, Field, Modal, PageHeader, Tabs, paginate, statusBadge, sumberBadge, useMsg } from '../components/ui.jsx';

const NEXT = { Baru: ['Dikonfirmasi', 'Diproses', 'Dibatalkan'], Dikonfirmasi: ['Diproses', 'Dibatalkan'], Diproses: ['Selesai', 'Dibatalkan'], Selesai: [], Dibatalkan: [] };
const GROUP = { Semua: null, Baru: ['Baru'], Diproses: ['Dikonfirmasi', 'Diproses'], Selesai: ['Selesai'], Dibatalkan: ['Dibatalkan'] };
const dt = (d) => {
  const x = new Date(d);
  return `${x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} · ${String(x.getHours()).padStart(2, '0')}.${String(x.getMinutes()).padStart(2, '0')}`;
};

// FR-10 Mengelola Pesanan Pelanggan (A8 · Kelola Pesanan)
export default function Orders() {
  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [tab, setTab] = useState('Semua');
  const [page, setPage] = useState(1);
  const [selId, setSelId] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [metodeBayar, setMetodeBayar] = useState('Tunai');
  const [form, setForm] = useState(null);
  const { msg, ok, err, clear } = useMsg();

  const load = () => api.get('/orders').then((r) => { setRows(r); setSelId((id) => id || r[0]?._id || null); }).catch(err);
  useEffect(() => { load(); api.get('/products').then(setProducts).catch(err); }, []); // eslint-disable-line

  const count = (k) => (GROUP[k] ? rows.filter((o) => GROUP[k].includes(o.status)).length : rows.length);
  const filtered = useMemo(() => rows.filter((o) => !GROUP[tab] || GROUP[tab].includes(o.status)), [rows, tab]);
  const { slice, pager } = paginate(filtered, page, setPage, 6, 'pesanan');
  const sel = rows.find((o) => o._id === selId);

  useEffect(() => { setNewStatus(sel ? (NEXT[sel.status][0] || sel.status) : ''); }, [selId, rows]); // eslint-disable-line

  async function apply(o, status, bayar) {
    clear();
    try {
      await api.patch(`/orders/${o._id}/status`, { status, metodeBayar: bayar });
      ok(status === 'Selesai' ? 'Pesanan selesai, tercatat sebagai penjualan dan stok berkurang.' : `Status pesanan diubah menjadi ${status}.`);
      load();
    } catch (x) { err(x); }
  }
  const select = (o) => { setSelId(o._id); clear(); };

  async function saveManual(e) {
    e.preventDefault(); clear();
    try {
      await api.post('/orders/manual', { ...form, items: form.items.filter((i) => i.productId).map((i) => ({ productId: i.productId, qty: Number(i.qty) })) });
      ok('Pesanan dicatat.'); setForm(null); load();
    } catch (x) { err(x); }
  }
  const setItem = (idx, k, v) => setForm({ ...form, items: form.items.map((it, i) => (i === idx ? { ...it, [k]: v } : it)) });

  return (
    <>
      <PageHeader title="Kelola Pesanan" subtitle="Pesanan dari website, WhatsApp, dan toko">
        <button className="btn" onClick={() => setForm({ sumber: 'WhatsApp', pelanggan: '', kontak: '', metode: 'Ambil di Toko', alamat: '', catatan: '', items: [{ productId: '', qty: '' }] })}>+ Input Pesanan</button>
      </PageHeader>
      <Alert msg={msg} />
      <Tabs value={tab} onChange={(k) => { setTab(k); setPage(1); }} tabs={Object.keys(GROUP).map((k) => ({ key: k, label: k, count: count(k) }))} />

      <div className="split">
        <div className="card flush"><div className="table-wrap"><table className="tbl-orders">
          <thead><tr><th>No. Pesanan</th><th>Pelanggan</th><th>Sumber</th><th>Total</th><th>Status</th><th>Aksi</th></tr></thead>
          <tbody>
            {slice.map((o) => (
              <tr key={o._id} style={o._id === selId ? { background: '#fdfaf3' } : undefined}>
                <td><span className="strong">{o.noPesanan}</span><span className="sub">{dt(o.createdAt)}</span></td>
                <td>{o.pelanggan}</td><td>{sumberBadge(o.sumber)}</td>
                <td className="strong">{rupiah(o.total)}</td><td>{statusBadge(o.status)}</td>
                <td>
                  {o.status === 'Baru'
                    ? <button className="btn sm" onClick={() => { select(o); apply(o, 'Dikonfirmasi'); }}>Konfirmasi</button>
                    : NEXT[o.status].length
                      ? <button className="btn sm sand" onClick={() => select(o)}>Ubah Status</button>
                      : <button className="btn sm sand" onClick={() => select(o)}>Lihat</button>}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan="6" className="muted">Tidak ada pesanan.</td></tr>}
          </tbody>
        </table></div>{pager}</div>

        <aside className="card">
          {!sel ? <p className="muted">Pilih pesanan untuk melihat detail.</p> : (
            <>
              <div style={{ marginBottom: 8 }}>{statusBadge(sel.status)}</div>
              <h2 style={{ margin: 0 }}>Detail Pesanan</h2>
              <div style={{ color: 'var(--teal-ink)', fontWeight: 600, marginBottom: 12 }}>{sel.noPesanan}</div>
              <div className="sumrow">Pelanggan<b>{sel.pelanggan}</b></div>
              <div className="sumrow">WhatsApp<b>{sel.kontak}</b></div>
              <div className="sumrow">Pengambilan<b>{sel.metode === 'Dikirim' ? 'Dikirim' : 'Ambil di toko'}</b></div>
              {sel.metode === 'Dikirim' && sel.alamat && <div className="sumrow">Alamat<b style={{ textAlign: 'right', maxWidth: 200 }}>{sel.alamat}</b></div>}
              <hr style={{ border: 0, borderTop: '1px solid var(--line)', margin: '12px 0' }} />
              {sel.items.map((i, k) => <div className="sumrow" key={k}><span style={{ color: 'var(--ink)' }}>{i.nama} · {num(i.qty)} {i.satuan}</span><span style={{ color: 'var(--ink)' }}>{rupiah(i.subtotal)}</span></div>)}
              <div className="sumrow total">Total<b>{rupiah(sel.total)}</b></div>

              {NEXT[sel.status].length > 0 ? (
                <>
                  <div className="field" style={{ marginTop: 14 }}>
                    <label>Ubah status</label>
                    <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                      {NEXT[sel.status].filter((s) => s !== 'Dibatalkan').map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  {newStatus === 'Selesai' && (
                    <div className="field"><label>Metode pembayaran</label>
                      <select value={metodeBayar} onChange={(e) => setMetodeBayar(e.target.value)}><option>Tunai</option><option>Transfer</option><option>QRIS</option><option>Lainnya</option></select>
                    </div>
                  )}
                  <button className="btn block" style={{ marginBottom: 10 }} onClick={() => apply(sel, newStatus, metodeBayar)}>Konfirmasi &amp; Simpan Status</button>
                  <button className="btn danger block" onClick={() => confirm('Batalkan pesanan ini?') && apply(sel, 'Dibatalkan')}>Batalkan Pesanan</button>
                </>
              ) : (
                <div style={{ marginTop: 14 }}>
                  {sel.sale ? <Link className="btn alt block" to={`/admin/nota/${sel.sale}`}>Lihat Nota</Link> : <p className="muted">Pesanan ini sudah {sel.status.toLowerCase()}.</p>}
                </div>
              )}
              <p className="muted" style={{ marginTop: 12 }}>Dibuat {tgl(sel.createdAt)}</p>
            </>
          )}
        </aside>
      </div>

      {form && (
        <Modal title="Input Pesanan" onClose={() => setForm(null)}>
          <form onSubmit={saveManual}>
            <div className="grid2">
              <Field label="Sumber pesanan"><select value={form.sumber} onChange={(e) => setForm({ ...form, sumber: e.target.value })}><option>WhatsApp</option><option>Toko</option></select></Field>
              <Field label="Pengambilan"><select value={form.metode} onChange={(e) => setForm({ ...form, metode: e.target.value })}><option>Ambil di Toko</option><option>Dikirim</option></select></Field>
              <Field label="Nama pelanggan"><input value={form.pelanggan} onChange={(e) => setForm({ ...form, pelanggan: e.target.value })} required /></Field>
              <Field label="Kontak"><input value={form.kontak} onChange={(e) => setForm({ ...form, kontak: e.target.value })} required /></Field>
            </div>
            {form.metode === 'Dikirim' && <Field label="Alamat"><input value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} required /></Field>}
            {form.items.map((it, idx) => (
              <div key={idx} className="grid2" style={{ gridTemplateColumns: '2fr 1fr', marginBottom: 10 }}>
                <select value={it.productId} onChange={(e) => setItem(idx, 'productId', e.target.value)} required>
                  <option value="">Pilih produk</option>{products.map((p) => <option key={p._id} value={p._id}>{p.nama} (stok {num(p.stok)})</option>)}
                </select>
                <input type="number" min="0" step="any" placeholder="Jumlah" value={it.qty} onChange={(e) => setItem(idx, 'qty', e.target.value)} required />
              </div>
            ))}
            <div className="row" style={{ marginBottom: 14 }}>
              <button type="button" className="btn alt sm" onClick={() => setForm({ ...form, items: [...form.items, { productId: '', qty: '' }] })}>+ Baris</button>
            </div>
            <Field label="Catatan"><input value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} /></Field>
            <button className="btn">Simpan Pesanan</button>
          </form>
        </Modal>
      )}
    </>
  );
}
