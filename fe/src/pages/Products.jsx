import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { rupiah, num } from '../utils.js';
import { Alert, Field, Modal, PageHeader, useMsg } from '../components/ui.jsx';

const EMPTY = { kode: '', nama: '', jenis: '', harga: '', satuan: 'kg', stok: 0, stokMinimum: 10 };

// FR-02 Mengelola Data Produk
export default function Products() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null);
  const { msg, ok, err, clear } = useMsg();

  const load = () => api.get('/products').then(setRows).catch(err);
  useEffect(() => { load(); }, []); // eslint-disable-line

  async function save(e) {
    e.preventDefault(); clear();
    try {
      if (edit._id) await api.put(`/products/${edit._id}`, edit); else await api.post('/products', edit);
      ok('Produk disimpan.'); setEdit(null); load();
    } catch (x) { err(x); }
  }
  async function remove(p) {
    if (!confirm(`Hapus produk ${p.nama}?`)) return;
    clear();
    try { await api.del(`/products/${p._id}`); ok('Produk dihapus.'); load(); } catch (x) { err(x); }
  }
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const shown = rows.filter((p) => (p.nama + p.kode + p.jenis).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader title="Data Produk" subtitle="Kelola produk ikan asin, harga jual, dan batas stok minimum">
        <button className="btn" onClick={() => setEdit({ ...EMPTY })}>+ Tambah Produk</button>
      </PageHeader>
      <Alert msg={msg} />
      <div className="card">
        <input placeholder="Cari kode / nama / jenis…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300, marginBottom: '.75rem' }} />
        <div className="table-wrap"><table>
          <thead><tr><th>Kode</th><th>Nama</th><th>Jenis</th><th className="num">Harga Jual</th><th className="num">Stok</th><th className="num">Min.</th><th></th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p._id}>
                <td>{p.kode}</td><td>{p.nama}</td><td>{p.jenis}</td>
                <td className="num">{rupiah(p.harga)}/{p.satuan}</td>
                <td className="num">{p.stok <= p.stokMinimum ? <span className="badge bad">{num(p.stok)}</span> : num(p.stok)}</td>
                <td className="num">{num(p.stokMinimum)}</td>
                <td className="row"><button className="btn alt sm" onClick={() => setEdit({ ...p })}>Ubah</button><button className="btn danger sm" onClick={() => remove(p)}>Hapus</button></td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td colSpan="7" className="muted">Belum ada data.</td></tr>}
          </tbody>
        </table></div>
      </div>
      {edit && (
        <Modal title={edit._id ? 'Ubah Produk' : 'Tambah Produk'} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <div className="grid2">
              <Field label="Kode produk"><input value={edit.kode} onChange={set('kode')} required /></Field>
              <Field label="Jenis ikan"><input value={edit.jenis} onChange={set('jenis')} /></Field>
            </div>
            <Field label="Nama produk"><input value={edit.nama} onChange={set('nama')} required /></Field>
            <div className="grid2">
              <Field label="Harga jual (Rp)"><input type="number" min="0" value={edit.harga} onChange={set('harga')} required /></Field>
              <Field label="Satuan"><select value={edit.satuan} onChange={set('satuan')}><option>kg</option><option>bal</option><option>dus</option></select></Field>
            </div>
            <div className="grid2">
              {!edit._id && <Field label="Stok awal"><input type="number" min="0" step="any" value={edit.stok} onChange={set('stok')} /></Field>}
              <Field label="Stok minimum (peringatan)"><input type="number" min="0" step="any" value={edit.stokMinimum} onChange={set('stokMinimum')} /></Field>
            </div>
            {edit._id && <p className="muted">Untuk mengubah stok gunakan menu Stok agar tercatat di riwayat.</p>}
            <button className="btn">Simpan</button>
          </form>
        </Modal>
      )}
    </>
  );
}
