import { useEffect, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { api, getUser } from '../api.js';
import { rupiah, tgl, num } from '../utils.js';
import { Alert, PageHeader, useMsg } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

// FR-07 Mencetak Nota Penjualan (A7 · Nota Penjualan)
export default function Nota() {
  const { id } = useParams();
  const baru = useLocation().state?.baru;
  const [s, setS] = useState(null);
  const { msg, err } = useMsg();
  const user = getUser();

  useEffect(() => { api.get(`/sales/${id}`).then(setS).catch(err); }, [id, err]);

  function whatsapp() {
    const teks = `Nota ${s.noNota} - PD. Hikmah\n${s.items.map((i) => `${i.nama} ${num(i.qty)} ${i.satuan} x ${num(i.harga)} = ${num(i.subtotal)}`).join('\n')}\nTotal: ${rupiah(s.total)}\nTerima kasih telah berbelanja!`;
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, '_blank');
  }

  return (
    <>
      <PageHeader title="Nota Penjualan" subtitle={s ? (baru ? `Transaksi ${s.noNota} berhasil disimpan` : `Transaksi ${s.noNota}`) : ''}>
        {user.role === 'Admin' && <Link className="btn alt" to="/admin/penjualan">Penjualan Baru</Link>}
        <button className="btn" disabled={!s} onClick={() => window.print()}>Cetak Nota</button>
      </PageHeader>
      <Alert msg={msg} />
      {s && (
        <div className="split notawrap">
          <div className="nota">
            <h2>PD. HIKMAH</h2>
            <div className="c">Pasar Cikurubuk, Tasikmalaya<br />Ikan Asin Grosir &amp; Eceran</div>
            <hr />
            <div className="l"><span>No. Nota</span><b>{s.noNota}</b></div>
            <div className="l"><span>Tanggal</span><b>{tgl(s.createdAt)}</b></div>
            <div className="l"><span>Kasir</span><b>{s.createdBy?.nama || '-'}</b></div>
            {s.pelanggan && s.pelanggan !== 'Umum' && <div className="l"><span>Pelanggan</span><b>{s.pelanggan}</b></div>}
            <hr />
            {s.items.map((i, k) => (
              <div key={k} className="item">
                <div>{i.nama}<small>{num(i.qty)} {i.satuan} x {num(i.harga)}</small></div>
                <div>{num(i.subtotal)}</div>
              </div>
            ))}
            <hr />
            <div className="l"><b>TOTAL</b><b className="tot">{rupiah(s.total)}</b></div>
            <div className="l"><span>{s.pembayaran.metode}</span><span>{rupiah(s.pembayaran.bayar)}</span></div>
            {s.pembayaran.status === 'Lunas'
              ? <div className="l"><span>Kembali</span><span>{rupiah(s.kembalian)}</span></div>
              : <div className="l"><span>Sisa tagihan</span><span>{rupiah(Math.max(0, s.total - s.pembayaran.bayar))}</span></div>}
            <hr />
            <div className="c" style={{ color: 'var(--ink)', fontWeight: 600 }}>Terima kasih telah berbelanja!</div>
            <div className="c" style={{ marginTop: 6 }}>Barang yang sudah dibeli tidak dapat dikembalikan.</div>
          </div>

          <div className="no-print">
            <div className="card">
              <span className="checkcircle"><Icon name="check" size={28} /></span>
              <h2 style={{ fontSize: 22 }}>{baru ? 'Transaksi berhasil disimpan' : 'Transaksi tercatat'}</h2>
              <p className="muted" style={{ margin: '8px 0 18px' }}>Nota siap dicetak. Stok produk telah dikurangi otomatis.</p>
              <div className="row">
                <button className="btn" onClick={() => window.print()}>Cetak Nota</button>
                <button className="btn alt" onClick={() => window.print()}>Unduh PDF</button>
                <button className="btn alt" onClick={whatsapp}>Kirim via WhatsApp</button>
              </div>
            </div>
            <div className="card">
              <h2>Perubahan Stok</h2>
              {(s.perubahanStok || []).map((h) => (
                <div className="lrow" key={h._id}>
                  <div><span className="strong">{h.nama}</span><span className="sub">{num(h.stokSebelum)} → {num(h.stokSesudah)} {h.satuan}</span></div>
                  <span className="minus">{num(h.perubahan)} {h.satuan}</span>
                </div>
              ))}
              {(!s.perubahanStok || s.perubahanStok.length === 0) && <p className="muted">Tidak ada data perubahan stok.</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
