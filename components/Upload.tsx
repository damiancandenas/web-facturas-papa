'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icons';
import { fmtMoney, fmtDate, fmtRut } from '@/lib/format';
import { showToast } from './AppShell';
import type { AnalyzeResult, InvoiceInsert } from '@/lib/types';

type Stage = 'idle' | 'scan' | 'review';

interface ReviewData extends Partial<AnalyzeResult> {
  source: string;
}

const OPTIONS = [
  { id: 'camera', icon: 'camera', title: 'Sacar foto', desc: 'Capturá la factura con la cámara del dispositivo', pill: 'Cámara', accept: 'image/*', capture: 'environment' as const },
  { id: 'image', icon: 'image', title: 'Subir imagen', desc: 'Arrastrá o elegí una foto (JPG, PNG, HEIC)', pill: 'JPG · PNG', accept: 'image/*', capture: undefined },
  { id: 'pdf', icon: 'pdf', title: 'Subir PDF', desc: 'Comprobante fiscal electrónico en PDF', pill: 'PDF', accept: 'application/pdf', capture: undefined },
];

function DocPreview({ source }: { source: string }) {
  const labels: Record<string, string> = { camera: 'FOTO DE CÁMARA', image: 'IMAGEN SUBIDA', pdf: 'PDF SUBIDO' };
  const icon = source === 'pdf' ? 'pdf' : source === 'camera' ? 'camera' : 'image';
  return (
    <div style={{
      borderRadius: 12, overflow: 'hidden', border: '1px solid var(--line)',
      background: 'var(--surface-2)', aspectRatio: '3/4', position: 'relative',
      display: 'grid', placeItems: 'center',
    }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: .5 }}>
        <defs>
          <pattern id="st" width="9" height="9" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
            <rect width="9" height="9" fill="transparent" />
            <line x1="0" y1="0" x2="0" y2="9" stroke="var(--line-2)" strokeWidth="3" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#st)" />
      </svg>
      <div style={{ position: 'relative', textAlign: 'center', color: 'var(--faint)' }}>
        <Icon name={icon} size={40} />
        <div className="mono" style={{ fontSize: 10, letterSpacing: '.12em', marginTop: 10 }}>{labels[source]}</div>
        <div className="mono" style={{ fontSize: 9.5, letterSpacing: '.1em', marginTop: 4, opacity: .7 }}>
          FACTURA_2026.{source === 'pdf' ? 'PDF' : 'JPG'}
        </div>
      </div>
    </div>
  );
}

export default function Upload() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('idle');
  const [progress, setProgress] = useState(0);
  const [data, setData] = useState<ReviewData | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingSource = useRef('image');
  const pendingFile = useRef<File | null>(null);

  function start(source: string) {
    pendingSource.current = source;
    if (fileRef.current) {
      const opt = OPTIONS.find((o) => o.id === source);
      if (opt) {
        fileRef.current.accept = opt.accept;
        if (opt.capture) fileRef.current.setAttribute('capture', opt.capture);
        else fileRef.current.removeAttribute('capture');
      }
      fileRef.current.value = '';
      fileRef.current.click();
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    pendingFile.current = file;
    await beginScan(pendingSource.current, file);
  }

  async function beginScan(source: string, file: File) {
    setStage('scan');
    setProgress(0);
    setError(null);

    // Animate progress bar while waiting for API
    let pr = 0;
    const iv = setInterval(() => {
      pr += 4 + Math.random() * 8;
      if (pr >= 90) { pr = 90; clearInterval(iv); }
      setProgress(pr);
    }, 150);

    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/analyze', { method: 'POST', body: form });
      clearInterval(iv);
      setProgress(100);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Error al analizar la factura');
      }

      const result: AnalyzeResult = await res.json();
      setTimeout(() => {
        setData({ ...result, source });
        setStage('review');
      }, 300);
    } catch (err) {
      clearInterval(iv);
      setError(err instanceof Error ? err.message : 'Error desconocido');
      setStage('idle');
    }
  }

  function set(field: keyof ReviewData, v: unknown) {
    setData((d) => d ? { ...d, [field]: v } : d);
  }

  async function confirm() {
    if (!data) return;
    setSaving(true);
    try {
      const subtotal = Number(data.subtotal) || 0;
      const porcentaje_iva = Number(data.porcentaje_iva) || 0;
      const monto_iva = Math.round(subtotal * porcentaje_iva / 100);
      const total = subtotal + monto_iva;

      const invoice: InvoiceInsert = {
        tipo: data.tipo || 'compra',
        proveedor: data.proveedor || '',
        ruc_emisor: data.ruc_emisor || null,
        ruc_comprador: data.ruc_comprador || null,
        fecha: data.fecha || new Date().toISOString().slice(0, 10),
        subtotal,
        porcentaje_iva,
        monto_iva,
        total,
        moneda: data.moneda || 'UYU',
      };

      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoice),
      });

      if (!res.ok) throw new Error('Error al guardar la factura');

      showToast('Factura registrada · ' + invoice.proveedor);
      router.push('/invoices');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
      setSaving(false);
    }
  }

  const subtotal = Number(data?.subtotal) || 0;
  const pctIva = Number(data?.porcentaje_iva) || 0;
  const calculatedIva = Math.round(subtotal * pctIva / 100);
  const calculatedTotal = subtotal + calculatedIva;

  return (
    <div className="wrap fade-up">
      <input
        ref={fileRef}
        type="file"
        style={{ display: 'none' }}
        onChange={onFile}
      />

      <div className="page-head">
        <div>
          <div className="eyebrow">Comprobantes · Carga</div>
          <h1 className="page-title">Subir Factura</h1>
          <p className="page-desc">Lectura automática de RUT, fechas, neto e IVA con IA. Revisá los datos antes de confirmar.</p>
        </div>
        {stage !== 'idle' && (
          <button className="btn btn-ghost" onClick={() => { setStage('idle'); setError(null); }}>
            <Icon name="x" size={16} /> Cancelar
          </button>
        )}
      </div>

      {error && (
        <div style={{ background: 'var(--neg-soft)', color: 'var(--neg)', border: '1px solid var(--neg)', borderRadius: 10, padding: '12px 16px', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Icon name="info" size={18} /> {error}
        </div>
      )}

      {stage === 'idle' && (
        <div className="grid upload-grid">
          {OPTIONS.map((o) => (
            <button className="drop" key={o.id} onClick={() => start(o.id)}>
              <span className="drop-ico"><Icon name={o.icon} size={28} /></span>
              <h3>{o.title}</h3>
              <p>{o.desc}</p>
              <span className="pill">{o.pill}</span>
            </button>
          ))}
        </div>
      )}

      {stage === 'scan' && (
        <div className="card card-pad" style={{ maxWidth: 560, margin: '10px auto', textAlign: 'center' }}>
          <div className="drop-ico" style={{ margin: '6px auto 16px', width: 64, height: 64 }}>
            <Icon name="sparkle" size={30} />
          </div>
          <h2 className="serif" style={{ fontSize: 21, fontWeight: 600, margin: '0 0 6px' }}>Leyendo comprobante…</h2>
          <p style={{ color: 'var(--muted)', fontSize: 13.5, margin: '0 0 20px' }}>
            Claude extrae RUT, fecha, importes e IVA automáticamente.
          </p>
          <div className="ocrbar"><i style={{ width: progress + '%' }} /></div>
          <div className="mono" style={{ fontSize: 11, color: 'var(--faint)', marginTop: 10, letterSpacing: '.08em' }}>
            {Math.round(progress)}% · Análisis con IA
          </div>
        </div>
      )}

      {stage === 'review' && data && (
        <div className="grid fade-up" style={{ gridTemplateColumns: '300px 1fr', alignItems: 'start', gap: 'var(--gap)' }}>
          <DocPreview source={data.source || 'image'} />
          <div className="card card-pad">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="badge ok"><span className="dot-status" /> Datos extraídos</span>
              <span className="mono" style={{ fontSize: 11, color: 'var(--faint)' }}>
                confianza {Math.round((data.confidence || 0) * 100)}%
              </span>
            </div>
            <h2 className="serif" style={{ fontSize: 21, fontWeight: 600, margin: '8px 0 18px', letterSpacing: '-.02em' }}>
              Revisá y confirmá
            </h2>

            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {(['compra', 'venta'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => set('tipo', t)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: 10, fontWeight: 600, fontSize: 13.5,
                    border: '1px solid ' + (data.tipo === t ? 'var(--accent)' : 'var(--line-2)'),
                    background: data.tipo === t ? 'var(--accent-soft)' : 'var(--surface)',
                    color: data.tipo === t ? 'var(--accent)' : 'var(--muted)',
                    cursor: 'pointer',
                  }}
                >
                  {t === 'venta' ? 'Venta (emitida)' : 'Compra (recibida)'}
                </button>
              ))}
            </div>

            <dl className="kv">
              <dt>Razón social / Proveedor</dt>
              <dd><input className="edit" value={data.proveedor || ''} onChange={(e) => set('proveedor', e.target.value)} /></dd>

              <dt>RUT Emisor</dt>
              <dd><input className="edit mono" value={data.ruc_emisor ? fmtRut(data.ruc_emisor) : ''} onChange={(e) => set('ruc_emisor', e.target.value.replace(/\D/g, ''))} /></dd>

              <dt>RUT Comprador</dt>
              <dd><input className="edit mono" value={data.ruc_comprador ? fmtRut(data.ruc_comprador) : ''} onChange={(e) => set('ruc_comprador', e.target.value.replace(/\D/g, ''))} /></dd>

              <dt>Fecha</dt>
              <dd>
                <input
                  className="edit mono"
                  type="date"
                  value={data.fecha || ''}
                  onChange={(e) => set('fecha', e.target.value)}
                />
              </dd>

              <dt>Moneda</dt>
              <dd>
                <span className="seg" style={{ padding: 2 }}>
                  {['UYU', 'USD', 'EUR'].map((cur) => (
                    <button key={cur} className={data.moneda === cur ? 'on' : ''} style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => set('moneda', cur)}>{cur}</button>
                  ))}
                </span>
              </dd>

              <dt>Neto gravado</dt>
              <dd>
                <input
                  className="edit mono"
                  value={data.subtotal ?? ''}
                  onChange={(e) => set('subtotal', parseFloat(e.target.value.replace(/[^0-9.]/g, '')) || 0)}
                />
              </dd>

              <dt>Tasa IVA</dt>
              <dd>
                <span className="seg" style={{ padding: 2 }}>
                  {[22, 10, 0].map((rt) => (
                    <button key={rt} className={data.porcentaje_iva === rt ? 'on' : ''} style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => set('porcentaje_iva', rt)}>{rt}%</button>
                  ))}
                </span>
              </dd>
            </dl>

            <hr className="hr" style={{ margin: '16px 0' }} />

            <dl className="kv">
              <dt>IVA calculado</dt>
              <dd className="mono">{fmtMoney(calculatedIva)}</dd>
              <dt style={{ color: 'var(--ink)', fontWeight: 600 }}>Total</dt>
              <dd className="serif tnum" style={{ fontSize: 20, fontWeight: 600 }}>{fmtMoney(calculatedTotal)}</dd>
            </dl>

            <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
              <button className="btn btn-ghost" style={{ flex: 'none' }} onClick={() => setStage('idle')}>Descartar</button>
              <button className="btn btn-primary btn-block" onClick={confirm} disabled={saving}>
                {saving ? <><Icon name="sparkle" size={18} /> Guardando…</> : <><Icon name="check" size={18} stroke={2.2} /> Confirmar y registrar</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
