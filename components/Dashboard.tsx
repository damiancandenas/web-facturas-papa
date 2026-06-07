'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icons';
import { fmtMoney, fmtDate, pct } from '@/lib/format';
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

function BarChart({ data, current }: { data: MonthAgg[]; current: string }) {
  const max = Math.max(...data.map((d) => Math.max(d.ingresos, d.egresos)), 1);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { const t = setTimeout(() => setMounted(true), 60); return () => clearTimeout(t); }, []);
  const height = 200;
  return (
    <div>
      <div className="bars" style={{ height: height + 40 }}>
        {data.map((d) => {
          const mo = MONTHS.find((m) => m.key === d.monthKey);
          const isCur = d.monthKey === current;
          return (
            <div className="bar-col" key={d.monthKey} title={mo?.label}>
              <div className="bar-pair" style={{ height }}>
                <div className="bar ing" style={{ height: mounted ? (d.ingresos / max) * height : 0 }} />
                <div className="bar egr" style={{ height: mounted ? (d.egresos / max) * height : 0 }} />
              </div>
              <div className={'bar-x' + (isCur ? ' cur' : '')}>{mo?.short}</div>
            </div>
          );
        })}
      </div>
      <div className="legend" style={{ marginTop: 14 }}>
        <span><i className="dot" style={{ background: 'var(--accent)' }} /> Ingresos (ventas)</span>
        <span><i className="dot" style={{ background: 'var(--neg)' }} /> Egresos (compras)</span>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, foot, delta, lead }: {
  icon: string; label: string; value: string; foot: string; delta?: number | null; lead?: boolean;
}) {
  const up = (delta ?? 0) >= 0;
  return (
    <div className={'card kpi' + (lead ? ' lead' : '')}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className="kpi-ico"><Icon name={icon} size={17} /></span>
      </div>
      <div className="kpi-value serif tnum">{value}</div>
      <div className="kpi-foot">
        {delta != null && (
          <span className={'chip-delta ' + (up ? 'up' : 'down')}>
            <Icon name={up ? 'arrowup' : 'arrowdown'} size={11} stroke={2.2} />
            {Math.abs(delta)}%
          </span>
        )}
        <span>{foot}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('2026-05');

  useEffect(() => {
    fetch('/api/invoices')
      .then((r) => r.json())
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const currentIdx = MONTHS.findIndex((m) => m.key === period);
  const prevKey = currentIdx > 0 ? MONTHS[currentIdx - 1].key : null;
  const a = monthAgg(invoices, period);
  const p = prevKey ? monthAgg(invoices, prevKey) : null;
  const moLabel = MONTHS[currentIdx]?.label ?? period;
  const chartData = MONTHS.map((m) => monthAgg(invoices, m.key));
  const ivaCredito = a.ivaAPagar < 0;

  let acc = 0;
  for (const m of MONTHS) {
    acc += monthAgg(invoices, m.key).renta;
    if (m.key === period) break;
  }
  const iraeEst = Math.max(0, Math.round(acc * 0.25));

  const recent = invoices
    .filter((i) => i.fecha.startsWith(period))
    .slice(0, 6);

  if (loading) {
    return (
      <div className="wrap fade-up" style={{ paddingTop: 60, textAlign: 'center', color: 'var(--muted)' }}>
        <Icon name="sparkle" size={32} /> Cargando...
      </div>
    );
  }

  return (
    <div className="wrap fade-up">
      <div className="page-head">
        <div>
          <div className="eyebrow">Resumen · {moLabel}</div>
          <h1 className="page-title">Buenas tardes, Alejandro</h1>
          <p className="page-desc">Situación impositiva del período y actividad reciente de comprobantes fiscales electrónicos.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="select-wrap">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              style={{ appearance: 'none', padding: '8px 34px 8px 13px', borderRadius: 10, border: '1px solid var(--line-2)', background: 'var(--surface)', color: 'var(--ink)', fontSize: 13, fontWeight: 500 }}
            >
              {MONTHS.slice().reverse().map((m) => (
                <option key={m.key} value={m.key}>{m.label}</option>
              ))}
            </select>
            <Icon name="chevdown" size={15} />
          </span>
          <button className="btn btn-primary btn-lg" onClick={() => router.push('/upload')}>
            <Icon name="plus" size={19} stroke={2.2} /> Subir Factura
          </button>
        </div>
      </div>

      <div className="grid kpis" style={{ marginBottom: 'var(--gap)' }}>
        <Kpi icon="receipt" label="IVA Ventas" value={fmtMoney(a.ivaVentas)} foot="débito fiscal" delta={pct(a.ivaVentas, p?.ivaVentas ?? null)} />
        <Kpi icon="wallet" label="IVA Compras" value={fmtMoney(a.ivaCompras)} foot="crédito fiscal" delta={pct(a.ivaCompras, p?.ivaCompras ?? null)} />
        <Kpi
          icon="scale"
          lead
          label={ivaCredito ? 'IVA a favor' : 'IVA a Pagar'}
          value={fmtMoney(Math.abs(a.ivaAPagar))}
          foot={ivaCredito ? 'crédito al próximo período' : 'vence 26/06 · DGI'}
        />
        <Kpi icon="bolt" label="Estimación IRAE" value={fmtMoney(iraeEst)} foot="25% s/ renta acum. ejercicio" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.55fr 1fr', marginBottom: 'var(--gap)' }}>
        <div className="card card-pad">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
            <div>
              <div className="eyebrow">Flujo · últimos 6 meses</div>
              <h2 className="serif" style={{ fontSize: 20, fontWeight: 600, margin: '7px 0 0', letterSpacing: '-.02em' }}>Ingresos vs Egresos</h2>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="eyebrow">Renta neta del mes</div>
              <div className="serif tnum" style={{ fontSize: 22, fontWeight: 600, marginTop: 5, color: a.renta >= 0 ? 'var(--accent)' : 'var(--neg)' }}>
                {fmtMoney(a.renta)}
              </div>
            </div>
          </div>
          <BarChart data={chartData} current={period} />
        </div>

        <div className="card card-pad" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="eyebrow">Acción rápida</div>
          <h2 className="serif" style={{ fontSize: 20, fontWeight: 600, margin: '7px 0 14px', letterSpacing: '-.02em' }}>Cargar comprobante</h2>
          <button
            className="btn btn-primary btn-lg btn-block"
            onClick={() => router.push('/upload')}
            style={{ height: 92, flexDirection: 'column', gap: 6 }}
          >
            <Icon name="plus" size={26} stroke={2} />
            <span>Subir Factura</span>
          </button>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, margin: '12px 0 0', textAlign: 'center' }}>
            Foto, imagen o PDF · lectura automática de datos
          </p>
          <hr className="hr" style={{ margin: '16px 0' }} />
          <dl className="kv" style={{ gridTemplateColumns: '1fr auto', rowGap: 11 }}>
            <dt>Comprobantes del mes</dt><dd className="mono">{a.nVentas + a.nCompras}</dd>
            <dt>Ventas / Compras</dt><dd className="mono">{a.nVentas} / {a.nCompras}</dd>
            <dt>Próx. vencimiento</dt><dd className="mono">26/06/26</dd>
          </dl>
        </div>
      </div>

      <div className="card tablecard">
        <div className="card-pad" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 14 }}>
          <h2 className="serif" style={{ fontSize: 18, fontWeight: 600, margin: 0, letterSpacing: '-.02em' }}>Últimas facturas</h2>
          <button className="btn btn-ghost" style={{ padding: '8px 14px', fontSize: 13 }} onClick={() => router.push('/invoices')}>
            Ver todas <Icon name="chevright" size={15} />
          </button>
        </div>
        <table className="tbl">
          <thead>
            <tr>
              <th>Fecha</th><th>Tipo</th><th>Razón social</th>
              <th className="t-right">Subtotal</th><th className="t-right">IVA</th><th className="t-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--faint)', height: 100 }}>
                  Sin comprobantes para este período.
                </td>
              </tr>
            ) : (
              recent.map((i) => (
                <tr key={i.id} onClick={() => router.push('/invoices')}>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{fmtDate(i.fecha)}</td>
                  <td><span className={'badge ' + i.tipo}>{i.tipo === 'venta' ? 'Venta' : 'Compra'}</span></td>
                  <td style={{ fontWeight: 500 }}>{i.proveedor}</td>
                  <td className="num">{fmtMoney(i.subtotal)}</td>
                  <td className="num" style={{ color: 'var(--muted)' }}>{fmtMoney(i.monto_iva)}</td>
                  <td className="num" style={{ fontWeight: 600 }}>{fmtMoney(i.total)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
