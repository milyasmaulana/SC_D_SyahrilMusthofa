import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getUser } from '../api.js';
import { rupiah, num } from '../utils.js';
import { PageHeader, statusBadge } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

const juta = (n) => (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 });
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function Bars({ data, keys, label }) {
  const max = Math.max(1, ...data.flatMap((d) => keys.map((k) => d[k])));
  return (
    <div className="chart">
      {data.map((d, i) => (
        <div className="col" key={i}>
          <div className="bars">
            {keys.map((k, j) => (
              <div key={k} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', width: '100%' }}>
                {keys.length === 1 && <span className="val">{juta(d[k])}</span>}
                <div className={j === 0 ? 'b1' : 'b2'} style={{ height: `${(d[k] / max) * 80}%` }} title={rupiah(d[k])} />
              </div>
            ))}
          </div>
          <span>{label(d)}</span>
        </div>
      ))}
    </div>
  );
}

// A1 · Dashboard Admin dan O1 · Dashboard Pemilik
export default function Dashboard() {
  const user = getUser();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  // Data diberi nilai bawaan agar halaman tidak rusak jika server mengirim bentuk data yang berbeda/lama.
  const normalize = (r = {}) => ({
    penjualanHariIni: { total: 0, jumlah: 0 }, penjualanBulanIni: { total: 0, jumlah: 0 }, pembelianBulanIni: { total: 0, jumlah: 0 },
    produk: 0, pesananBaru: 0, jumlahMenipis: 0, jumlahHabis: 0,
    penjualan7Hari: [], penjualanVsPembelian: [], pesananTerbaru: [], aktivitasStok: [], stokMenipis: [], terlaris: [], lambat: [],
    ...r,
  });
  useEffect(() => { api.get('/dashboard').then((r) => setD(normalize(r))).catch((e) => setError(e.message)); }, []); // eslint-disable-line
  if (error) return <><PageHeader title="Dashboard" subtitle="Data dashboard tidak dapat dimuat" /><div className="alert err">{error}</div></>;
  if (!d) return <PageHeader title="Dashboard" subtitle="Memuat…" />;

  if (user.role === 'Pemilik') {
    const peringatan = d.jumlahMenipis + d.jumlahHabis;
    return (
      <>
        <PageHeader title="Dashboard" subtitle={`Ringkasan kondisi usaha · ${new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`} />
        {peringatan > 0 && (
          <div className="banner">
            <span className="ic"><Icon name="alert" /></span>
            <div style={{ flex: 1 }}><b>{d.jumlahMenipis} produk berada di bawah batas stok minimum dan {d.jumlahHabis} produk sudah habis.</b></div>
            <Link className="btn sand sm" to="/admin/peringatan">Lihat peringatan</Link>
          </div>
        )}
        <div className="stats">
          <div className="stat"><div className="l">Penjualan bulan ini</div><div className="v">{rupiah(d.penjualanBulanIni.total)}</div><div className="d">{d.penjualanBulanIni.jumlah} transaksi</div></div>
          <div className="stat"><div className="l">Pembelian bulan ini</div><div className="v">{rupiah(d.pembelianBulanIni.total)}</div><div className="d">dari pemasok</div></div>
          <div className="stat"><div className="l">Penjualan hari ini</div><div className="v">{rupiah(d.penjualanHariIni.total)}</div><div className="d">{d.penjualanHariIni.jumlah} transaksi</div></div>
        </div>
        <div className="dash2">
          <div className="card">
            <div className="row spread"><div><h2 style={{ margin: 0 }}>Penjualan vs Pembelian</h2><span className="muted">6 bulan terakhir · juta rupiah</span></div>
              <div className="legend"><span><i />Penjualan</span><span><i className="s" />Pembelian</span></div></div>
            <Bars data={d.penjualanVsPembelian} keys={['penjualan', 'pembelian']} label={(x) => BLN[new Date(x.bulan).getMonth()]} />
          </div>
          <div className="card">
            <div className="row spread"><h2 style={{ margin: 0 }}>Stok Menipis</h2><Link to="/admin/peringatan">Lihat semua</Link></div>
            {d.stokMenipis.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Semua stok aman.</p>}
            {d.stokMenipis.map((p) => (
              <div className="lrow" key={p._id}><span className="strong">{p.nama}</span><span className={p.stok <= 0 ? 'minus' : 'opname'}>{num(p.stok)} / {num(p.stokMinimum)} {p.satuan}</span></div>
            ))}
          </div>
        </div>
        <div className="dash2" style={{ marginTop: 20, gridTemplateColumns: '1fr 1fr' }}>
          <div className="card">
            <h2 style={{ marginBottom: 2 }}>Produk Lambat Terjual</h2><span className="muted">Terjual paling sedikit dalam 30 hari terakhir</span>
            {d.lambat.map((p) => <div className="lrow" key={p._id}><span className="strong">{p.nama}</span><span className="muted">{num(p.terjual)} {p.satuan} terjual · Stok {num(p.stok)} {p.satuan}</span></div>)}
            {d.lambat.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Belum ada data.</p>}
          </div>
          <div className="card">
            <h2>Produk Terlaris</h2>
            {d.terlaris.map((p, i) => <div className="lrow" key={p._id}><span><span className="rank">{i + 1}</span><span className="strong">{p.nama}</span></span><b>{num(p.terjual)} {p.satuan}</b></div>)}
            {d.terlaris.length === 0 && <p className="muted">Belum ada penjualan dalam 30 hari terakhir.</p>}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Ringkasan operasional toko · ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}`} />
      <div className="stats">
        <div className="stat"><div className="l">Penjualan hari ini</div><div className="v">{rupiah(d.penjualanHariIni.total)}</div><div className="d">{d.penjualanHariIni.jumlah} transaksi</div></div>
        <div className="stat"><div className="l">Pesanan baru</div><div className="v">{d.pesananBaru}</div><div className="d">menunggu konfirmasi</div></div>
        <div className="stat"><div className="l">Stok menipis / habis</div><div className="v">{d.jumlahMenipis + d.jumlahHabis}</div><div className="d">dari {d.produk} produk</div></div>
      </div>
      <div className="dash2">
        <div className="card">
          <h2 style={{ marginBottom: 2 }}>Penjualan 7 Hari Terakhir</h2><span className="muted">Dalam juta rupiah</span>
          <Bars data={d.penjualan7Hari} keys={['total']} label={(x) => HARI[new Date(x.tanggal).getDay()]} />
        </div>
        <div className="card">
          <div className="row spread"><h2 style={{ margin: 0 }}>Pesanan Terbaru</h2><Link to="/admin/pesanan">Lihat semua</Link></div>
          {d.pesananTerbaru.map((o) => (
            <div className="lrow" key={o._id}><div><span className="strong">{o.pelanggan}</span><span className="sub">{o.noPesanan}</span></div>{statusBadge(o.status)}</div>
          ))}
          {d.pesananTerbaru.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Belum ada pesanan.</p>}
        </div>
      </div>
      <div className="dash2" style={{ marginTop: 20 }}>
        <div className="card">
          <h2>Aktivitas Stok Terbaru</h2>
          {d.aktivitasStok.map((h) => (
            <div className="lrow" key={h._id}><div><span className="strong">{h.nama}</span><span className="sub">{h.jenis === 'Pembelian' ? 'Pembelian' : h.jenis === 'Penjualan' ? `Penjualan ${h.referensi}` : h.jenis}</span></div>
              <span className={h.perubahan < 0 ? 'minus' : 'plus'}>{h.perubahan > 0 ? '+' : '−'}{num(Math.abs(h.perubahan))} {h.satuan}</span></div>
          ))}
          {d.aktivitasStok.length === 0 && <p className="muted">Belum ada aktivitas stok.</p>}
        </div>
        <div className="card">
          <h2>Akses Cepat</h2>
          <div className="quick">
            <Link className="btn" to="/admin/penjualan">Catat Penjualan</Link>
            <Link className="btn alt" to="/admin/pembelian">Catat Pembelian</Link>
            <Link className="btn alt" to="/admin/pesanan">Kelola Pesanan</Link>
            <Link className="btn alt" to="/admin/stok">Penyesuaian Stok</Link>
          </div>
        </div>
      </div>
    </>
  );
}
