import React, { createContext, useContext, useState, ReactNode } from 'react';

interface HeaderContextType {
  unitName?: string;
  chapterName?: string;
  onPreviousChapter?: () => void;
  onNextChapter?: () => void;
  hasPreviousChapter?: boolean;
  hasNextChapter?: boolean;
  setHeaderInfo: (info: {
    unitName?: string;
    chapterName?: string;
    onPreviousChapter?: () => void;
    onNextChapter?: () => void;
    hasPreviousChapter?: boolean;
    hasNextChapter?: boolean;
  }) => void;
  clearHeaderInfo: () => void;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export const useHeader = () => {
  const context = useContext(HeaderContext);
  if (!context) {
    throw new Error('useHeader must be used within a HeaderProvider');
  }
  return context;
};

interface HeaderProviderProps {
  children: ReactNode;
}

export const HeaderProvider: React.FC<HeaderProviderProps> = ({ children }) => {
  const [headerInfo, setHeaderInfoState] = useState<{
    unitName?: string;
    chapterName?: string;
    onPreviousChapter?: () => void;
    onNextChapter?: () => void;
    hasPreviousChapter?: boolean;
    hasNextChapter?: boolean;
  }>({});

  const setHeaderInfo = (info: typeof headerInfo) => {
    setHeaderInfoState(info);
  };

  const clearHeaderInfo = () => {
    setHeaderInfoState({});
  };

  return (
    <HeaderContext.Provider
      value={{
        ...headerInfo,
        setHeaderInfo,
        clearHeaderInfo,
      }}
    >
      {children}
    </HeaderContext.Provider>
  );
};
