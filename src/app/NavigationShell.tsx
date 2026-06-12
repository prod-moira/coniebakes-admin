'use client';

import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Sun, Moon } from "lucide-react";


const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/orders', label: 'Orders & Calendar' },
  { href: '/products', label: 'Products' },
  { href: '/delivery-dates', label: 'Delivery Dates' },
  { href: '/revenue', label: 'Revenue' },
] as const;

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview Dashboard',
  '/orders': 'Orders & Calendar',
  '/products': 'Product Manager',
  '/delivery-dates': 'Delivery Dates',
  '/revenue': 'Revenue',
};

export default function NavigationShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem('admin_theme');
    const isDark = stored === 'dark';
    setDark(isDark);
    document.documentElement.classList.toggle('dark', isDark);
  }, []);

  const toggleDark = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('admin_theme', next ? 'dark' : 'light');
  };

  const isLoginPage = pathname === '/login';

  const handleLogout = async () => {
    if (confirm('Are you sure you want to sign out?')) {
      setLoggingOut(true);
      try {
        const res = await fetch('/api/logout', { method: 'POST' });
        if (res.ok) {
          router.push('/login');
          router.refresh();
        }
      } catch (err) {
        console.error('Logout error:', err);
      } finally {
        setLoggingOut(false);
      }
    }
  };

  const closeMobileNav = () => setMobileNavOpen(false);

  if (isLoginPage) return <>{children}</>;

  const pageTitle = PAGE_TITLES[pathname] ?? 'Admin Portal';

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] dark:bg-[#0F0A09] text-[#2E2522] dark:text-[#ECEFF1]">

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={closeMobileNav}
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          'fixed top-0 left-0 bottom-0 z-30 flex flex-col',
          'w-64 bg-[#FAF9F6] dark:bg-[#1A1514] text-[#2E2522] dark:text-[#ECEFF1] border-r-2 border-[#E6DDD0] dark:border-[#C9A84C]/20',
          'transition-transform duration-300 ease-in-out',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0',
        ].join(' ')}
        aria-label="Sidebar navigation"
      >
        <div className="px-6 py-6 border-b border-[#C9A84C]/20">
          <h2 className="font-montserrat text-2xl font-bold text-[#8B1A1A] dark:text-white leading-tight">
            Conie Bakes
          </h2>
          <span className="block mt-1 text-[11px] font-semibold uppercase tracking-[2px] text-[#C9A84C]">
            Admin Portal
          </span>
        </div>

        <nav className="flex-1 flex flex-col gap-2 px-4 py-6" aria-label="Main navigation">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={closeMobileNav}
                className={[
                  'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 font-montserrat',
                  isActive
                    ? 'relative border-l-4 border-[#8B1A1A] text-[#2E2522] dark:text-white font-semibold bg-black/[0.03] dark:bg-white/[0.03]'
                    : 'text-[#6B5B4E] dark:text-[#B0BEC5] hover:text-[#2E2522] dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/5'
                ].join(' ')}
                aria-current={isActive ? 'page' : undefined}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="px-5 py-5 border-t border-[#C9A84C]/20">
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-3 w-full px-3 py-3 rounded-lg text-sm font-medium text-[#EF5350] bg-transparent border border-[#EF5350]/20 transition-all duration-200 hover:bg-[#EF5350]/10 hover:border-[#EF5350] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            🚪 {loggingOut ? 'Signing out…' : 'Sign Out'}
          </button>
        </div>
      </aside>

      <div className="flex flex-col flex-1 min-w-0 lg:ml-64">
        <header className="sticky top-0 z-10 h-[70px] flex items-center justify-between px-6 bg-[#FAF9F6] dark:bg-[#1A1514] border-b border-[#E6DDD0] dark:border-[#C9A84C]/20">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileNavOpen(prev => !prev)}
              className="lg:hidden p-2 rounded-md text-[#2E2522] dark:text-[#ECEFF1] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
              aria-expanded={mobileNavOpen}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                {mobileNavOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-block border border-[#C9A84C] text-[#A68635] dark:text-[#C9A84C] px-3 py-1.5 rounded-full text-xs font-semibold">
              Welcome back, Conie!
            </span>
            <button
              type="button"
              onClick={toggleDark}
              className="p-2 rounded-md text-[#2E2522] dark:text-[#ECEFF1] hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              aria-label="Toggle dark mode"
            >
              {dark ? <Sun size={20} /> : <Moon size={20}/>}
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}