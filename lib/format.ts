export function fmtMoney(n: number): string {
  const neg = n < 0;
  const v = Math.abs(Math.round(n));
  const s = v.toLocaleString('es-UY');
  return `${neg ? '−' : ''}$ ${s}`;
}

export function fmtMoneyShort(n: number): string {
  const v = Math.abs(n);
  const sign = n < 0 ? '−' : '';
  if (v >= 1e6) return `${sign}$ ${(v / 1e6).toLocaleString('es-UY', { maximumFractionDigits: 1 })}M`;
  if (v >= 1e3) return `${sign}$ ${Math.round(v / 1e3)}k`;
  return `${sign}$ ${v}`;
}

export function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}

export function fmtRut(r: string): string {
  const digits = r.replace(/\D/g, '');
  if (digits.length !== 12) return r;
  return digits.replace(/(\d{2})(\d{6})(\d{3})(\d{1})/, '$1.$2.$3.$4');
}

export function pct(cur: number, prev: number | null): number | null {
  if (!prev) return null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 100);
}
