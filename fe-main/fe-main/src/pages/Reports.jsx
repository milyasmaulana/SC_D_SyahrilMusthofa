import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { rupiah, tgl, num, today, monthStart } from '../utils.js';
import { Alert, Field, PageHeader, Seg, paginate, useMsg } from '../components/ui.jsx';

const TABS = [['sales', 'Penjualan'], ['purchases', 'Pembelian'], ['stock', 'Persediaan']];
const day = (d) => new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

function weekKey(d) { const x = new Date(d); const t = new Date(x); t.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return t.toISOString().slice(0, 10); }

// FR-12 Melihat dan Mengunduh Laporan (O2 · Laporan)
export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [group, setGroup] = useState('harian');
  const [data, setData] = useState(null);
  const [prev, setPrev] = useState(null);
  const [page, setPage] = useState(1);
  const { msg, err, clear } = useMsg();

  async function load() {
    clear(); setData(null); setPrev(null); setPage(1);
    try {
      if (tab === 'stock') { setData(await api.get('/reports/stock')); return; }
      setData(await api.get(`/reports/${tab}?from=${from}&to=${to}`));
      // Periode pembanding: rentang sama persis sebelum tanggal awal
      const len = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
      const pTo = new Date(from); pTo.setDate(pTo.getDate() - 1);
      const pFrom = new Date(pTo); pFrom.setDate(pTo.getDate() - len + 1);
      setPrev(await api.get(`/reports/${tab}?from=${pFrom.toLocaleDateString('sv-SE')}&to=${pTo.toLocaleDateString('sv-SE')}`));
    } catch (x) { err(x); }
  }
  useEffect(() => { load(); }, [tab]); // eslint-disable-line

  // Baris tabel: per transaksi (harian) atau diringkas per minggu / bulan
  const rows = useMemo(() => {
    if (!data || tab === 'stock') return [];
    if (group === 'harian') return data.rows;
    const map = new Map();
    for (const r of data.rows) {
      const k = group === 'mingguan' ? weekKey(r.createdAt) : new Date(r.createdAt).toISOString().slice(0, 7);
      const g = map.get(k) || { _id: k, key: k, jumlah: 0, total: 0 };
      g.jumlah += 1; g.total += r.total; map.set(k, g);
    }
    return [...map.values()].sort((a, b) => (a.key < b.key ? 1 : -1));
  }, [data, group, tab]);
  const { slice, pager } = paginate(rows, page, setPage, 8, tab === 'sales' ? 'transaksi' : 'pembelian');

  const label = tab === 'sales' ? 'penjualan' : 'pembelian';
  const periode = `${day(from)} – ${day(to)}`;
  const avg = data && data.jumlah ? Math.round(data.total / data.jumlah) : 0;
  const delta = prev && prev.total > 0 ? Math.round(((data.total - prev.total) / prev.total) * 100) : null;
  const periodLabel = (k) => group === 'bulanan' ? new Date(`${k}-01`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }) : `Minggu ${day(k)}`;

  return (
    <>
      <PageHeader title="Laporan" subtitle="Lihat, cetak, atau unduh laporan berdasarkan periode">
        <button className="btn alt" onClick={() => window.print()}>Cetak</button>
        <button className="btn" onClick={() => window.print()}>Unduh PDF</button>
      </PageHeader>

      <div className="card no-print">
        <div className="field"><label>Jenis Laporan</label>
          <Seg options={TABS} value={tab} onChange={setTab} /></div>
        {tab !== 'stock' && (
          <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 160 }}><Field label="Dari tanggal"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field></div>
            <div style={{ flex: 1, minWidth: 160 }}><Field label="Sampai tanggal"><input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>
            <div style={{ flex: 1, minWidth: 160 }}><Field label="Kelompokkan per">
              <select value={group} onChange={(e) => { setGroup(e.target.value); setPage(1); }}><option value="harian">Harian</option><option value="mingguan">Mingguan</option><option value="bulanan">Bulanan</option></select>
            </Field></div>
            <div className="field"><button className="btn" style={{ height: 44 }} onClick={load}>Tampilkan Laporan</button></div>
          </div>
        )}
      </div>
      <Alert msg={msg} />

      {data && tab === 'stock' && (
        <>
          <div className="stats">
            <div className="stat"><div className="l">Jenis produk</div><div className="v">{data.rows.length}</div><div className="d">tercatat di sistem</div></div>
            <div className="stat"><div className="l">Total nilai persediaan</div><div className="v">{rupiah(data.nilai)}</div><div className="d">stok × harga jual</div></div>
          </div>
          <div className="card flush"><div className="table-wrap"><table>
            <thead><tr><th>Kode</th><th>Produk</th><th className="num">Stok</th><th className="num">Harga</th><th className="num">Nilai Persediaan</th></tr></thead>
            <tbody>{data.rows.map((p) => <tr key={p._id}><td>{p.kode}</td><td className="strong">{p.nama}</td><td className="num">{num(p.stok)} {p.satuan}</td><td className="num">{rupiah(p.harga)}</td><td className="num strong">{rupiah(p.stok * p.harga)}</td></tr>)}</tbody>
          </table></div></div>
        </>
      )}

      {data && tab !== 'stock' && (
        <>
          <div className="stats" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <div className="stat"><div className="l">Total {label}</div><div className="v">{rupiah(data.total)}</div><div className="d">{periode}</div></div>
            <div className="stat"><div className="l">Jumlah transaksi</div><div className="v">{data.jumlah}</div><div className="d">transaksi tercatat</div></div>
            <div className="stat"><div className="l">Rata-rata per transaksi</div><div className="v">{rupiah(avg)}</div>
              <div className={`d ${delta === null ? '' : delta >= 0 ? 'up' : 'down'}`}>{delta === null ? 'Belum ada pembanding' : `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% dari periode sebelumnya`}</div></div>
          </div>

          <div className="card flush"><div className="table-wrap"><table>
            {group === 'harian' ? (
              <>
                <thead><tr><th>Tanggal</th><th>No. Transaksi</th><th>{tab === 'sales' ? 'Pelanggan' : 'Pemasok'}</th><th>Item</th><th>{tab === 'sales' ? 'Metode' : 'Status'}</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {slice.map((r) => (
                    <tr key={r._id}><td>{day(r.tanggal || r.createdAt)}</td><td className="strong">{r.noNota || r.noPembelian}</td><td>{r.pelanggan || r.supplierNama}</td>
                      <td className="muted">{r.items.length} produk</td><td>{r.pembayaran?.metode || r.status}</td><td className="num strong">{rupiah(r.total)}</td></tr>
                  ))}
                  {rows.length === 0 && <tr><td colSpan="6" className="muted">Tidak ada data pada periode ini.</td></tr>}
                </tbody>
              </>
            ) : (
              <>
                <thead><tr><th>Periode</th><th className="num">Jumlah transaksi</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {slice.map((g) => <tr key={g._id}><td className="strong">{periodLabel(g.key)}</td><td className="num">{g.jumlah}</td><td className="num strong">{rupiah(g.total)}</td></tr>)}
                  {rows.length === 0 && <tr><td colSpan="3" className="muted">Tidak ada data pada periode ini.</td></tr>}
                </tbody>
              </>
            )}
          </table></div>{pager}</div>
        </>
      )}
      <p className="muted" style={{ marginTop: 8 }}>PD. Hikmah, Pasar Cikurubuk, Tasikmalaya · Dicetak {tgl(new Date())}</p>
    </>
  );
}
