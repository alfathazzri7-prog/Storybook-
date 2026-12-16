import type { StorySpec, StorybookProject } from '../types';

const STORAGE_KEY = 'lentera_pustaka_projects_v1';

export function createEmptySpec(): StorySpec {
  return {
    title: null,
    style: null,
    ageGroup: null,
    pageCount: null,
    language: null,
    paperSize: null,
  };
}

export function createNewProject(): StorybookProject {
  const now = new Date().toISOString();
  return {
    id: `book_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    createdAt: now,
    updatedAt: now,
    spec: createEmptySpec(),
    messages: [
      {
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content:
          'Halo! Saya Storybook & Visual Consistency Assistant. Saya akan memandu Anda langkah demi langkah untuk menyusun buku cerita anak beserta prompt ilustrasi text-to-image yang konsisten di setiap halaman.\n\nSebagai langkah pertama, judul cerita apa yang ingin Anda buat? (Jika baru punya ide tema, ceritakan saja—saya bantu merumuskan judulnya.)',
        suggestions: [
          'Petualangan Lilo si Rubah Kecil',
          'Lentera Kertas di Atas Awan',
          'Bumi dan Bintang yang Tersesat',
        ],
        timestamp: now,
      },
    ],
    bible: null,
    pages: [],
    stage: 'collecting',
  };
}

export function loadProjects(): StorybookProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjects(projects: StorybookProject[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function isSpecComplete(spec: StorySpec): boolean {
  return Boolean(
    spec.title &&
      spec.style &&
      spec.ageGroup &&
      spec.pageCount &&
      spec.pageCount > 0 &&
      spec.language &&
      spec.paperSize
  );
}
