import { NavLink, Link } from 'react-router-dom';
import Icon from './icons.jsx';

export function PublicHeader() {
  return (
    <header className="pub-head">
      <Link to="/" className="brandrow" style={{ color: 'inherit' }}>
        <span className="logo"><Icon name="fish" size={26} /></span>
        <div><b>PD. Hikmah</b><small>Pasar Cikurubuk, Tasikmalaya</small></div>
      </Link>
      <nav>
        <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>Katalog</NavLink>
        <NavLink to="/pesan" className={({ isActive }) => (isActive ? 'active' : '')}>Buat Pesanan</NavLink>
        <NavLink to="/lacak" className={({ isActive }) => (isActive ? 'active' : '')}>Cek Status Pesanan</NavLink>
        <Link to="/login" className="cta">Masuk Staf</Link>
      </nav>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="footer">
      <div className="footer-in">
        <div><b>PD. Hikmah</b>Perdagangan ikan asin grosir dan eceran di Pasar Cikurubuk, Tasikmalaya.</div>
        <div><b>Alamat</b>Pasar Cikurubuk<br />Tasikmalaya, Jawa Barat</div>
        <div><b>Jam Operasional</b>Setiap hari<br />05.00 – 15.00 WIB</div>
        <div><b>Kontak</b>WhatsApp: 0812-xxxx-xxxx<br />Pesanan via WhatsApp diterima</div>
      </div>
    </footer>
  );
}
