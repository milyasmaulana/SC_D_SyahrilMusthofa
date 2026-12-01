import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { num, tgl } from '../utils.js';
import { Alert, Field, Modal, PageHeader, useMsg } from '../components/ui.jsx';

// FR-04 Mengelola dan Menyesuaikan Stok (stok opname)
export default function Stock() {
  const [rows, setRows] = useState([]);
  const [hist, setHist] = useState([]);
  const [edit, setEdit] = useState(null);
  const { msg, ok, err, clear } = useMsg();

  const load = () => {
    api.get('/products').then(setRows).catch(err);
    api.get('/history/stock').then((h) => setHist(h.slice(0, 15))).catch(() => {});
  };
  useEffect(() => { load(); }, []); // eslint-disable-line

  async function save(e) {
    e.preventDefault(); clear();
    try {
      await api.post('/stock/adjust', { productId: edit._id, stokBaru: edit.stokBaru, catatan: edit.catatan });
      ok('Stok disesuaikan.'); setEdit(null); load();
    } catch (x) { err(x); }
  }

  return (
    <>
      <PageHeader title="Stok" subtitle="Pantau stok produk dan lakukan penyesuaian (stok opname)" />
      <Alert msg={msg} />
      <div className="card flush"><div className="table-wrap"><table>
        <thead><tr><th>Kode</th><th>Produk</th><th className="num">Stok</th><th>Status</th><th></th></tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p._id}><td>{p.kode}</td><td>{p.nama}</td><td className="num strong">{num(p.stok)} {p.satuan}</td>
            <td>{p.stok <= p.stokMinimum ? <span className="badge bad">Menipis</span> : <span className="badge ok">Aman</span>}</td>
            <td><button className="btn alt sm" onClick={() => setEdit({ ...p, stokBaru: p.stok, catatan: '' })}>Sesuaikan</button></td></tr>
        ))}</tbody>
      </table></div></div>

      <div className="card">
        <h2>Mutasi Stok Terakhir</h2>
        <div className="table-wrap"><table>
          <thead><tr><th>Waktu</th><th>Produk</th><th>Jenis</th><th className="num">Perubahan</th><th className="num">Stok Akhir</th><th>Referensi</th></tr></thead>
          <tbody>{hist.map((h) => (
            <tr key={h._id}><td>{tgl(h.createdAt)}</td><td>{h.nama}</td><td>{h.jenis}</td>
              <td className="num" style={{ color: h.perubahan < 0 ? 'var(--bad)' : 'var(--ok)' }}>{h.perubahan > 0 ? '+' : ''}{num(h.perubahan)}</td>
              <td className="num">{num(h.stokSesudah)}</td><td>{h.referensi}</td></tr>
          ))}
          {hist.length === 0 && <tr><td colSpan="6" className="muted">Belum ada mutasi.</td></tr>}</tbody>
        </table></div>
      </div>

      {edit && (
        <Modal title={`Sesuaikan Stok: ${edit.nama}`} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <p className="muted">Stok tercatat saat ini: {num(edit.stok)} {edit.satuan}</p>
            <Field label="Stok fisik sebenarnya"><input type="number" min="0" step="any" value={edit.stokBaru} onChange={(e) => setEdit({ ...edit, stokBaru: e.target.value })} required /></Field>
            <Field label="Catatan / alasan"><input value={edit.catatan} onChange={(e) => setEdit({ ...edit, catatan: e.target.value })} /></Field>
            <button className="btn">Simpan Penyesuaian</button>
          </form>
        </Modal>
      )}
    </>
  );
}
