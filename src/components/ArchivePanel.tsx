import React from 'react';
import { BookOpen, Trash2 } from 'lucide-react';
import type { StorybookProject } from '../types';

interface ArchivePanelProps {
  projects: StorybookProject[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onNewBook: () => void;
}

export const ArchivePanel: React.FC<ArchivePanelProps> = ({
  projects,
  activeProjectId,
  onSelectProject,
  onDeleteProject,
  onNewBook,
}) => {
  return (
    <section className="bg-white border border-zinc-200 rounded-xl p-6">
      <div className="flex items-baseline justify-between gap-4 pb-4 border-b border-zinc-100">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-zinc-950 tracking-tight">
            Arsip Buku Cerita
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Buku cerita yang sedang dikerjakan atau sudah selesai tersimpan otomatis di peramban Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewBook}
          className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Buat Buku Baru
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="py-14 text-center">
          <BookOpen className="w-8 h-8 text-zinc-300 mx-auto mb-3" />
          <p className="text-sm font-medium text-zinc-700">Belum ada buku cerita tersimpan</p>
          <p className="text-xs text-zinc-500 mt-1">
            Mulai percakapan dengan asisten untuk membuat buku cerita pertama Anda.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-zinc-100 mt-2">
          {projects.map((proj) => {
            const isActive = proj.id === activeProjectId;
            const dateStr = new Date(proj.updatedAt).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            const stageLabel =
              proj.stage === 'completed'
                ? `${proj.pages.length} halaman selesai`
                : proj.stage === 'confirming_bible'
                  ? 'Acuan visual siap'
                  : 'Pengumpulan data';

            return (
              <li
                key={proj.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-serif text-base font-semibold text-zinc-950 truncate">
                      {proj.spec.title || 'Draf Tanpa Judul'}
                    </h2>
                    {isActive && (
                      <span className="text-xs font-medium text-blue-600 shrink-0">
                        · Sedang dibuka
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 mt-1">
                    <span>{proj.spec.style || 'Gaya belum dipilih'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.spec.ageGroup || 'Usia belum dipilih'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{proj.spec.paperSize || 'Kertas belum dipilih'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{stageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{dateStr}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSelectProject(proj.id)}
                    className="px-3.5 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Buka Buku
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${proj.spec.title || 'draf'}`}
                    onClick={() => onDeleteProject(proj.id)}
                    className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
