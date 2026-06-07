'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { Icon, Logo } from './Icons';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: 'dashboard' },
  { id: 'upload', label: 'Subir Factura', href: '/upload', icon: 'upload' },
  { id: 'invoices', label: 'Facturas', href: '/invoices', icon: 'list' },
  { id: 'reports', label: 'Reportes', href: '/reports', icon: 'reports' },
];

interface Toast {
  msg: string;
  id: number;
}

let toastListeners: Array<(msg: string) => void> = [];
export function showToast(msg: string) {
  toastListeners.forEach((fn) => fn(msg));
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    const handler = (msg: string) => {
      const id = Date.now();
      setToast({ msg, id });
      setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600);
    };
    toastListeners.push(handler);
    return () => { toastListeners = toastListeners.filter((fn) => fn !== handler); };
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <div
          className="brand"
          onClick={() => router.push('/dashboard')}
          style={{ cursor: 'pointer' }}
        >
          <div className="brand-mark">
            <Logo size={19} stroke={5.4} />
          </div>
          <div>
            <div className="brand-name">Alejandro Candenas</div>
            <div className="brand-sub">Gestión de facturas</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((n) => (
            <Link
              key={n.id}
              href={n.href}
              className={'nav-item' + (pathname.startsWith(n.href) ? ' active' : '')}
            >
              <Icon name={n.icon} size={17} /> {n.label}
            </Link>
          ))}
        </nav>

        <div className="topbar-right">
          <button className="icon-btn" aria-label="Notificaciones">
            <Icon name="bell" size={18} />
          </button>
          <div className="avatar">AC</div>
        </div>
      </header>

      <main className="main">{children}</main>

      <nav className="botnav">
        {NAV.map((n) => (
          <button
            key={n.id}
            className={pathname.startsWith(n.href) ? 'active' : ''}
            onClick={() => router.push(n.href)}
          >
            <Icon name={n.icon} size={21} />
            {n.label.split(' ')[0]}
          </button>
        ))}
      </nav>

      <div className={'toast' + (toast ? ' show' : '')}>
        <Icon name="check" size={17} stroke={2.4} className="ck" />
        {toast?.msg}
      </div>
    </div>
  );
}
