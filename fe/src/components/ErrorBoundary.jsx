import { Component } from 'react';

// Mencegah layar putih: tampilkan pesan galat jika sebuah halaman gagal dirender.
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{ maxWidth: 520, margin: '12vh auto', padding: 24, fontFamily: 'inherit' }}>
        <h2>Terjadi kesalahan pada halaman</h2>
        <p style={{ color: '#7a7f80', margin: '8px 0 16px' }}>{String(this.state.error.message || this.state.error)}</p>
        <button className="btn" onClick={() => { window.location.href = '/login'; }}>Kembali ke Login</button>
      </div>
    );
  }
}
