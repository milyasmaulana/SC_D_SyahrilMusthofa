import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { rupiah, tgl, num, today } from '../utils.js';
import { Alert, Field, Modal, PageHeader, Seg, paginate, statusBadge, useMsg } from '../components/ui.jsx';
import Icon, { ProductIcon } from '../components/icons.jsx';

const blank = () => ({ supplierId: '', tanggal: today(), noFaktur: '', diterima: true, catatan: '', items: [] });

// FR-05 Mencatat Pembelian dari Pemasok (A5 · Pembelian dari Pemasok)
export default function Purchases() {
  const [view, setView] = useState('form'); // form | riwayat
  const [rows, setRows] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(blank());
  const [adding, setAdding] = useState(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const { msg, ok, err, clear } = useMsg();

  const load = () => api.get('/purchases').then(setRows).catch(err);
  useEffect(() => {
    load();
    api.get('/suppliers').then(setSuppliers).catch(err);
    api.get('/products').then(setProducts).catch(err);
  }, []); // eslint-disable-line

  const items = useMemo(() => form.items.map((i) => ({ ...i, p: products.find((x) => x._id === i.productId) })).filter((i) => i.p), [form.items, products]);
  const total = items.reduce((s, i) => s + i.qty * i.harga, 0);
  const totalQty = items.reduce((s, i) => s + i.qty, 0);
  const { slice, pager } = paginate(rows, page, setPage, 8, 'pembelian');

  function addItem(e) {
    e.preventDefault();
    const qty = Number(adding.qty), harga = Number(adding.harga);
    if (!adding.productId || !(qty > 0) || !(harga > 0)) return err(new Error('Produk, jumlah, dan harga beli harus valid.'));
    setForm({ ...form, items: [...form.items.filter((i) => i.productId !== adding.productId), { productId: adding.productId, qty, harga }] });
    setAdding(null); clear();
  }

  async function save(diterima) {
    clear();
    if (!form.supplierId) return err(new Error('Pemasok wajib dipilih.'));
    if (items.length === 0) return err(new Error('Tambahkan minimal satu item pembelian.'));
    setBusy(true);
    try {
      const r = await api.post('/purchases', {
        supplierId: form.supplierId, tanggal: form.tanggal, noFaktur: form.noFaktur, catatan: form.catatan, diterima,
        items: items.map((i) => ({ productId: i.productId, qty: i.qty, harga: i.harga })),
      });
      ok(diterima ? `Pembelian ${r.noPembelian} dicatat dan stok bertambah.` : `Pembelian ${r.noPembelian} disimpan sebagai draft.`);
      setForm(blank()); load();
    } catch (x) { err(x); } finally { setBusy(false); }
  }

  async function receive(p) {
    if (!confirm(`Konfirmasi barang ${p.noPembelian} sudah diterima? Stok akan bertambah.`)) return;
    clear();
    try { await api.patch(`/purchases/${p._id}/receive`); ok('Barang diterima, stok diperbarui.'); load(); } catch (x) { err(x); }
  }

  if (view === 'riwayat') {
    return (
      <>
        <PageHeader title="Riwayat Pembelian" subtitle="Daftar pembelian dari pemasok">
          <button className="btn" onClick={() => setView('form')}>+ Catat Pembelian</button>
        </PageHeader>
        <Alert msg={msg} />
        <div className="card flush"><div className="table-wrap"><table>
          <thead><tr><th>No. Pembelian</th><th>Tanggal</th><th>Pemasok</th><th>Item</th><th className="num">Total</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {slice.map((p) => (
              <tr key={p._id}>
                <td><span className="strong">{p.noPembelian}</span>{p.noFaktur && <span className="sub">Faktur {p.noFaktur}</span>}</td>
                <td>{tgl(p.tanggal || p.createdAt)}</td><td>{p.supplierNama}</td>
                <td className="wrap">{p.items.map((i) => `${i.nama} (${num(i.qty)} ${i.satuan})`).join(', ')}</td>
                <td className="num strong">{rupiah(p.total)}</td><td>{statusBadge(p.status === 'Menunggu' ? 'Menunggu' : 'Diterima')}</td>
                <td>{p.status === 'Menunggu' && <button className="btn sm" onClick={() => receive(p)}>Terima Barang</button>}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan="7" className="muted">Belum ada pembelian.</td></tr>}
          </tbody>
        </table></div>{pager}</div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Catat Pembelian" subtitle="Pengadaan barang dari pemasok · stok bertambah saat barang diterima">
        <button className="btn alt" onClick={() => setView('riwayat')}>Riwayat Pembelian</button>
      </PageHeader>
      <Alert msg={msg} />
      <div className="split">
        <div>
          <div className="card">
            <h2>Informasi Pembelian</h2>
            <div className="grid3">
              <Field label="Pemasok">
                <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}>
                  <option value="">Pilih pemasok</option>
                  {suppliers.map((s) => <option key={s._id} value={s._id}>{s.nama}</option>)}
                </select>
              </Field>
              <Field label="Tanggal pembelian"><input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} /></Field>
              <Field label="No. faktur"><input placeholder="Opsional" value={form.noFaktur} onChange={(e) => setForm({ ...form, noFaktur: e.target.value })} /></Field>
            </div>
          </div>

          <div className="card flush">
            <div className="row spread" style={{ padding: '20px 24px' }}>
              <h2 style={{ margin: 0 }}>Item Pembelian</h2>
              <button className="btn alt" onClick={() => setAdding({ productId: '', qty: '', harga: '' })}>+ Tambah Item</button>
            </div>
            <div className="table-wrap"><table>
              <thead><tr><th>Produk</th><th>Jumlah</th><th>Harga beli</th><th>Subtotal</th><th></th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.productId}>
                    <td><div className="cell-prod"><ProductIcon /><div><span className="strong">{i.p.nama}</span><span className="sub">{i.p.kode}</span></div></div></td>
                    <td>{num(i.qty)} {i.p.satuan}</td><td>{rupiah(i.harga)}</td><td className="strong">{rupiah(i.qty * i.harga)}</td>
                    <td><button className="iconbtn" aria-label="Hapus item" onClick={() => setForm({ ...form, items: form.items.filter((x) => x.productId !== i.productId) })}><Icon name="trash" size={16} /></button></td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan="5" className="muted" style={{ padding: 28 }}>Belum ada item. Klik “+ Tambah Item”.</td></tr>}
              </tbody>
            </table></div>
          </div>
        </div>

        <aside className="card">
          <h2>Ringkasan</h2>
          <div className="sumrow">Jumlah item<b>{items.length} produk</b></div>
          <div className="sumrow">Total kuantitas<b>{num(totalQty)} unit</b></div>
          <div className="sumrow total">Total pembelian<b>{rupiah(total)}</b></div>
          <div className="field" style={{ marginTop: 14 }}>
            <label>Status barang</label>
            <Seg full options={[[false, 'Dipesan'], [true, 'Diterima']]} value={form.diterima} onChange={(v) => setForm({ ...form, diterima: v })} />
          </div>
          <div className="hint">Stok produk akan bertambah otomatis saat barang dikonfirmasi diterima.</div>
          <button className="btn block" style={{ marginBottom: 10 }} disabled={busy} onClick={() => save(form.diterima)}>
            {form.diterima ? 'Konfirmasi Barang Diterima' : 'Simpan Pesanan Pembelian'}
          </button>
          <button className="btn alt block" disabled={busy} onClick={() => save(false)}>Simpan sebagai Draft</button>
        </aside>
      </div>

      {adding && (
        <Modal title="Tambah Item Pembelian" onClose={() => setAdding(null)}>
          <form onSubmit={addItem}>
            <Field label="Produk">
              <select value={adding.productId} onChange={(e) => setAdding({ ...adding, productId: e.target.value })} required>
                <option value="">Pilih produk</option>
                {products.map((p) => <option key={p._id} value={p._id}>{p.nama} ({p.kode})</option>)}
              </select>
            </Field>
            <div className="grid2">
              <Field label="Jumlah"><input type="number" min="0" step="any" value={adding.qty} onChange={(e) => setAdding({ ...adding, qty: e.target.value })} required /></Field>
              <Field label="Harga beli (Rp)"><input type="number" min="0" value={adding.harga} onChange={(e) => setAdding({ ...adding, harga: e.target.value })} required /></Field>
            </div>
            <button className="btn">Tambahkan</button>
          </form>
        </Modal>
      )}
    </>
  );
}
