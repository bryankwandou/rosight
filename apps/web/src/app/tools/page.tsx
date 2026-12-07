'use client';

import React from 'react';
import { ShortcutMatrixSection } from '@/components/ShortcutMatrixSection';
import { ToolCatalogExplorer } from '@/components/ToolCatalogExplorer';

export default function ToolsPage() {
  return (
    <div className="py-4">
      <ToolCatalogExplorer />
      <ShortcutMatrixSection />
    </div>
  );
}
