'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icons';
import { fmtMoney, fmtDate, fmtRut } from '@/lib/format';
import type { Invoice } from '@/lib/types';

const MONTHS = [
  { key: '2025-12', label: 'Diciembre 2025' },
  { key: '2026-01', label: 'Enero 2026' },
  { key: '2026-02', label: 'Febrero 2026' },
  { key: '2026-03', label: 'Marzo 2026' },
  { key: '2026-04', label: 'Abril 2026' },
  { key: '2026-05', label: 'Mayo 2026' },
];

function Drawer({ inv, onClose }: { inv: Invoice; onClose: () => void }) {
  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(15,20,15,.32)', display: 'flex', justifyContent: 'flex-end' }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(420px, 92vw)', background: 'var(--surface)', height: '100%', boxShadow: 'var(--shadow-lg)', padding: 26, overflowY: 'auto', borderLeft: '1px solid var(--line)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <span className={'badge ' + inv.tipo}>{inv.tipo === 'venta' ? 'Venta' : 'Compra'}</span>
          <button className="icon-btn" onClick={onClose}><Icon name="x" size={18} /></button>
        </div>

        <div className="eyebrow">Factura</div>
        <h2 className="serif" style={{ fontSize: 24, fontWeight: 600, margin: '8px 0 2px', letterSpacing: '-.02em' }}>{inv.proveedor}</h2>
        {inv.ruc_emisor && (
          <div className="mono" style={{ color: 'var(--muted)', fontSize: 13 }}>{fmtRut(inv.ruc_emisor)}</div>
        )}

        <div className="card card-pad" style={{ margin: '20px 0', background: 'var(--surface-2)', boxShadow: 'none' }}>
          <dl className="kv" style={{ rowGap: 13 }}>
            <dt>Fecha emisión</dt><dd className="mono">{fmtDate(inv.fecha)}</dd>
            {inv.ruc_comprador && (
              <><dt>RUT Comprador</dt><dd className="mono">{fmtRut(inv.ruc_comprador)}</dd></>
            )}
            <dt>Moneda</dt><dd className="mono">{inv.moneda}</dd>
            <dt>Neto gravado</dt><dd className="mono">{fmtMoney(inv.subtotal)}</dd>
            <dt>IVA ({inv.porcentaje_iva}%)</dt><dd className="mono">{fmtMoney(inv.monto_iva)}</dd>
          </dl>
          <hr className="hr" style={{ margin: '14px 0' }} />
          <dl className="kv">
            <dt style={{ color: 'var(--ink)', fontWeight: 600 }}>Total</dt>
            <dd className="serif tnum" style={{ fontSize: 22, fontWeight: 600 }}>{fmtMoney(inv.total)}</dd>
          </dl>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost btn-block"><Icon name="download" size={16} /> Descargar</button>
          <button className="btn btn-ghost btn-block"><Icon name="eye" size={16} /> Ver detalle</button>
        </div>
      </div>
    </div>
  );
}

export default function Invoices() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [mes, setMes] = useState('all');
  const [tipo, setTipo] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Invoice | null>(null);

  useEffect(() => {
    fetch('/api/invoices')
      .then((r) => r.json())
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => invoices.filter((i) => {
    if (mes !== 'all' && !i.fecha.startsWith(mes)) return false;
    if (tipo !== 'all' && i.tipo !== tipo) return false;
    if (q) {
      const s = ((i.proveedor || '') + ' ' + (i.ruc_emisor || '') + ' ' + (i.ruc_comprador || '')).toLowerCase();
      if (!s.includes(q.toLowerCase())) return false;
    }
    return true;
  }), [invoices, mes, tipo, q]);

  const totals = useMemo(() => ({
    subtotal: filtered.reduce((s, i) => s + i.subtotal, 0),
    iva: filtered.reduce((s, i) => s + i.monto_iva, 0),
    total: filtered.reduce((s, i) => s + i.total, 0),
  }), [filtered]);

  const monthOpts = [{ value: 'all', label: 'Todos los meses' }, ...MONTHS.slice().reverse().map((m) => ({ value: m.key, label: m.label }))];

  return (
    <div className="wrap fade-up">
      <div className="page-head">
        <div>
          <div className="eyebrow">Comprobantes</div>
          <h1 className="page-title">Listado de Facturas</h1>
          <p className="page-desc">{filtered.length} comprobante{filtered.length !== 1 ? 's' : ''} · todas las facturas registradas.</p>
        </div>
        <button className="btn btn-primary" onClick={() => router.push('/upload')}>
          <Icon name="plus" size={18} stroke={2.2} /> Subir Factura
        </button>
      </div>

      <div className="toolbar">
        <span className="select-wrap">
          <select value={mes} onChange={(e) => setMes(e.target.value)}>
            {monthOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <Icon name="chevdown" size={15} />
        </span>
        <span className="seg">
          {[['all', 'Todas'], ['venta', 'Ventas'], ['compra', 'Compras']].map(([v, l]) => (
            <button key={v} className={tipo === v ? 'on' : ''} onClick={() => setTipo(v)}>{l}</button>
          ))}
        </span>
        <span className="searchbox">
          <Icon name="search" size={16} />
          <input
            placeholder="Buscar razón social o RUT…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </span>
      </div>

      <div className="card tablecard">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Cargando facturas…</div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Fecha</th><th>Tipo</th><th>Razón social</th><th>RUT Emisor</th><th>Moneda</th>
                <th className="t-right">Subtotal</th><th className="t-right">IVA</th><th className="t-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} onClick={() => setSel(i)}>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{fmtDate(i.fecha)}</td>
                  <td><span className={'badge ' + i.tipo}>{i.tipo === 'venta' ? 'Venta' : 'Compra'}</span></td>
                  <td style={{ fontWeight: 500 }}>{i.proveedor}</td>
                  <td className="mono" style={{ color: 'var(--muted)', fontSize: 12 }}>{i.ruc_emisor ? fmtRut(i.ruc_emisor) : '—'}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{i.moneda}</td>
                  <td className="num">{fmtMoney(i.subtotal)}</td>
                  <td className="num" style={{ color: 'var(--muted)' }}>{fmtMoney(i.monto_iva)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtMoney(i.total)}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--faint)', height: 120 }}>
                    Sin comprobantes para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
            {filtered.length > 0 && (
              <tfoot>
                <tr style={{ borderTop: '2px solid var(--line-2)' }}>
                  <td colSpan={5} className="mono" style={{ height: 50, color: 'var(--faint)', fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>
                    Totales · {filtered.length} comprobantes
                  </td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtMoney(totals.subtotal)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtMoney(totals.iva)}</td>
                  <td className="num serif tnum" style={{ fontWeight: 600, fontSize: 15 }}>{fmtMoney(totals.total)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        )}
      </div>

      {sel && <Drawer inv={sel} onClose={() => setSel(null)} />}
    </div>
  );
}
