import { Routes, Route, Navigate } from 'react-router-dom';
import { getUser, getToken } from './api.js';
import Katalog from './pages/Katalog.jsx';
import Lacak from './pages/Lacak.jsx';
import Login from './pages/Login.jsx';
import Layout from './pages/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import Suppliers from './pages/Suppliers.jsx';
import Stock from './pages/Stock.jsx';
import Purchases from './pages/Purchases.jsx';
import Sales from './pages/Sales.jsx';
import Nota from './pages/Nota.jsx';
import Orders from './pages/Orders.jsx';
import Reports from './pages/Reports.jsx';
import History from './pages/History.jsx';
import Alerts from './pages/Alerts.jsx';
import Pesan from './pages/Pesan.jsx';

// NFR-01: pelanggan/anonim tidak bisa masuk area internal; peran dicek di klien dan server.
function Guard({ roles, children }) {
  const user = getUser();
  if (!getToken() || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/admin" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Katalog />} />
      <Route path="/pesan" element={<Pesan />} />
      <Route path="/lacak" element={<Lacak />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin" element={<Guard><Layout /></Guard>}>
        <Route index element={<Dashboard />} />
        <Route path="produk" element={<Guard roles={['Admin']}><Products /></Guard>} />
        <Route path="pemasok" element={<Guard roles={['Admin']}><Suppliers /></Guard>} />
        <Route path="stok" element={<Guard roles={['Admin']}><Stock /></Guard>} />
        <Route path="pembelian" element={<Guard roles={['Admin']}><Purchases /></Guard>} />
        <Route path="penjualan" element={<Guard roles={['Admin']}><Sales /></Guard>} />
        <Route path="nota/:id" element={<Nota />} />
        <Route path="pesanan" element={<Guard roles={['Admin']}><Orders /></Guard>} />
        <Route path="laporan" element={<Guard roles={['Pemilik', 'Admin']}><Reports /></Guard>} />
        <Route path="riwayat" element={<Guard roles={['Pemilik', 'Admin']}><History /></Guard>} />
        <Route path="peringatan" element={<Guard roles={['Pemilik', 'Admin']}><Alerts /></Guard>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
