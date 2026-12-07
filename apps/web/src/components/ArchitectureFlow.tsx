'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Cpu, Eye, Layers, Plug } from 'lucide-react';
import { useApp } from './AppProvider';

const NODE_ICONS = [Plug, Cpu, Eye, Layers];

export function ArchitectureFlow() {
  const { t } = useApp();

  return (
    <section className="border-y border-[var(--border)] bg-[var(--card)]/35">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--primary)]">
            {t.architecture.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--foreground)] sm:text-4xl">
            {t.architecture.heading}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted-foreground)] sm:text-base">
            {t.architecture.subheading}
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {t.architecture.nodes.map((node, idx) => {
            const Icon = NODE_ICONS[idx % NODE_ICONS.length];
            return (
              <motion.div
                key={node.label}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.22, delay: idx * 0.05, ease: [0, 0, 0.2, 1] }}
                className="relative flex flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--card)] p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-medium text-[var(--primary)]">
                      {node.label}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--panel)] text-[var(--foreground)]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[var(--foreground)]">
                    {node.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted-foreground)]">
                    {node.detail}
                  </p>
                </div>

                {idx < t.architecture.nodes.length - 1 && (
                  <div className="mt-4 hidden items-center gap-1.5 font-mono text-[11px] text-[var(--muted-foreground)] lg:flex">
                    <span>Loopback</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--primary)]" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
