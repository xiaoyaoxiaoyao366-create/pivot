'use client';

import { createContext, useContext, type ReactNode } from 'react';

export interface ResourceFiltersValue {
  query: string;
  sellingType: string | null;
  postType: string | null;
  priceNegotiable: boolean;
  minPriceCent: number | null;
  maxPriceCent: number | null;
}

const ResourceFiltersContext = createContext<ResourceFiltersValue | null>(null);

export function ResourceFiltersProvider({
  children,
  value,
}: {
  children: ReactNode;
  value: ResourceFiltersValue;
}) {
  return (
    <ResourceFiltersContext.Provider value={value}>
      {children}
    </ResourceFiltersContext.Provider>
  );
}

export function useResourceFilters(): ResourceFiltersValue {
  const ctx = useContext(ResourceFiltersContext);
  if (!ctx) {
    throw new Error('useResourceFilters 必须在 ResourceFiltersProvider 内使用');
  }
  return ctx;
}
