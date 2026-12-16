import React from 'react';
import { BookOpen } from 'lucide-react';
import type { StorySpec } from '../types';

interface StyleGalleryPreviewProps {
  spec: StorySpec;
  onQuickSelectStyle: (styleName: string) => void;
  onQuickSelectPaper: (paperSize: string) => void;
}

const STYLE_REFERENCES = [
  {
    name: 'Watercolor Storybook',
    subtitle: 'Cat air lembut & garis tinta hangat di atas kertas katun',
    image: '/src/assets/images/style_watercolor_storybook_1797407127200.jpg',
  },
  {
    name: '3D Cartoon',
    subtitle: 'Karakter 3D ekspresif dengan pencahayaan diorama lembut',
    image: '/src/assets/images/style_3d_cartoon_1797407130031.jpg',
  },
  {
    name: 'Pastel Digital Illustration',
    subtitle: 'Tekstur gouache matte pastel untuk suasana tenang & puitis',
    image: '/src/assets/images/style_pastel_digital_1797407130219.jpg',
  },
];

const PAPER_FORMATS = [
  {
    name: 'A4 Portrait',
    dimensions: '210 × 297 mm · Vertikal',
    ratioClass: 'w-12 h-16',
    note: 'Ideal untuk buku cerita cetak standar dengan ruang teks di bawah.',
  },
  {
    name: 'A4 Landscape',
    dimensions: '297 × 210 mm · Horizontal',
    ratioClass: 'w-16 h-12',
    note: 'Leluasa untuk adegan panorama luas dan tata letak dua kolom.',
  },
  {
    name: 'Square 1:1',
    dimensions: '210 × 210 mm · Persegi',
    ratioClass: 'w-14 h-14',
    note: 'Komposisi simetris terpusat, populer untuk buku balita & board book.',
  },
  {
    name: 'A5 Portrait',
    dimensions: '148 × 210 mm · Ringkas',
    ratioClass: 'w-11 h-15',
    note: 'Format ringkas nyaman digenggam anak dengan fokus karakter besar.',
  },
];

export const StyleGalleryPreview: React.FC<StyleGalleryPreviewProps> = ({
  spec,
  onQuickSelectStyle,
  onQuickSelectPaper,
}) => {
  const specRows = [
    { label: 'Judul Cerita', value: spec.title },
    { label: 'Gaya Ilustrasi', value: spec.style },
    { label: 'Umur Anak', value: spec.ageGroup },
    { label: 'Jumlah Halaman', value: spec.pageCount ? `${spec.pageCount} halaman` : null },
    { label: 'Pilihan Bahasa', value: spec.language },
    { label: 'Ukuran Kertas', value: spec.paperSize },
  ];

  const awaitingStyle = Boolean(spec.title && !spec.style);
  const awaitingPaper = Boolean(
    spec.title && spec.style && spec.ageGroup && spec.pageCount && spec.language && !spec.paperSize
  );

  return (
    <div className="space-y-8">
      {/* Live Specification Blueprint */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-zinc-100">
          <div>
            <h1 className="font-serif text-2xl font-semibold text-zinc-950 tracking-tight">
              {spec.title || 'Rencana Buku Cerita Baru'}
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Setiap jawaban dari percakapan otomatis tercatat di papan spesifikasi ini.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4 pt-5">
          {specRows.map((row) => (
            <div key={row.label} className="border-b border-zinc-100 pb-3">
              <dt className="text-xs text-zinc-500">{row.label}</dt>
              <dd
                className={`mt-1 text-sm font-medium ${
                  row.value ? 'text-zinc-950' : 'text-zinc-400'
                }`}
              >
                {row.value ?? 'Menunggu jawaban'}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Visual Style Reference Gallery */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-lg font-semibold text-zinc-950">
              Referensi Gaya Ilustrasi
            </h2>
            <p className="text-sm text-zinc-500 mt-0.5">
              Contoh gaya visual yang menjaga konsistensi warna, tekstur, dan garis antarhalaman.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {STYLE_REFERENCES.map((item) => {
            const isSelected = spec.style?.toLowerCase().includes(item.name.toLowerCase());
            return (
              <div
                key={item.name}
                className={`flex flex-col border rounded-xl overflow-hidden transition-colors ${
                  isSelected ? 'border-blue-600 bg-blue-50/20' : 'border-zinc-200 bg-white'
                }`}
              >
                <div className="aspect-[4/3] bg-zinc-100 relative overflow-hidden">
                  <img
                    src={item.image}
                    alt={`Contoh ilustrasi gaya ${item.name}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      const target = e.currentTarget;
                      target.style.display = 'none';
                      const fallback = target.nextElementSibling as HTMLElement | null;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                  <div
                    style={{ display: 'none' }}
                    className="w-full h-full items-center justify-center flex-col gap-2 bg-zinc-100 text-zinc-500 p-4 text-center"
                  >
                    <BookOpen className="w-6 h-6 text-zinc-400" />
                    <span className="text-xs font-medium">{item.name}</span>
                  </div>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-zinc-900">{item.name}</h3>
                    <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{item.subtitle}</p>
                  </div>
                  {awaitingStyle && (
                    <button
                      type="button"
                      onClick={() => onQuickSelectStyle(item.name)}
                      className="w-full py-1.5 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      Pilih Gaya Ini
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Paper Size & Framing Guide */}
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="mb-5">
          <h2 className="font-serif text-lg font-semibold text-zinc-950">
            Panduan Ukuran Kertas & Komposisi
          </h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            Setiap prompt gambar disesuaikan otomatis dengan orientasi kertas dan ruang aman teks.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PAPER_FORMATS.map((paper) => {
            const isSelected = spec.paperSize?.toLowerCase().includes(paper.name.toLowerCase());
            return (
              <div
                key={paper.name}
                className={`flex flex-col justify-between border rounded-xl p-4 transition-colors ${
                  isSelected ? 'border-blue-600 bg-blue-50/20' : 'border-zinc-200 bg-white'
                }`}
              >
                <div>
                  <div className="h-20 flex items-center justify-center bg-zinc-50 rounded-lg border border-zinc-100 mb-3">
                    <div
                      className={`${paper.ratioClass} bg-white border border-zinc-300 shadow-xs rounded-xs flex flex-col justify-between p-1.5`}
                    >
                      <div className="w-full flex-1 bg-zinc-100 rounded-[2px]" />
                      <div className="h-1.5 w-3/4 bg-zinc-200 rounded-[1px] mt-1" />
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-zinc-900">{paper.name}</div>
                  <div className="font-mono text-[11px] text-zinc-500 tabular-nums mt-0.5">
                    {paper.dimensions}
                  </div>
                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed">{paper.note}</p>
                </div>

                {awaitingPaper && (
                  <button
                    type="button"
                    onClick={() => onQuickSelectPaper(paper.name)}
                    className="mt-3 w-full py-1.5 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Gunakan {paper.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
