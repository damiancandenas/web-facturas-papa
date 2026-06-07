export type InvoiceTipo = 'venta' | 'compra';

export interface Invoice {
  id: string;
  tipo: InvoiceTipo;
  proveedor: string;
  ruc_emisor: string | null;
  ruc_comprador: string | null;
  fecha: string;
  subtotal: number;
  porcentaje_iva: number;
  monto_iva: number;
  total: number;
  moneda: string;
  created_at: string;
}

export interface InvoiceInsert {
  tipo: InvoiceTipo;
  proveedor: string;
  ruc_emisor?: string | null;
  ruc_comprador?: string | null;
  fecha: string;
  subtotal: number;
  porcentaje_iva: number;
  monto_iva: number;
  total: number;
  moneda?: string;
}

export interface AnalyzeResult {
  tipo: InvoiceTipo;
  proveedor: string;
  ruc_emisor: string | null;
  ruc_comprador: string | null;
  fecha: string;
  subtotal: number;
  porcentaje_iva: number;
  monto_iva: number;
  total: number;
  moneda: string;
  confidence: number;
}

export interface MonthAgg {
  monthKey: string;
  ivaVentas: number;
  ivaCompras: number;
  ivaAPagar: number;
  ingresos: number;
  egresos: number;
  renta: number;
  nVentas: number;
  nCompras: number;
}
