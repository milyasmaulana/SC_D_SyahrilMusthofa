import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getUser, clearSession } from '../api.js';
import Icon from '../components/icons.jsx';

// Menu mengikuti desain: Admin (7 menu) dan Pemilik (4 menu)
const MENUS = {
  Admin: [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/produk', label: 'Data Produk', icon: 'fish' },
    { to: '/admin/pemasok', label: 'Data Pemasok', icon: 'users' },
    { to: '/admin/stok', label: 'Stok', icon: 'box' },
    { to: '/admin/pembelian', label: 'Pembelian', icon: 'truck' },
    { to: '/admin/penjualan', label: 'Penjualan', icon: 'cart' },
    { to: '/admin/pesanan', label: 'Pesanan', icon: 'clipboard' },
  ],
  Pemilik: [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/laporan', label: 'Laporan', icon: 'file' },
    { to: '/admin/riwayat', label: 'Riwayat Transaksi', icon: 'clock' },
    { to: '/admin/peringatan', label: 'Peringatan Stok', icon: 'bell' },
  ],
};

export default function Layout() {
  const nav = useNavigate();
  const user = getUser();
  const [open, setOpen] = useState(false);
  const logout = () => { clearSession(); nav('/login'); };
  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brandrow">
          <span className="logo"><Icon name="fish" size={26} /></span>
          <div><b>PD. Hikmah</b><small>Panel {user.role}</small></div>
        </div>
        <button className="menu-toggle" onClick={() => setOpen(!open)} aria-label="Menu"><Icon name="menu" /></button>
        <nav onClick={() => setOpen(false)}>
          <div className="menulabel">MENU</div>
          {MENUS[user.role].map((m) => (
            <NavLink key={m.to} to={m.to} end={m.end}><Icon name={m.icon} />{m.label}</NavLink>
          ))}
        </nav>
        <div className="bottom">
          <div className="userbox">
            <span className="avatar">{user.nama.charAt(0).toUpperCase()}</span>
            <div><b>{user.nama}</b><small>{user.role}</small></div>
          </div>
          <button className="logoutbtn" onClick={logout}><Icon name="logout" />Keluar</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
