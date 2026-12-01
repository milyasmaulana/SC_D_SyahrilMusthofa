import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { rupiah, num } from '../utils.js';
import { Alert, statusBadge, useMsg } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';
import { PublicHeader, PublicFooter } from '../components/PublicShell.jsx';

const STEPS = [
  { s: 'Baru', title: 'Pesanan dibuat', desc: 'Pesanan Anda berhasil tercatat di sistem.' },
  { s: 'Dikonfirmasi', title: 'Dikonfirmasi admin', desc: 'Stok tersedia dan pesanan telah dikonfirmasi.' },
  { s: 'Diproses', title: 'Sedang diproses', desc: 'Pesanan sedang disiapkan di gudang.' },
  { s: 'Selesai', title: 'Selesai', desc: 'Pesanan siap diambil atau telah dikirim.' },
];
const wkt = (d) => { const x = new Date(d); return `${x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} · ${String(x.getHours()).padStart(2, '0')}.${String(x.getMinutes()).padStart(2, '0')}`; };

// FR-11 Melihat Status Pesanan (04 · Cek Status Pesanan)
export default function Lacak() {
  const [params] = useSearchParams();
  const [no, setNo] = useState(params.get('no') || '');
  const [order, setOrder] = useState(null);
  const { msg, err, clear } = useMsg();

  async function cari(e, value = no) {
    e?.preventDefault(); clear(); setOrder(null);
    if (!value.trim()) return;
    try { setOrder(await api.get(`/orders/track/${encodeURIComponent(value.trim())}`)); } catch (x) { err(x); }
  }
  useEffect(() => { if (params.get('no')) cari(null, params.get('no')); /* eslint-disable-next-line */ }, []);

  const at = (s) => order?.riwayatStatus?.find((h) => h.status === s)?.at;
  const idx = order ? STEPS.findIndex((x) => x.s === order.status) : -1;

  return (
    <>
      <PublicHeader />
      <div className="pub-narrow">
        <h1>Cek Status Pesanan</h1>
        <p className="muted" style={{ margin: '4px 0 18px' }}>Masukkan nomor pesanan yang Anda terima saat membuat pesanan.</p>
        <form className="row" onSubmit={cari} style={{ marginBottom: 20, flexWrap: 'nowrap' }}>
          <input style={{ flex: 1 }} placeholder="Contoh: ORD-20261129-014" value={no} onChange={(e) => setNo(e.target.value)} />
          <button className="btn">Cek Status</button>
        </form>
        <Alert msg={msg} />
        {order && (
          <div className="split" style={{ gridTemplateColumns: 'minmax(0,1fr) 340px' }}>
            <div className="card">
              <div className="row spread"><h2 style={{ margin: 0 }}>Pesanan {order.noPesanan}</h2>{statusBadge(order.status)}</div>
              <p className="muted" style={{ margin: '4px 0 14px' }}>Dibuat {wkt(order.createdAt)}</p>
              <div className="sumrow">Pelanggan<b>{order.pelanggan}</b></div>
              <div className="sumrow">Metode<b>{order.metode}</b></div>
              <div className="sumrow">Total<b>{rupiah(order.total)}</b></div>

              {order.status === 'Dibatalkan' ? (
                <div className="alert err" style={{ marginTop: 16 }}>Pesanan ini telah dibatalkan. Hubungi admin bila ada pertanyaan.</div>
              ) : (
                <ul className="timeline">
                  {STEPS.map((st, i) => {
                    const state = i < idx || (i === idx && st.s === 'Selesai') ? 'done' : i === idx ? 'now' : 'wait';
                    const time = at(st.s);
                    return (
                      <li key={st.s} className={state}>
                        <span className="dot">{state === 'done' && <Icon name="check" size={14} />}</span>
                        <b>{st.title}</b>
                        <span className="muted">{time ? `${wkt(time)} — ` : state === 'wait' ? 'Menunggu — ' : ''}{st.desc}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div>
              <div className="card">
                <h2>Rincian Pesanan</h2>
                {order.items.map((i, k) => (
                  <div className="lrow" key={k}><div><span className="strong">{i.nama}</span><span className="sub">{num(i.qty)} {i.satuan} × {rupiah(i.harga)}</span></div><b>{rupiah(i.subtotal)}</b></div>
                ))}
                <div className="sumrow total">Total<b>{rupiah(order.total)}</b></div>
              </div>
              <div className="card"><b>Butuh bantuan?</b><p className="muted" style={{ marginTop: 4 }}>Hubungi admin via WhatsApp: 0812-xxxx-xxxx</p></div>
            </div>
          </div>
        )}
      </div>
      <PublicFooter />
    </>
  );
}
