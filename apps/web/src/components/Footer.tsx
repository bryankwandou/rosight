'use client';

import React from 'react';
import Link from 'next/link';
import { useApp } from './AppProvider';
import { RoSightLogo } from './RoSightLogo';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--card)]/40">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <div className="flex items-center gap-3">
          <RoSightLogo size={24} />
          <div>
            <p className="font-display text-sm font-semibold text-[var(--foreground)]">RoSight</p>
            <p className="text-xs text-[var(--muted-foreground)]">{t.footer.tagline}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--muted-foreground)]">
          <Link href="/workbench" className="hover:text-[var(--foreground)]">
            {t.nav.workbench}
          </Link>
          <Link href="/tools" className="hover:text-[var(--foreground)]">
            {t.nav.tools}
          </Link>
          <Link href="/docs" className="hover:text-[var(--foreground)]">
            {t.nav.docs}
          </Link>
          <a
            href="https://github.com/bryankwandou/rosight"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--foreground)]"
          >
            GitHub
          </a>
          <span className="font-mono text-[11px]">{t.footer.mcpSpec}</span>
          <span>{t.footer.openSource}</span>
        </div>
      </div>
    </footer>
  );
}
