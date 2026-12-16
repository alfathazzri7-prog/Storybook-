import React, { useState } from 'react';
import { Check, Copy, Download, Loader2, Printer, RefreshCw } from 'lucide-react';
import type { CharacterBible, StoryPage, StorySpec } from '../types';

interface StoryPagesPanelProps {
  spec: StorySpec;
  bible: CharacterBible;
  pages: StoryPage[];
  revisingPageNumber: number | null;
  onRevisePage: (pageNumber: number, instruction: string) => Promise<void>;
  onViewBible: () => void;
}

export const StoryPagesPanel: React.FC<StoryPagesPanelProps> = ({
  spec,
  bible,
  pages,
  revisingPageNumber,
  onRevisePage,
  onViewBible,
}) => {
  const [copiedPage, setCopiedPage] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [openRevisionPage, setOpenRevisionPage] = useState<number | null>(null);
  const [revisionInput, setRevisionInput] = useState('');

  const handleCopyPrompt = async (pageNumber: number, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPage(pageNumber);
      setTimeout(() => setCopiedPage(null), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const buildFullExportText = (): string => {
    const header = [
      `JUDUL: ${spec.title}`,
      `GAYA ILUSTRASI: ${spec.style}`,
      `UMUR ANAK: ${spec.ageGroup}`,
      `JUMLAH HALAMAN: ${pages.length}`,
      `BAHASA: ${spec.language}`,
      `UKURAN KERTAS: ${spec.paperSize} (${bible.paperAndComposition.orientation}, ${bible.paperAndComposition.aspectRatioLabel})`,
      '',
      '=== CHARACTER, STYLE & PAPER BIBLE ===',
      `Tokoh Utama: ${bible.mainCharacter.name} (${bible.mainCharacter.ageOrRole})`,
      `Visual Anchor: ${bible.mainCharacter.fullVisualAnchor}`,
      `Gaya & Pencahayaan: ${bible.visualStyleGuide.artStyle} | ${bible.visualStyleGuide.lighting} | ${bible.visualStyleGuide.colorPalette}`,
      `Komposisi Kertas: ${bible.paperAndComposition.framingRules}`,
      '',
      '=== HALAMAN CERITA & PROMPT GAMBAR ===',
    ].join('\n');

    const body = pages
      .map(
        (p) =>
          `\nHalaman ${p.pageNumber}\nTeks Cerita:\n${p.storyText}\n\nPrompt Gambar (Text-to-Image):\n${p.imagePrompt}\n`
      )
      .join('\n----------------------------------------\n');

    return `${header}\n${body}`;
  };

  const handleCopyAllPrompts = async () => {
    const promptsOnly = pages
      .map((p) => `Halaman ${p.pageNumber} (${p.sceneTitle}):\n${p.imagePrompt}`)
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(promptsOnly);
      setCopiedAll(true);
      setTimeout(() => setCopiedAll(false), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleDownloadTxt = () => {
    const content = buildFullExportText();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeTitle = (spec.title || 'buku-cerita')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `${safeTitle}-storybook.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmitRevision = async (pageNumber: number) => {
    const trimmed = revisionInput.trim();
    if (!trimmed) return;
    await onRevisePage(pageNumber, trimmed);
    setRevisionInput('');
    setOpenRevisionPage(null);
  };

  const orientation = bible.paperAndComposition.orientation;
  const frameAspectClass =
    orientation === 'portrait'
      ? 'aspect-[3/4]'
      : orientation === 'landscape'
        ? 'aspect-[4/3]'
        : 'aspect-square';

  return (
    <div className="space-y-6">
      {/* Book Toolbar */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-1">
              <span>{spec.style}</span>
              <span aria-hidden="true">·</span>
              <span>{spec.ageGroup}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{pages.length} halaman</span>
              <span aria-hidden="true">·</span>
              <span>{spec.paperSize}</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-zinc-950 tracking-tight">
              {spec.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onViewBible}
              className="px-3.5 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Acuan Visual
            </button>
            <button
              type="button"
              onClick={handleCopyAllPrompts}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-blue-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedAll ? 'Semua Tersalin' : 'Salin Semua Prompt'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Naskah</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak / PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* Pages List */}
      <div className="space-y-6">
        {pages.map((page) => {
          const isRevising = revisingPageNumber === page.pageNumber;
          const isRevisionOpen = openRevisionPage === page.pageNumber;

          return (
            <article
              key={page.pageNumber}
              className="bg-white border border-zinc-200 rounded-xl p-6 break-inside-avoid"
            >
              {/* Page Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h2 className="font-serif text-lg font-semibold text-zinc-950">
                    Halaman {page.pageNumber}
                  </h2>
                  <span className="text-xs text-zinc-500">· {page.sceneTitle}</span>
                  <span className="text-xs text-zinc-400">· {page.cameraAngle}</span>
                </div>

                <div className="flex items-center gap-2 no-print">
                  <button
                    type="button"
                    disabled={isRevising}
                    onClick={() => {
                      if (isRevisionOpen) {
                        setOpenRevisionPage(null);
                      } else {
                        setRevisionInput('');
                        setOpenRevisionPage(page.pageNumber);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRevising ? 'animate-spin' : ''}`} />
                    <span>{isRevisionOpen ? 'Tutup Revisi' : 'Revisi Halaman'}</span>
                  </button>
                </div>
              </div>

              {/* Paper Layout Preview + Story & Prompt */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-5 items-start">
                {/* Visual Paper Frame Blueprint */}
                <div className="lg:col-span-4 flex flex-col items-center">
                  <div
                    className={`w-full max-w-[240px] ${frameAspectClass} bg-zinc-50 border border-zinc-300 rounded-md p-3 flex flex-col justify-between shadow-xs`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400 tabular-nums">
                      <span>{bible.paperAndComposition.paperSize}</span>
                      <span>P.{String(page.pageNumber).padStart(2, '0')}</span>
                    </div>

                    <div className="my-auto py-3 text-center">
                      <div className="text-[11px] font-medium text-zinc-700">{page.sceneTitle}</div>
                      <div className="text-[11px] text-zinc-500 mt-1">{page.mood}</div>
                    </div>

                    <div className="border-t border-dashed border-zinc-300 pt-2 text-[10px] text-zinc-500 line-clamp-2 leading-snug">
                      {page.storyText}
                    </div>
                  </div>
                </div>

                {/* Story Text & Prompt Block */}
                <div className="lg:col-span-8 space-y-5">
                  <div>
                    <h3 className="text-xs font-semibold text-zinc-500 mb-1.5">Teks Cerita</h3>
                    <p className="font-serif text-base leading-relaxed text-zinc-900 whitespace-pre-line">
                      {page.storyText}
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-3 mb-1.5">
                      <h3 className="text-xs font-semibold text-zinc-500">
                        Prompt Gambar (Text-to-Image)
                      </h3>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(page.pageNumber, page.imagePrompt)}
                        className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-md transition-colors cursor-pointer"
                      >
                        {copiedPage === page.pageNumber ? (
                          <Check className="w-3.5 h-3.5 text-blue-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedPage === page.pageNumber ? 'Tersalin' : 'Salin Prompt'}</span>
                      </button>
                    </div>

                    <div className="font-mono text-xs leading-relaxed text-zinc-700 bg-zinc-50 border border-zinc-200/80 rounded-lg p-3.5 select-all">
                      {page.imagePrompt}
                    </div>
                  </div>
                </div>
              </div>

              {/* Inline Revision Form */}
              {isRevisionOpen && (
                <div className="mt-5 pt-4 border-t border-zinc-100 no-print">
                  <label className="block text-xs font-medium text-zinc-700 mb-2">
                    Instruksi revisi khusus untuk Halaman {page.pageNumber} (konsistensi karakter & ukuran kertas tetap dijaga):
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={revisionInput}
                      onChange={(e) => setRevisionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSubmitRevision(page.pageNumber);
                        }
                      }}
                      placeholder="Contoh: Ubah latar menjadi malam berbintang dan buat ekspresi tokohnya lebih terkejut"
                      className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!revisionInput.trim() || isRevising}
                      onClick={() => handleSubmitRevision(page.pageNumber)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {isRevising && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{isRevising ? 'Merevisi...' : 'Terapkan Revisi'}</span>
                    </button>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
