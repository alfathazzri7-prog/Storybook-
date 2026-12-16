import React from 'react';

export type WorkspaceTab = 'studio' | 'bible' | 'pages' | 'archive';

interface TopBarProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onNewBook: () => void;
  hasBible: boolean;
  hasPages: boolean;
  archiveCount: number;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onNewBook,
  hasBible,
  hasPages,
  archiveCount,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('studio')}
          className="font-serif text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Lentera Pustaka
        </button>

        {/* Zone 2: 4 single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          <button
            type="button"
            onClick={() => onSelectTab('studio')}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'studio'
                ? 'border-blue-600 text-zinc-950'
                : 'border-transparent text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Asisten & Gaya
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('bible')}
            disabled={!hasBible}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              !hasBible
                ? 'border-transparent text-zinc-400 cursor-not-allowed'
                : activeTab === 'bible'
                  ? 'border-blue-600 text-zinc-950 cursor-pointer'
                  : 'border-transparent text-zinc-600 hover:text-zinc-950 cursor-pointer'
            }`}
          >
            Acuan Visual
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('pages')}
            disabled={!hasPages}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              !hasPages
                ? 'border-transparent text-zinc-400 cursor-not-allowed'
                : activeTab === 'pages'
                  ? 'border-blue-600 text-zinc-950 cursor-pointer'
                  : 'border-transparent text-zinc-600 hover:text-zinc-950 cursor-pointer'
            }`}
          >
            Halaman Cerita
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('archive')}
            className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'archive'
                ? 'border-blue-600 text-zinc-950'
                : 'border-transparent text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Arsip Buku ({archiveCount})
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewBook}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            Buku Baru
          </button>
        </div>
      </div>
    </header>
  );
};
