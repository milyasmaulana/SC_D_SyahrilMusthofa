import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { num } from '../utils.js';
import { Alert, PageHeader, Tabs, useMsg } from '../components/ui.jsx';
import Icon, { ProductIcon } from '../components/icons.jsx';

// FR-13 Peringatan Stok Menipis (O4 · Peringatan Stok Menipis)
export default function Alerts() {
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState('semua');
  const { msg, err } = useMsg();

  useEffect(() => { api.get('/alerts/low-stock').then(setRows).catch(err); }, [err]);

  const habis = rows.filter((p) => p.stok <= 0);
  const menipis = rows.filter((p) => p.stok > 0);
  const shown = tab === 'semua' ? rows : tab === 'menipis' ? menipis : habis;

  return (
    <>
      <PageHeader title="Peringatan Stok" subtitle="Produk dengan stok di bawah batas minimum">
        <button className="btn alt" onClick={() => window.print()}>Cetak Daftar</button>
      </PageHeader>
      <Alert msg={msg} />
      {rows.length > 0 ? (
        <div className="banner">
          <span className="ic"><Icon name="alert" /></span>
          <div><b>{rows.length} produk perlu segera diisi ulang</b>
            <span>{menipis.length} produk menipis dan {habis.length} produk habis. Segera hubungi pemasok.</span></div>
        </div>
      ) : (
        <div className="banner soft"><span className="ic"><Icon name="check" /></span><div><b>Semua stok aman</b><span>Tidak ada produk di bawah batas minimum.</span></div></div>
      )}
      <Tabs value={tab} onChange={setTab} tabs={[{ key: 'semua', label: 'Semua', count: rows.length }, { key: 'menipis', label: 'Menipis', count: menipis.length }, { key: 'habis', label: 'Habis', count: habis.length }]} />

      <div className="alertgrid">
        {shown.map((p) => {
          const isHabis = p.stok <= 0;
          const pct = Math.max(isHabis ? 1.5 : 4, Math.min(100, (p.stok / (p.stokMinimum || 1)) * 100));
          return (
            <div className="acard" key={p._id}>
              <div className="top">
                <ProductIcon size={52} />
                <div className="t"><b>{p.nama}</b><span className="muted">{p.kode}</span></div>
                <span className={`badge ${isHabis ? 'bad' : 'warn'}`}>{isHabis ? 'Habis' : 'Menipis'}</span>
              </div>
              <div className="bigq"><span>Stok saat ini</span>
                <span><b style={{ color: isHabis ? 'var(--red)' : 'var(--amber)' }}>{num(p.stok)} {p.satuan}</b> <small>/ min {num(p.stokMinimum)} {p.satuan}</small></span></div>
              <div className={`bar ${isHabis ? 'red' : ''}`}><i style={{ width: `${pct}%` }} /></div>
              <div className="foot">
                <div><small>Pemasok terakhir</small><b>{p.pemasokTerakhir || 'Belum ada pembelian'}</b></div>
                <span className="saran">Saran beli: {num(p.saranBeli)} {p.satuan}</span>
              </div>
            </div>
          );
        })}
      </div>
      {shown.length === 0 && rows.length > 0 && <p className="muted">Tidak ada produk pada kategori ini.</p>}
    </>
  );
}
