import { useState, useCallback } from 'react';

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="row spread" style={{ marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>{title}</h2>
          <button className="btn alt sm" onClick={onClose}>Tutup</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return <div className="field"><label>{label}</label>{children}</div>;
}

export function Alert({ msg }) {
  if (!msg) return null;
  return <div className={`alert ${msg.type === 'ok' ? 'good' : 'err'}`}>{msg.text}</div>;
}

// Hook pesan sukses/gagal
export function useMsg() {
  const [msg, setMsg] = useState(null);
  const ok = useCallback((text) => setMsg({ type: 'ok', text }), []);
  const err = useCallback((e) => setMsg({ type: 'err', text: e.message || String(e) }), []);
  const clear = useCallback(() => setMsg(null), []);
  return { msg, ok, err, clear };
}

// Judul halaman + subjudul + aksi di kanan, seperti pada desain
export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="page-head no-print">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="row">{children}</div>}
    </div>
  );
}

// tabs: [{ key, label, count? }]
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs no-print">
      {tabs.map((t) => (
        <button key={t.key} className={value === t.key ? 'on' : ''} onClick={() => onChange(t.key)}>
          {t.label}{t.count !== undefined ? ` (${t.count})` : ''}
        </button>
      ))}
    </div>
  );
}

export function Seg({ options, value, onChange, full }) {
  return (
    <div className={`seg${full ? ' full' : ''}`}>
      {options.map(([k, label]) => <button type="button" key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{label}</button>)}
    </div>
  );
}

// Paginasi sisi klien. Pakai: const { slice, pager } = paginate(rows, page, setPage, 8, 'transaksi')
export function paginate(rows, page, setPage, size, noun) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const from = (cur - 1) * size;
  const slice = rows.slice(from, from + size);
  const nums = [];
  for (let i = Math.max(1, cur - 1); i <= Math.min(pages, Math.max(3, cur + 1)); i++) nums.push(i);
  const pager = (
    <div className="pager no-print">
      <span>{rows.length === 0 ? `Tidak ada ${noun}` : `Menampilkan ${from + 1}–${from + slice.length} dari ${rows.length} ${noun}`}</span>
      <div className="pg">
        <button disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹</button>
        {nums.map((n) => <button key={n} className={n === cur ? 'on' : ''} onClick={() => setPage(n)}>{n}</button>)}
        <button disabled={cur >= pages} onClick={() => setPage(cur + 1)}>›</button>
      </div>
    </div>
  );
  return { slice, pager };
}

export const statusBadge = (s) => {
  const map = { Lunas: 'ok', Diterima: 'ok', Selesai: 'ok', 'Belum Lunas': 'warn', Menunggu: 'warn', Baru: 'tan', Dikonfirmasi: 'info', Diproses: 'info', Dibatalkan: 'bad' };
  return <span className={`badge ${map[s] || ''}`}>{s}</span>;
};

export const sumberBadge = (s) => <span className={`badge ${s === 'Toko' ? 'tan' : s === 'WhatsApp' ? 'ok' : 'info'}`}>{s}</span>;
