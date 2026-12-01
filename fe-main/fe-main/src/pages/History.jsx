import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, tgl, num, downloadCSV } from '../utils.js';
import { Alert, PageHeader, Tabs, paginate, statusBadge, useMsg } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const TABS = [{ key: 'sales', label: 'Penjualan' }, { key: 'purchases', label: 'Pembelian' }, { key: 'stock', label: 'Mutasi Stok' }];
const JENIS = { Penjualan: ['Keluar', 'bad'], Pembelian: ['Masuk', 'ok'], Penyesuaian: ['Opname', 'info'], Pembatalan: ['Masuk', 'ok'] };
const fmt = (d) => d.toLocaleDateString('sv-SE');
const PERIODE = {
  bulan: ['Bulan ini', () => { const n = new Date(); return [fmt(new Date(n.getFullYear(), n.getMonth(), 1)), fmt(n)]; }],
  lalu: ['Bulan lalu', () => { const n = new Date(); return [fmt(new Date(n.getFullYear(), n.getMonth() - 1, 1)), fmt(new Date(n.getFullYear(), n.getMonth(), 0))]; }],
  d30: ['30 hari terakhir', () => { const n = new Date(); const s = new Date(n); s.setDate(n.getDate() - 30); return [fmt(s), fmt(n)]; }],
  semua: ['Semua waktu', () => ['', '']],
};
const wkt = (d) => { const x = new Date(d); return `${x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} · ${String(x.getHours()).padStart(2, '0')}.${String(x.getMinutes()).padStart(2, '0')}`; };

// FR-14 Melihat Riwayat Transaksi (O3 · Riwayat Transaksi)
export default function History() {
  const [tab, setTab] = useState('stock');
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState('');
  const [jenis, setJenis] = useState('');
  const [periode, setPeriode] = useState('bulan');
  const [page, setPage] = useState(1);
  const { msg, err, clear } = useMsg();

  useEffect(() => {
    clear(); setRows([]); setPage(1);
    const [f, t] = PERIODE[periode][1]();
    api.get(`/history/${tab}?from=${f}&to=${t}`).then(setRows).catch(err);
  }, [tab, periode]); // eslint-disable-line

  const filtered = useMemo(() => rows.filter((r) => {
    const hay = `${r.nama || ''} ${r.referensi || ''} ${r.noNota || ''} ${r.noPembelian || ''} ${r.pelanggan || ''} ${r.supplierNama || ''} ${r.noFaktur || ''}`.toLowerCase();
    if (q && !hay.includes(q.toLowerCase())) return false;
    if (tab === 'stock' && jenis && JENIS[r.jenis][0] !== jenis) return false;
    return true;
  }), [rows, q, jenis, tab]);
  const { slice, pager } = paginate(filtered, page, setPage, 8, tab === 'stock' ? 'mutasi' : 'transaksi');

  function unduh() {
    if (tab === 'stock') downloadCSV('riwayat-mutasi-stok.csv', [['Waktu', 'Jenis', 'Produk', 'Referensi', 'Jumlah', 'Stok Akhir', 'Oleh'], ...filtered.map((r) => [tgl(r.createdAt), JENIS[r.jenis][0], r.nama, r.referensi, r.perubahan, r.stokSesudah, r.createdBy?.nama || ''])]);
    else if (tab === 'sales') downloadCSV('riwayat-penjualan.csv', [['Waktu', 'Nota', 'Pelanggan', 'Total', 'Pembayaran', 'Oleh'], ...filtered.map((r) => [tgl(r.createdAt), r.noNota, r.pelanggan, r.total, `${r.pembayaran.status} ${r.pembayaran.metode}`, r.createdBy?.nama || ''])]);
    else downloadCSV('riwayat-pembelian.csv', [['Waktu', 'No', 'Pemasok', 'Total', 'Status', 'Oleh'], ...filtered.map((r) => [tgl(r.createdAt), r.noPembelian, r.supplierNama, r.total, r.status, r.createdBy?.nama || ''])]);
  }

  return (
    <>
      <PageHeader title="Riwayat Transaksi" subtitle="Telusuri riwayat penjualan, pembelian, dan mutasi stok">
        <button className="btn alt" onClick={unduh}>Unduh Riwayat</button>
      </PageHeader>
      <Tabs tabs={TABS} value={tab} onChange={(k) => { setTab(k); setQ(''); setJenis(''); }} />
      <Alert msg={msg} />

      <div className="row no-print" style={{ alignItems: 'flex-end', marginBottom: 20 }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <label>Cari produk atau referensi</label>
          <div className="searchbox"><Icon name="search" size={18} /><input placeholder="Cari produk, no. nota, atau no. faktur…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        </div>
        {tab === 'stock' && (
          <div style={{ width: 220 }}><label>Jenis mutasi</label>
            <select value={jenis} onChange={(e) => { setJenis(e.target.value); setPage(1); }}><option value="">Semua jenis</option><option>Masuk</option><option>Keluar</option><option>Opname</option></select></div>
        )}
        <div style={{ width: 220 }}><label>Periode</label>
          <select value={periode} onChange={(e) => setPeriode(e.target.value)}>{Object.entries(PERIODE).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select></div>
      </div>

      <div className="card flush"><div className="table-wrap">
        {tab === 'stock' && <table>
          <thead><tr><th>Waktu</th><th>Jenis</th><th>Produk</th><th>Jumlah</th><th>Stok Akhir</th><th>Oleh</th></tr></thead>
          <tbody>{slice.map((r) => {
            const [lbl, cls] = JENIS[r.jenis] || ['-', ''];
            const sat = r.satuan ? ` ${r.satuan}` : '';
            return (
              <tr key={r._id}><td className="muted">{wkt(r.createdAt)}</td><td><span className={`badge ${cls}`}>{lbl}</span></td>
                <td><span className="strong">{r.nama}</span><span className="sub">{r.referensi}</span></td>
                <td className={r.jenis === 'Penyesuaian' ? 'opname' : r.perubahan < 0 ? 'minus' : 'plus'}>{r.perubahan > 0 ? '+' : ''}{num(r.perubahan)}{sat}</td>
                <td className="strong">{num(r.stokSesudah)}{sat}</td><td className="muted">{r.createdBy?.nama || '-'}</td></tr>
            );
          })}</tbody>
        </table>}
        {tab === 'sales' && <table>
          <thead><tr><th>Waktu</th><th>No. Nota</th><th>Pelanggan</th><th>Total</th><th>Pembayaran</th><th>Oleh</th><th></th></tr></thead>
          <tbody>{slice.map((r) => <tr key={r._id}><td className="muted">{wkt(r.createdAt)}</td><td className="strong">{r.noNota}</td><td>{r.pelanggan}</td><td className="strong">{rupiah(r.total)}</td>
            <td>{statusBadge(r.pembayaran.status)} <span className="muted">{r.pembayaran.metode}</span></td><td className="muted">{r.createdBy?.nama || '-'}</td><td><Link to={`/admin/nota/${r._id}`}>Nota</Link></td></tr>)}</tbody>
        </table>}
        {tab === 'purchases' && <table>
          <thead><tr><th>Waktu</th><th>No. Pembelian</th><th>Pemasok</th><th>Total</th><th>Status</th><th>Oleh</th></tr></thead>
          <tbody>{slice.map((r) => <tr key={r._id}><td className="muted">{wkt(r.tanggal || r.createdAt)}</td><td><span className="strong">{r.noPembelian}</span>{r.noFaktur && <span className="sub">Faktur {r.noFaktur}</span>}</td><td>{r.supplierNama}</td><td className="strong">{rupiah(r.total)}</td><td>{statusBadge(r.status)}</td><td className="muted">{r.createdBy?.nama || '-'}</td></tr>)}</tbody>
        </table>}
        {filtered.length === 0 && <p className="muted" style={{ padding: 24 }}>Belum ada data pada periode ini.</p>}
      </div>{pager}</div>
    </>
  );
}
