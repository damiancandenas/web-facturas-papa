-- Ejecutar en el SQL Editor de Supabase
create table if not exists invoices (
  id           uuid default gen_random_uuid() primary key,
  tipo         text not null check (tipo in ('venta', 'compra')),
  proveedor    text not null,
  ruc_emisor   text,
  ruc_comprador text,
  fecha        date not null,
  subtotal     numeric(14,2) not null default 0,
  porcentaje_iva numeric(5,2) not null default 22,
  monto_iva    numeric(14,2) not null default 0,
  total        numeric(14,2) not null default 0,
  moneda       text not null default 'UYU',
  created_at   timestamptz default now()
);

-- Índices útiles para filtros
create index if not exists invoices_fecha_idx on invoices(fecha);
create index if not exists invoices_tipo_idx on invoices(tipo);

-- Row Level Security (opcional, actívalo si usas autenticación)
-- alter table invoices enable row level security;
