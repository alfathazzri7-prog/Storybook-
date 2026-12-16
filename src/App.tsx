import { useEffect, useState } from 'react';
import { TopBar, type WorkspaceTab } from './components/TopBar';
import { AssistantPanel } from './components/AssistantPanel';
import { StyleGalleryPreview } from './components/StyleGalleryPreview';
import { BiblePanel } from './components/BiblePanel';
import { StoryPagesPanel } from './components/StoryPagesPanel';
import { ArchivePanel } from './components/ArchivePanel';
import {
  createNewProject,
  isSpecComplete,
  loadProjects,
  saveProjects,
} from './lib/storage';
import type { ChatMessage, StorybookProject } from './types';

function makeMsg(
  role: 'assistant' | 'user',
  content: string,
  suggestions?: string[]
): ChatMessage {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    role,
    content,
    suggestions,
    timestamp: new Date().toISOString(),
  };
}

function isAffirmativeConfirmation(text: string): boolean {
  const normalized = text.trim().toLowerCase();
  return /^(ya|iya|yup|ok|oke|siap|lanjut|buat|gas|setuju|yes|ready|go|sure|let'?s go)\b/.test(
    normalized
  );
}

export default function App() {
  const [projects, setProjects] = useState<StorybookProject[]>(() => {
    const saved = loadProjects();
    return saved.length > 0 ? saved : [createNewProject()];
  });

  const [activeId, setActiveId] = useState<string>(() => {
    const saved = loadProjects();
    return saved.length > 0 ? saved[0].id : projects[0].id;
  });

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('studio');
  const [isLoading, setIsLoading] = useState(false);
  const [revisingPageNumber, setRevisingPageNumber] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const activeProject = projects.find((p) => p.id === activeId) ?? projects[0];

  useEffect(() => {
    saveProjects(projects);
  }, [projects]);

  const updateActiveProject = (
    updater: (prev: StorybookProject) => StorybookProject
  ) => {
    setProjects((prevList) =>
      prevList.map((proj) => {
        if (proj.id !== activeProject.id) return proj;
        const updated = updater(proj);
        return { ...updated, updatedAt: new Date().toISOString() };
      })
    );
  };

  const handleNewBook = () => {
    const fresh = createNewProject();
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setActiveTab('studio');
    setErrorMessage(null);
  };

  const handleSelectProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    setActiveId(projectId);
    setErrorMessage(null);
    if (target.pages.length > 0) {
      setActiveTab('pages');
    } else if (target.bible) {
      setActiveTab('bible');
    } else {
      setActiveTab('studio');
    }
  };

  const handleDeleteProject = (projectId: string) => {
    setProjects((prev) => {
      const filtered = prev.filter((p) => p.id !== projectId);
      if (filtered.length === 0) {
        const fresh = createNewProject();
        setActiveId(fresh.id);
        setActiveTab('studio');
        return [fresh];
      }
      if (projectId === activeId) {
        setActiveId(filtered[0].id);
        setActiveTab(
          filtered[0].pages.length > 0
            ? 'pages'
            : filtered[0].bible
              ? 'bible'
              : 'studio'
        );
      }
      return filtered;
    });
  };

  const handleGenerateBible = async (overrideProject?: StorybookProject) => {
    const proj = overrideProject ?? activeProject;
    if (!isSpecComplete(proj.spec)) return;

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/assistant/bible', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spec: proj.spec }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyusun acuan karakter.');
      }

      const bible = data.bible;
      const confirmMsg = makeMsg(
        'assistant',
        `Character, Style & Paper Bible untuk "${proj.spec.title}" sudah siap! Anda bisa meninjau detail tokoh utama (${bible.mainCharacter.name}), gaya visual, serta komposisi kertas ${proj.spec.paperSize} di panel sebelah kanan.\n\nApakah Anda siap saya buatkan seluruh ${proj.spec.pageCount} halaman cerita dan prompt gambarnya?`
      );

      updateActiveProject((prev) => ({
        ...prev,
        bible,
        stage: 'confirming_bible',
        messages: [...prev.messages, confirmMsg],
      }));
      setActiveTab('bible');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGeneratePages = async () => {
    if (!activeProject.bible) return;

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/assistant/generate-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spec: activeProject.spec,
          bible: activeProject.bible,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menghasilkan halaman cerita.');
      }

      const generatedPages = data.pages;
      const doneMsg = makeMsg(
        'assistant',
        `Selesai! Seluruh ${generatedPages.length} halaman cerita dan prompt gambar text-to-image untuk "${activeProject.spec.title}" sudah dibuat secara konsisten sesuai ukuran kertas ${activeProject.spec.paperSize}.\n\nJika ingin mengubah halaman tertentu, klik tombol "Revisi Halaman" pada kartu halaman atau tulis langsung di chat (misalnya: "Revisi halaman 2 agar lebih ceria").`
      );

      updateActiveProject((prev) => ({
        ...prev,
        pages: generatedPages,
        stage: 'completed',
        messages: [...prev.messages, doneMsg],
      }));
      setActiveTab('pages');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevisePage = async (pageNumber: number, instruction: string) => {
    if (!activeProject.bible || activeProject.pages.length === 0) return;

    setRevisingPageNumber(pageNumber);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/assistant/revise-page', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spec: activeProject.spec,
          bible: activeProject.bible,
          existingPages: activeProject.pages,
          pageNumber,
          revisionInstruction: instruction,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || `Gagal merevisi halaman ${pageNumber}.`);
      }

      const assistantNote = makeMsg(
        'assistant',
        `Halaman ${pageNumber} sudah diperbarui: ${data.assistantNote}`
      );

      updateActiveProject((prev) => ({
        ...prev,
        pages: prev.pages.map((p) => (p.pageNumber === pageNumber ? data.page : p)),
        messages: [...prev.messages, assistantNote],
      }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kesalahan saat revisi.');
    } finally {
      setRevisingPageNumber(null);
    }
  };

  const handleSendMessage = async (text: string) => {
    setErrorMessage(null);
    const userMsg = makeMsg('user', text);
    const nextMessages = [...activeProject.messages, userMsg];

    updateActiveProject((prev) => ({
      ...prev,
      messages: nextMessages,
    }));

    // Handle confirmation shortcut when all 6 fields are already complete
    if (
      activeProject.stage === 'collecting' &&
      isSpecComplete(activeProject.spec) &&
      isAffirmativeConfirmation(text)
    ) {
      await handleGenerateBible({ ...activeProject, messages: nextMessages });
      return;
    }

    // Handle confirmation shortcut when Bible is ready
    if (
      activeProject.stage === 'confirming_bible' &&
      activeProject.bible &&
      isAffirmativeConfirmation(text)
    ) {
      await handleGeneratePages();
      return;
    }

    // Handle natural-language page revision after completion
    if (activeProject.stage === 'completed' && activeProject.pages.length > 0) {
      const match = text.match(/(?:halaman|hal\.?|page)\s*(\d+)/i);
      if (match) {
        const pageNum = parseInt(match[1], 10);
        if (pageNum >= 1 && pageNum <= activeProject.pages.length) {
          setIsLoading(true);
          await handleRevisePage(pageNum, text);
          setIsLoading(false);
          setActiveTab('pages');
          return;
        }
      }

      const guidanceMsg = makeMsg(
        'assistant',
        `Sebutkan nomor halaman yang ingin direvisi (misalnya "Revisi halaman 2 agar suasananya lebih hangat"), atau klik tombol "Revisi Halaman" langsung pada kartu halaman yang dimaksud.`
      );
      updateActiveProject((prev) => ({
        ...prev,
        messages: [...prev.messages, guidanceMsg],
      }));
      return;
    }

    // Standard one-by-one intake turn
    setIsLoading(true);
    try {
      const res = await fetch('/api/assistant/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          currentSpec: activeProject.spec,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses pesan.');
      }

      const assistantMsg = makeMsg(
        'assistant',
        data.reply,
        data.quickSuggestions
      );

      updateActiveProject((prev) => ({
        ...prev,
        spec: data.extractedSpec,
        messages: [...prev.messages, assistantMsg],
      }));
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Terjadi kesalahan koneksi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateAnchor = (newAnchor: string) => {
    updateActiveProject((prev) => {
      if (!prev.bible) return prev;
      return {
        ...prev,
        bible: {
          ...prev.bible,
          mainCharacter: {
            ...prev.bible.mainCharacter,
            fullVisualAnchor: newAnchor,
          },
        },
      };
    });
  };

  const specReady = isSpecComplete(activeProject.spec);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#18181B]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewBook={handleNewBook}
        hasBible={Boolean(activeProject.bible)}
        hasPages={activeProject.pages.length > 0}
        archiveCount={projects.length}
      />

      {/* Mobile Workspace Tabs (shown below header on small screens only) */}
      <div className="md:hidden bg-white border-b border-zinc-200 px-4 py-2 flex items-center gap-2 overflow-x-auto no-print">
        <button
          type="button"
          onClick={() => setActiveTab('studio')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
            activeTab === 'studio' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
          }`}
        >
          Asisten & Gaya
        </button>
        {activeProject.bible && (
          <button
            type="button"
            onClick={() => setActiveTab('bible')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === 'bible' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
            }`}
          >
            Acuan Visual
          </button>
        )}
        {activeProject.pages.length > 0 && (
          <button
            type="button"
            onClick={() => setActiveTab('pages')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === 'pages' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
            }`}
          >
            Halaman Cerita
          </button>
        )}
        <button
          type="button"
          onClick={() => setActiveTab('archive')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
            activeTab === 'archive' ? 'bg-zinc-900 text-white' : 'text-zinc-600'
          }`}
        >
          Arsip ({projects.length})
        </button>
      </div>

      {/* Main 1440px Two-Column Studio */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-22 no-print">
          <AssistantPanel
            spec={activeProject.spec}
            messages={activeProject.messages}
            stage={activeProject.stage}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onSendMessage={handleSendMessage}
            onGenerateBible={() => handleGenerateBible()}
            onGeneratePages={handleGeneratePages}
            isSpecReady={specReady}
          />
        </div>

        <main className="lg:col-span-7 min-w-0">
          {activeTab === 'archive' ? (
            <ArchivePanel
              projects={projects}
              activeProjectId={activeProject.id}
              onSelectProject={handleSelectProject}
              onDeleteProject={handleDeleteProject}
              onNewBook={handleNewBook}
            />
          ) : activeTab === 'pages' && activeProject.bible && activeProject.pages.length > 0 ? (
            <StoryPagesPanel
              spec={activeProject.spec}
              bible={activeProject.bible}
              pages={activeProject.pages}
              revisingPageNumber={revisingPageNumber}
              onRevisePage={handleRevisePage}
              onViewBible={() => setActiveTab('bible')}
            />
          ) : activeTab === 'bible' && activeProject.bible ? (
            <BiblePanel
              spec={activeProject.spec}
              bible={activeProject.bible}
              isGeneratingPages={isLoading}
              hasPages={activeProject.pages.length > 0}
              onUpdateAnchor={handleUpdateAnchor}
              onGeneratePages={handleGeneratePages}
              onViewPages={() => setActiveTab('pages')}
            />
          ) : (
            <StyleGalleryPreview
              spec={activeProject.spec}
              onQuickSelectStyle={(styleName) => handleSendMessage(styleName)}
              onQuickSelectPaper={(paperSize) => handleSendMessage(paperSize)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
