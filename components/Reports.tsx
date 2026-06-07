'use client';

import { useState, useEffect } from 'react';
import { Icon } from './Icons';
import { fmtMoney } from '@/lib/format';
import type { Invoice, MonthAgg } from '@/lib/types';

const MONTHS = [
  { key: '2025-12', label: 'Diciembre 2025', short: 'Dic' },
  { key: '2026-01', label: 'Enero 2026', short: 'Ene' },
  { key: '2026-02', label: 'Febrero 2026', short: 'Feb' },
  { key: '2026-03', label: 'Marzo 2026', short: 'Mar' },
  { key: '2026-04', label: 'Abril 2026', short: 'Abr' },
  { key: '2026-05', label: 'Mayo 2026', short: 'May' },
];

function sum(arr: Invoice[], fn: (i: Invoice) => number) {
  return arr.reduce((s, x) => s + fn(x), 0);
}

function monthAgg(invoices: Invoice[], monthKey: string): MonthAgg {
  const inv = invoices.filter((i) => i.fecha.startsWith(monthKey));
  const ventas = inv.filter((i) => i.tipo === 'venta');
  const compras = inv.filter((i) => i.tipo === 'compra');
  const ivaVentas = sum(ventas, (i) => i.monto_iva);
  const ivaCompras = sum(compras, (i) => i.monto_iva);
  const ingresos = sum(ventas, (i) => i.subtotal);
  const egresos = sum(compras, (i) => i.subtotal);
  return {
    monthKey,
    ivaVentas,
    ivaCompras,
    ivaAPagar: ivaVentas - ivaCompras,
    ingresos,
    egresos,
    renta: ingresos - egresos,
    nVentas: ventas.length,
    nCompras: compras.length,
  };
}

function DivergBars({ data }: { data: MonthAgg[] }) {
  const max = Math.max(...data.map((d) => Math.abs(d.ivaAPagar)), 1);
  const height = 180;
  const mid = height / 2;
  return (
    <div>
      <div style={{ position: 'relative', height, display: 'flex', alignItems: 'stretch', gap: 'clamp(6px,2vw,20px)' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: mid, borderTop: '1px dashed var(--line-2)' }} />
        {data.map((d) => {
          const h = (Math.abs(d.ivaAPagar) / max) * (mid - 10);
          const pos = d.ivaAPagar >= 0;
          const mo = MONTHS.find((m) => m.key === d.monthKey);
          return (
            <div key={d.monthKey} style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }} title={`${mo?.label}: ${fmtMoney(d.ivaAPagar)}`}>
              <div style={{
                position: 'absolute', top: pos ? mid - h : mid,
                width: 'min(30px,60%)', height: h,
                borderRadius: pos ? '5px 5px 0 0' : '0 0 5px 5px',
                background: pos ? 'var(--accent)' : 'var(--neg)',
              }} />
              <div className="mono" style={{ position: 'absolute', top: height + 4, fontSize: 10, color: 'var(--faint)' }}>{mo?.short}</div>
            </div>
          );
        })}
      </div>
      <div style={{ height: 22 }} />
    </div>
  );
}

function AreaChart({ points }: { points: Array<{ label: string; value: number }> }) {
  const w = 520, pad = 8, height = 180;
  const max = Math.max(...points.map((p) => p.value), 1);
  const min = Math.min(...points.map((p) => p.value), 0);
  const span = max - min || 1;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (points.length - 1);
  const y = (v: number) => height - pad - ((v - min) / span) * (height - pad * 2);
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = line + ` L${x(points.length - 1)},${height} L${x(0)},${height} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${height + 26}`} width="100%" height={height + 26} style={{ overflow: 'visible' }}>
      <defs>
        <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#ag)" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 4.5 : 3} fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
          <text x={x(i)} y={height + 18} textAnchor="middle" fontFamily="var(--mono)" fontSize="10" fill="var(--faint)">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

export default function Reports() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/invoices')
      .then((r) => r.json())
      .then((data) => { setInvoices(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const aggs = MONTHS.map((m) => monthAgg(invoices, m.key));
  const totIng = aggs.reduce((s, a) => s + a.ingresos, 0);
  const totEgr = aggs.reduce((s, a) => s + a.egresos, 0);
  const totIvaPagar = aggs.reduce((s, a) => s + Math.max(0, a.ivaAPagar), 0);
  let acc = 0;
  const rentaAcum = MONTHS.map((m, i) => { acc += aggs[i].renta; return { label: m.short, value: acc }; });

  if (loading) {
    return (
      <div className="wrap fade-up" style={{ paddingTop: 60, textAlign: 'center', color: 'var(--muted)' }}>
        <Icon name="sparkle" size={32} /> Cargando…
      </div>
    );
  }

  return (
    <div className="wrap fade-up">
      <div className="page-head">
        <div>
          <div className="eyebrow">Análisis · Ejercicio 2026</div>
          <h1 className="page-title">Reportes</h1>
          <p className="page-desc">Evolución mensual de IVA, flujo de fondos y base imponible para IRAE.</p>
        </div>
        <button className="btn btn-ghost"><Icon name="download" size={16} /> Exportar PDF</button>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 'var(--gap)' }}>
        {[
          { icon: 'trendup', label: 'Ingresos acumulados', value: fmtMoney(totIng), foot: '6 meses · neto sin IVA' },
          { icon: 'wallet', label: 'Egresos acumulados', value: fmtMoney(totEgr), foot: '6 meses · neto sin IVA' },
          { icon: 'scale', label: 'IVA pagado acum.', value: fmtMoney(totIvaPagar), foot: 'aportes a DGI' },
        ].map((k) => (
          <div key={k.label} className="card kpi">
            <div className="kpi-top">
              <span className="kpi-label">{k.label}</span>
              <span className="kpi-ico"><Icon name={k.icon} size={17} /></span>
            </div>
            <div className="kpi-value serif tnum">{k.value}</div>
            <div className="kpi-foot"><span>{k.foot}</span></div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 'var(--gap)' }}>
        <div className="card card-pad">
          <div className="eyebrow">Mensual</div>
          <h2 className="serif" style={{ fontSize: 19, fontWeight: 600, margin: '7px 0 4px', letterSpacing: '-.02em' }}>IVA a pagar por mes</h2>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '0 0 14px' }}>Débito menos crédito fiscal. Bajo la línea = saldo a favor.</p>
          <DivergBars data={aggs} />
        </div>
        <div className="card card-pad">
          <div className="eyebrow">Acumulado</div>
          <h2 className="serif" style={{ fontSize: 19, fontWeight: 600, margin: '7px 0 4px', letterSpacing: '-.02em' }}>Renta neta acumulada</h2>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '0 0 14px' }}>Base imponible estimada para el cálculo de IRAE (25%).</p>
          <AreaChart points={rentaAcum} />
        </div>
      </div>

      <div className="card tablecard">
        <div className="card-pad" style={{ paddingBottom: 12 }}>
          <h2 className="serif" style={{ fontSize: 18, fontWeight: 600, margin: 0, letterSpacing: '-.02em' }}>Detalle mensual</h2>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>Mes</th>
              <th className="t-right">Ingresos</th><th className="t-right">Egresos</th>
              <th className="t-right">IVA ventas</th><th className="t-right">IVA compras</th>
              <th className="t-right">IVA a pagar</th><th className="t-right">Renta neta</th>
            </tr>
          </thead>
          <tbody>
            {MONTHS.map((m, i) => {
              const a = aggs[i];
              return (
                <tr key={m.key}>
                  <td style={{ fontWeight: 500 }}>{m.label}</td>
                  <td className="num">{fmtMoney(a.ingresos)}</td>
                  <td className="num" style={{ color: 'var(--muted)' }}>{fmtMoney(a.egresos)}</td>
                  <td className="num">{fmtMoney(a.ivaVentas)}</td>
                  <td className="num" style={{ color: 'var(--muted)' }}>{fmtMoney(a.ivaCompras)}</td>
                  <td className="num" style={{ fontWeight: 600, color: a.ivaAPagar >= 0 ? 'var(--ink)' : 'var(--neg)' }}>{fmtMoney(a.ivaAPagar)}</td>
                  <td className="num" style={{ fontWeight: 600, color: a.renta >= 0 ? 'var(--accent)' : 'var(--neg)' }}>{fmtMoney(a.renta)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
