import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Loader2 } from 'lucide-react';
import type { ChatMessage, ProjectStage, StorySpec } from '../types';

interface AssistantPanelProps {
  spec: StorySpec;
  messages: ChatMessage[];
  stage: ProjectStage;
  isLoading: boolean;
  errorMessage: string | null;
  onSendMessage: (text: string) => void;
  onGenerateBible: () => void;
  onGeneratePages: () => void;
  isSpecReady: boolean;
}

const STEPS: Array<{ key: keyof StorySpec; num: string; label: string }> = [
  { key: 'title', num: '01', label: 'Judul Cerita' },
  { key: 'style', num: '02', label: 'Gaya Ilustrasi' },
  { key: 'ageGroup', num: '03', label: 'Umur Anak' },
  { key: 'pageCount', num: '04', label: 'Jumlah Halaman' },
  { key: 'language', num: '05', label: 'Pilihan Bahasa' },
  { key: 'paperSize', num: '06', label: 'Ukuran Kertas' },
];

export const AssistantPanel: React.FC<AssistantPanelProps> = ({
  spec,
  messages,
  stage,
  isLoading,
  errorMessage,
  onSendMessage,
  onGenerateBible,
  onGeneratePages,
  isSpecReady,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const completedCount = STEPS.filter((s) => {
    const val = spec[s.key];
    return val !== null && val !== '';
  }).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const latestAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <aside className="flex flex-col bg-white border border-zinc-200 rounded-xl overflow-hidden h-[calc(100vh-7rem)] min-h-[580px]">
      {/* Step Progress Header */}
      <div className="px-5 py-4 border-b border-zinc-200 bg-zinc-50/70">
        <div className="flex items-center justify-between gap-4 mb-3">
          <h2 className="font-serif text-base font-semibold text-zinc-900">
            Panduan Langkah demi Langkah
          </h2>
          <span className="font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
            {completedCount}/6 terisi
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 text-xs">
          {STEPS.map((step) => {
            const rawVal = spec[step.key];
            const filled = rawVal !== null && rawVal !== '';
            return (
              <div key={step.key} className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`font-mono text-[11px] tabular-nums shrink-0 ${
                    filled ? 'text-blue-600 font-semibold' : 'text-zinc-400'
                  }`}
                >
                  {filled ? <Check className="w-3.5 h-3.5 inline -mt-0.5" /> : step.num}
                </span>
                <span
                  className={`truncate ${
                    filled ? 'text-zinc-900 font-medium' : 'text-zinc-500'
                  }`}
                  title={filled ? `${step.label}: ${String(rawVal)}` : step.label}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isLatestAssistant = !isUser && latestAssistantMsg?.id === msg.id && idx === messages.length - 1;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="text-[11px] text-zinc-400 mb-1 px-1">
                {isUser ? 'Anda' : 'Storybook Assistant'}
              </div>
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-800 border border-zinc-200/70'
                }`}
              >
                {msg.content}
              </div>

              {isLatestAssistant &&
                msg.suggestions &&
                msg.suggestions.length > 0 &&
                stage === 'collecting' &&
                !isSpecReady && (
                  <div className="flex flex-wrap gap-2 mt-2.5 max-w-[95%]">
                    {msg.suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={isLoading}
                        onClick={() => onSendMessage(suggestion)}
                        className="px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start flex-col">
            <div className="text-[11px] text-zinc-400 mb-1 px-1">Storybook Assistant</div>
            <div className="inline-flex items-center gap-2 bg-zinc-100 border border-zinc-200/70 text-zinc-600 rounded-xl px-4 py-2.5 text-sm">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span>Sedang menyusun respons...</span>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800"
          >
            {errorMessage}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Contextual Action Bar when Ready */}
      {stage === 'collecting' && isSpecReady && (
        <div className="px-5 py-3 bg-blue-50/70 border-t border-blue-100 flex items-center justify-between gap-3">
          <div className="text-xs text-zinc-700">
            Semua 6 informasi lengkap. Siap menyusun acuan karakter & visual?
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={onGenerateBible}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Buat Acuan Visual
          </button>
        </div>
      )}

      {stage === 'confirming_bible' && (
        <div className="px-5 py-3 bg-blue-50/70 border-t border-blue-100 flex items-center justify-between gap-3">
          <div className="text-xs text-zinc-700">
            Acuan karakter siap. Lanjutkan menulis {spec.pageCount} halaman?
          </div>
          <button
            type="button"
            disabled={isLoading}
            onClick={onGeneratePages}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            Buat {spec.pageCount} Halaman
          </button>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleSubmit} className="p-3 border-t border-zinc-200 bg-white">
        <div className="flex items-end gap-2 bg-zinc-50 border border-zinc-200 rounded-xl px-3 py-2 focus-within:border-blue-600 focus-within:bg-white transition-colors">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder={
              stage === 'completed'
                ? 'Minta revisi halaman tertentu, mis. "Revisi halaman 2 agar suasananya lebih ceria"...'
                : 'Ketik jawaban Anda di sini...'
            }
            className="flex-1 bg-transparent text-sm text-zinc-900 placeholder:text-zinc-400 resize-none focus:outline-none py-1 leading-snug"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            aria-label="Kirim pesan"
            className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </div>
      </form>
    </aside>
  );
};
