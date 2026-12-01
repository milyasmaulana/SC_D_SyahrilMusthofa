import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api, setSession } from '../api.js';
import { Alert, Field, useMsg } from '../components/ui.jsx';
import Icon from '../components/icons.jsx';

// FR-01 (01 · Login)
export default function Login() {
  const nav = useNavigate();
  const [f, setF] = useState({ username: '', password: '' });
  const [busy, setBusy] = useState(false);
  const { msg, err } = useMsg();

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { token, user } = await api.post('/auth/login', f);
      setSession(token, user);
      nav('/admin');
    } catch (x) { err(x); } finally { setBusy(false); }
  }

  return (
    <div className="login">
      <section className="brandpanel">
        <div className="brandrow">
          <span className="logo"><Icon name="fish" size={26} /></span>
          <div><b>PD. Hikmah</b><small style={{ color: '#c9d1d3' }}>Sistem Informasi Penjualan &amp; Persediaan</small></div>
        </div>
        <h2>Stok, pembelian, dan penjualan ikan asin — rapi dan real-time.</h2>
        <p style={{ color: '#c9d1d3', lineHeight: 1.6 }}>Tidak ada lagi catatan yang terpisah di rumah dan di toko. Semua data tersinkron dalam satu sistem.</p>
        <ul>
          <li><Icon name="check" size={18} />Laporan penjualan, pembelian, dan stok otomatis</li>
          <li><Icon name="check" size={18} />Peringatan saat stok produk menipis</li>
          <li><Icon name="check" size={18} />Nota penjualan siap cetak</li>
        </ul>
        <small style={{ color: '#8a99a1', marginTop: 'auto' }}>Pasar Cikurubuk, Tasikmalaya · © 2026 PD. Hikmah</small>
      </section>

      <section className="formpanel">
        <form onSubmit={submit}>
          <h1>Selamat datang kembali</h1>
          <p className="muted" style={{ margin: '6px 0 24px' }}>Masuk menggunakan akun Admin atau Pemilik.</p>
          <Alert msg={msg} />
          <Field label="Username"><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} autoFocus autoComplete="username" /></Field>
          <Field label="Password"><input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></Field>
          <div className="row spread" style={{ margin: '4px 0 20px' }}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'center', margin: 0, fontWeight: 500 }}><input type="checkbox" style={{ width: 'auto' }} /> Ingat saya</label>
            <span className="muted">Lupa sandi? Hubungi Pemilik</span>
          </div>
          <button className="btn block" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
          <div className="sw">
            <b>Anda pelanggan?</b>
            <p className="muted" style={{ marginTop: 2 }}>Tidak perlu login. <Link to="/">Lihat katalog dan buat pesanan.</Link></p>
          </div>
        </form>
      </section>
    </div>
  );
}
