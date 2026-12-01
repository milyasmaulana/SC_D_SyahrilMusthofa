import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, num } from '../utils.js';
import { Alert, useMsg } from '../components/ui.jsx';
import { ProductIcon } from '../components/icons.jsx';
import { PublicHeader, PublicFooter } from '../components/PublicShell.jsx';

// FR-08 Melihat Katalog Produk (02 · Katalog Produk)
export default function Katalog() {
  const nav = useNavigate();
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState('Semua');
  const { msg, err } = useMsg();

  useEffect(() => { api.get('/catalog').then(setProducts).catch(err); }, [err]);

  const jenis = useMemo(() => ['Semua', ...new Set(products.map((p) => p.jenis).filter(Boolean))], [products]);
  const shown = products.filter((p) => filter === 'Semua' || p.jenis === filter);

  return (
    <>
      <PublicHeader />
      <section className="hero">
        <div className="hero-in">
          <span className="eyebrow">Pasar Cikurubuk, Tasikmalaya</span>
          <h1>Ikan asin pilihan, langsung dari PD. Hikmah.</h1>
          <p>Grosir maupun eceran. Cek ketersediaan stok, buat pesanan dari rumah, dan pantau statusnya kapan saja.</p>
          <div className="row" style={{ marginTop: 24 }}>
            <Link className="btn" to="/pesan">Buat Pesanan</Link>
            <Link className="btn alt" to="/lacak">Cek Status Pesanan</Link>
          </div>
          <div className="chips">
            <div className="chip"><b>Stok real-time</b><span>Diperbarui otomatis</span></div>
            <div className="chip"><b>Grosir &amp; eceran</b><span>Satuan kg, bal, dus</span></div>
          </div>
        </div>
      </section>

      <div className="pub-narrow" style={{ maxWidth: 1100 }}>
        <div className="row spread">
          <div><h1 style={{ fontSize: 26 }}>Katalog Produk</h1><p className="muted">Harga dan ketersediaan stok diperbarui langsung dari gudang.</p></div>
          <span className="muted">Menampilkan {shown.length} dari {products.length} produk</span>
        </div>
        <Alert msg={msg} />
        <div className="filters">{jenis.map((j) => <button key={j} className={filter === j ? 'on' : ''} onClick={() => setFilter(j)}>{j}</button>)}</div>
        <div className="products">
          {shown.map((p) => (
            <div className="product" key={p._id}>
              <ProductIcon size={46} />
              <div className="name">{p.nama}</div>
              <div className="muted">{p.jenis} · {p.kode}</div>
              <div className="price">{rupiah(p.harga)} <small className="muted" style={{ fontWeight: 500 }}>/ {p.satuan}</small></div>
              {p.tersedia ? <span className="badge ok">Stok {num(p.stok)} {p.satuan}</span> : <span className="badge bad">Stok habis</span>}
              <div style={{ marginTop: 14 }}>
                <button className="btn sm" disabled={!p.tersedia} onClick={() => nav(`/pesan?produk=${p._id}`)}>Pesan</button>
              </div>
            </div>
          ))}
          {shown.length === 0 && <p className="muted">Produk tidak ditemukan.</p>}
        </div>

        <h2 style={{ fontSize: 22, margin: '56px 0 0' }}>Cara memesan, mudah dalam 3 langkah</h2>
        <div className="steps3">
          <div className="step"><span className="n">1</span><b>Pilih produk</b><span className="muted">Lihat katalog dan cek ketersediaan stok sebelum memesan.</span></div>
          <div className="step"><span className="n">2</span><b>Isi pesanan</b><span className="muted">Tentukan jumlah, isi data kontak, dan pilih metode pengambilan atau pengiriman.</span></div>
          <div className="step"><span className="n">3</span><b>Pantau status</b><span className="muted">Simpan nomor pesanan Anda, lalu cek perkembangannya kapan saja.</span></div>
        </div>
      </div>
      <PublicFooter />
    </>
  );
}
