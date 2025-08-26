import React, { createContext, useContext, useMemo, useState } from 'react';

export type RteContextValue = {
  quill: any | null;
  setQuill: (q: any | null) => void;
};

const RteContext = createContext<RteContextValue | undefined>(undefined);

export const RteProvider: React.FC<{ children: React.ReactNode }>
  = ({ children }) => {
  const [quill, setQuill] = useState<Quill | null>(null);
  const value = useMemo(() => ({ quill, setQuill }), [quill]);
  return <RteContext.Provider value={value}>{children}</RteContext.Provider>;
};

export function useRte() {
  const ctx = useContext(RteContext);
  if (!ctx) throw new Error('useRte must be used within RteProvider');
  return ctx;
}
