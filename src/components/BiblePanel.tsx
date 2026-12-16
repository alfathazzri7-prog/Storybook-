import React, { useState } from 'react';
import { Check, Copy, Loader2, Pencil } from 'lucide-react';
import type { CharacterBible, StorySpec } from '../types';

interface BiblePanelProps {
  spec: StorySpec;
  bible: CharacterBible;
  isGeneratingPages: boolean;
  hasPages: boolean;
  onUpdateAnchor: (newAnchor: string) => void;
  onGeneratePages: () => void;
  onViewPages: () => void;
}

export const BiblePanel: React.FC<BiblePanelProps> = ({
  spec,
  bible,
  isGeneratingPages,
  hasPages,
  onUpdateAnchor,
  onGeneratePages,
  onViewPages,
}) => {
  const [editingAnchor, setEditingAnchor] = useState(false);
  const [anchorDraft, setAnchorDraft] = useState(bible.mainCharacter.fullVisualAnchor);
  const [copiedAnchor, setCopiedAnchor] = useState(false);

  const handleSaveAnchor = () => {
    const trimmed = anchorDraft.trim();
    if (trimmed) {
      onUpdateAnchor(trimmed);
    }
    setEditingAnchor(false);
  };

  const handleCopyAnchor = async () => {
    try {
      await navigator.clipboard.writeText(bible.mainCharacter.fullVisualAnchor);
      setCopiedAnchor(true);
      setTimeout(() => setCopiedAnchor(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const orientationLabel =
    bible.paperAndComposition.orientation === 'portrait'
      ? 'Portrait (Vertikal)'
      : bible.paperAndComposition.orientation === 'landscape'
        ? 'Landscape (Horizontal)'
        : 'Square (Persegi 1:1)';

  return (
    <div className="space-y-6">
      {/* Header & Confirmation CTA */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-zinc-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mb-1.5">
              <span>{spec.style}</span>
              <span aria-hidden="true">·</span>
              <span>{spec.ageGroup}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{spec.pageCount} halaman</span>
              <span aria-hidden="true">·</span>
              <span>{spec.language}</span>
              <span aria-hidden="true">·</span>
              <span>{spec.paperSize}</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-zinc-950 tracking-tight">
              {spec.title}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {hasPages && (
              <button
                type="button"
                onClick={onViewPages}
                className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Halaman
              </button>
            )}
            <button
              type="button"
              disabled={isGeneratingPages}
              onClick={onGeneratePages}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isGeneratingPages && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {isGeneratingPages
                  ? `Menulis ${spec.pageCount} Halaman...`
                  : hasPages
                    ? 'Buat Ulang Semua Halaman'
                    : `Buat ${spec.pageCount} Halaman Cerita`}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5">
          <div className="md:col-span-2">
            <h2 className="text-xs font-semibold text-zinc-500 mb-1.5">Premis & Alur Cerita</h2>
            <p className="text-sm text-zinc-800 leading-relaxed">{bible.summary}</p>
          </div>
          <div>
            <h2 className="text-xs font-semibold text-zinc-500 mb-1.5">Pesan Cerita</h2>
            <p className="text-sm text-zinc-800 leading-relaxed">{bible.moralLesson}</p>
          </div>
        </div>
      </section>

      {/* Main Character & Visual Anchor */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-zinc-100">
          <div>
            <h2 className="font-serif text-lg font-semibold text-zinc-950">
              Tokoh Utama: {bible.mainCharacter.name}
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">{bible.mainCharacter.ageOrRole}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 py-5 border-b border-zinc-100">
          <div>
            <dt className="text-xs text-zinc-500">Bentuk Wajah</dt>
            <dd className="text-sm text-zinc-900 mt-0.5">{bible.mainCharacter.faceShape}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Rambut / Kepala</dt>
            <dd className="text-sm text-zinc-900 mt-0.5">{bible.mainCharacter.hairOrHead}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Pakaian Khas</dt>
            <dd className="text-sm text-zinc-900 mt-0.5">{bible.mainCharacter.outfit}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500">Warna Dominan</dt>
            <dd className="text-sm text-zinc-900 mt-0.5">{bible.mainCharacter.dominantColors}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-zinc-500">Aksesori & Ciri Unik</dt>
            <dd className="text-sm text-zinc-900 mt-0.5">
              {bible.mainCharacter.signatureAccessory}
            </dd>
          </div>
        </dl>

        <div className="pt-5">
          <div className="flex items-center justify-between gap-4 mb-2">
            <h3 className="text-xs font-semibold text-zinc-700">
              Visual Consistency Anchor (Diulang di Setiap Prompt Gambar)
            </h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAnchor}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-100 rounded-md transition-colors cursor-pointer"
              >
                {copiedAnchor ? <Check className="w-3.5 h-3.5 text-blue-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAnchor ? 'Tersalin' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAnchorDraft(bible.mainCharacter.fullVisualAnchor);
                  setEditingAnchor(!editingAnchor);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-zinc-100 rounded-md transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{editingAnchor ? 'Batal' : 'Ubah Anchor'}</span>
              </button>
            </div>
          </div>

          {editingAnchor ? (
            <div className="space-y-2.5">
              <textarea
                rows={4}
                value={anchorDraft}
                onChange={(e) => setAnchorDraft(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 p-3 font-mono text-xs text-zinc-800 focus:border-blue-600 focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveAnchor}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </div>
          ) : (
            <p className="font-mono text-xs leading-relaxed text-zinc-700 bg-zinc-50 border border-zinc-200/80 rounded-lg p-3.5">
              {bible.mainCharacter.fullVisualAnchor}
            </p>
          )}
        </div>
      </section>

      {/* Supporting Characters + Visual Style + Paper Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-zinc-200 rounded-xl p-6">
          <h2 className="font-serif text-lg font-semibold text-zinc-950 pb-3 border-b border-zinc-100">
            Gaya Visual & Pencahayaan
          </h2>
          <dl className="space-y-3.5 pt-4">
            <div>
              <dt className="text-xs text-zinc-500">Gaya Ilustrasi</dt>
              <dd className="text-sm text-zinc-900 mt-0.5">{bible.visualStyleGuide.artStyle}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Pencahayaan</dt>
              <dd className="text-sm text-zinc-900 mt-0.5">{bible.visualStyleGuide.lighting}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Palet Warna</dt>
              <dd className="text-sm text-zinc-900 mt-0.5">
                {bible.visualStyleGuide.colorPalette}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Tekstur & Medium</dt>
              <dd className="text-sm text-zinc-900 mt-0.5">
                {bible.visualStyleGuide.textureAndMedium}
              </dd>
            </div>
          </dl>

          {bible.supportingCharacters.length > 0 && (
            <div className="mt-6 pt-5 border-t border-zinc-100">
              <h3 className="text-xs font-semibold text-zinc-500 mb-3">Tokoh Pendukung</h3>
              <ul className="space-y-3">
                {bible.supportingCharacters.map((char) => (
                  <li key={char.name} className="text-sm">
                    <div className="font-medium text-zinc-900">
                      {char.name}{' '}
                      <span className="font-normal text-zinc-500">· {char.role}</span>
                    </div>
                    <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
                      {char.visualTraits}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="bg-white border border-zinc-200 rounded-xl p-6">
          <h2 className="font-serif text-lg font-semibold text-zinc-950 pb-3 border-b border-zinc-100">
            Ukuran Kertas & Aturan Tata Letak
          </h2>

          <div className="flex items-center gap-5 py-4 border-b border-zinc-100">
            <div className="w-20 h-20 rounded-lg bg-zinc-50 border border-zinc-200 flex items-center justify-center shrink-0">
              <div
                className={`bg-white border border-zinc-400 rounded-xs shadow-xs ${
                  bible.paperAndComposition.orientation === 'portrait'
                    ? 'w-10 h-14'
                    : bible.paperAndComposition.orientation === 'landscape'
                      ? 'w-14 h-10'
                      : 'w-12 h-12'
                }`}
              />
            </div>
            <div>
              <div className="text-sm font-semibold text-zinc-900">
                {bible.paperAndComposition.paperSize}
              </div>
              <div className="text-xs text-zinc-500 mt-0.5">
                {orientationLabel} · {bible.paperAndComposition.aspectRatioLabel}
              </div>
            </div>
          </div>

          <dl className="space-y-3.5 pt-4">
            <div>
              <dt className="text-xs text-zinc-500">Aturan Framing Komposisi</dt>
              <dd className="text-sm text-zinc-900 mt-0.5 leading-relaxed">
                {bible.paperAndComposition.framingRules}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Ruang Aman Teks & Margin</dt>
              <dd className="text-sm text-zinc-900 mt-0.5 leading-relaxed">
                {bible.paperAndComposition.safeSpaceNotes}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
};
