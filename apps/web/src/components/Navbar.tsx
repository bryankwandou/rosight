'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { LOCALE_LABELS, type Locale } from '@/lib/i18n';
import { useApp } from './AppProvider';
import { RoSightLogo } from './RoSightLogo';

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, locale, setLocale, t, bridge } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { href: '/', label: t.nav.overview },
    { href: '/workbench', label: t.nav.workbench },
    { href: '/tools', label: t.nav.tools },
    { href: '/docs', label: t.nav.docs },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--background)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <RoSightLogo size={30} />
            <span className="font-display text-lg font-bold tracking-tight text-[var(--foreground)]">
              RoSight
            </span>
            <span className="hidden rounded border border-[var(--border-strong)] bg-[var(--panel)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--muted-foreground)] sm:inline-block">
              MCP v1.0
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {navLinks.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors duration-100 ${
                    active
                      ? 'bg-[var(--panel)] text-[var(--foreground)]'
                      : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <div
            className="flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--card)] px-3 py-1 font-mono text-xs"
            title={bridge.connected ? `Connected to ${bridge.placeName}` : 'WebGL Interactive Sandbox'}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                bridge.connected ? 'bg-[var(--connected)]' : 'bg-[var(--primary)]'
              }`}
            />
            <span className="text-[var(--muted-foreground)]">
              {bridge.connected ? `${bridge.placeName || 'Studio'} (${bridge.latencyMs ?? 8}ms)` : 'Sandbox Active'}
            </span>
          </div>

          <div
            className="flex items-center rounded-md border border-[var(--border)] bg-[var(--card)] p-0.5"
            role="group"
            aria-label="Language selector"
          >
            {(['en', 'id', 'ja'] as Locale[]).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => setLocale(loc)}
                className={`rounded px-2 py-1 font-mono text-xs font-medium transition-colors duration-100 ${
                  locale === loc
                    ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                    : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                {LOCALE_LABELS[loc]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark and light theme"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)] transition-colors duration-100 hover:text-[var(--foreground)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href="/workbench"
            className="rounded-md bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-foreground)] transition-colors duration-100 hover:bg-[var(--primary-hover)]"
          >
            {t.nav.connectStudio}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle mobile menu"
          className="flex h-11 w-11 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--background)] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`rounded-md px-3 py-2.5 text-sm font-medium ${
                  pathname === item.href
                    ? 'bg-[var(--panel)] text-[var(--foreground)]'
                    : 'text-[var(--muted-foreground)]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
            <div className="flex items-center gap-1">
              {(['en', 'id', 'ja'] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocale(loc)}
                  className={`min-h-[38px] rounded px-3 py-1 font-mono text-xs font-medium ${
                    locale === loc
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]'
                      : 'border border-[var(--border)] text-[var(--muted-foreground)]'
                  }`}
                >
                  {LOCALE_LABELS[loc]}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--border)] px-3 py-1 text-xs font-medium text-[var(--foreground)]"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
