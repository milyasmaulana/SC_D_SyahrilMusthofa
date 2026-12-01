import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Alert, Field, Modal, PageHeader, useMsg } from '../components/ui.jsx';

// FR-03 Mengelola Data Pemasok
export default function Suppliers() {
  const [rows, setRows] = useState([]);
  const [edit, setEdit] = useState(null);
  const { msg, ok, err, clear } = useMsg();

  const load = () => api.get('/suppliers').then(setRows).catch(err);
  useEffect(() => { load(); }, []); // eslint-disable-line

  async function save(e) {
    e.preventDefault(); clear();
    try {
      if (edit._id) await api.put(`/suppliers/${edit._id}`, edit); else await api.post('/suppliers', edit);
      ok('Pemasok disimpan.'); setEdit(null); load();
    } catch (x) { err(x); }
  }
  async function remove(s) {
    if (!confirm(`Hapus pemasok ${s.nama}?`)) return;
    clear();
    try { await api.del(`/suppliers/${s._id}`); ok('Pemasok dihapus.'); load(); } catch (x) { err(x); }
  }
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });

  return (
    <>
      <PageHeader title="Data Pemasok" subtitle="Kelola pemasok ikan asin">
        <button className="btn" onClick={() => setEdit({ nama: '', alamat: '', telepon: '' })}>+ Tambah Pemasok</button>
      </PageHeader>
      <Alert msg={msg} />
      <div className="card flush"><div className="table-wrap"><table>
        <thead><tr><th>Nama</th><th>Alamat</th><th>Telepon</th><th></th></tr></thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s._id}><td>{s.nama}</td><td>{s.alamat}</td><td>{s.telepon}</td>
              <td className="row"><button className="btn alt sm" onClick={() => setEdit({ ...s })}>Ubah</button><button className="btn danger sm" onClick={() => remove(s)}>Hapus</button></td></tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="4" className="muted">Belum ada data.</td></tr>}
        </tbody>
      </table></div></div>
      {edit && (
        <Modal title={edit._id ? 'Ubah Pemasok' : 'Tambah Pemasok'} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            <Field label="Nama pemasok"><input value={edit.nama} onChange={set('nama')} required /></Field>
            <Field label="Alamat"><input value={edit.alamat} onChange={set('alamat')} /></Field>
            <Field label="Nomor telepon"><input value={edit.telepon} onChange={set('telepon')} /></Field>
            <button className="btn">Simpan</button>
          </form>
        </Modal>
      )}
    </>
  );
}
