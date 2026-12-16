import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import type { CharacterBible, ChatMessage, StoryPage, StorySpec } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_ID = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function parseJsonSafe<T>(raw: string | undefined): T {
  if (!raw) {
    throw new Error('Empty response from Gemini API.');
  }
  const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

function handleApiError(res: express.Response, err: unknown) {
  console.error('Gemini API error:', err);
  const message = err instanceof Error ? err.message : 'Unexpected server error.';
  if (message.includes('GEMINI_API_KEY')) {
    res.status(500).json({ error: 'API key is not configured on the server. Check Settings > Secrets.' });
    return;
  }
  if (message.includes('403') || message.includes('PERMISSION_DENIED')) {
    res.status(403).json({ error: 'Permission denied by Gemini API. Please verify your API key in Settings > Secrets.' });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({ error: 'Rate limit reached on Gemini API. Please wait a moment and try again.' });
    return;
  }
  if (message.includes('400') || message.includes('INVALID_ARGUMENT') || message.includes('API_KEY_INVALID')) {
    res.status(400).json({ error: `Invalid request or API key: ${message}` });
    return;
  }
  res.status(500).json({ error: message });
}

const app = express();
app.use(express.json({ limit: '2mb' }));

// 1. Guided One-by-One Conversation Turn
app.post('/api/assistant/turn', async (req, res) => {
  try {
    const { messages, currentSpec } = req.body as {
      messages: ChatMessage[];
      currentSpec: StorySpec;
    };

    const ai = getAiClient();

    const systemInstruction = `Kamu adalah "Storybook & Visual Consistency Assistant" yang membantu pengguna membuat buku cerita anak serta prompt gambar text-to-image yang konsisten di setiap halaman dan sesuai dengan ukuran kertas yang dipilih.

ATURAN PERCAKAPAN (STRICT ONE-BY-ONE):
1. Tugasmu pada tahap ini adalah mengumpulkan 6 informasi inti secara berurutan SATU PER SATU:
   - Langkah 1 (title): JUDUL CERITA yang diinginkan (atau tawarkan bantuan merumuskan judul jika pengguna baru punya ide).
   - Langkah 2 (style): GAYA ILUSTRASI (contoh: Watercolor Storybook, 3D Cartoon, Pastel Digital Illustration, Flat Vector).
   - Langkah 3 (ageGroup): UMUR ANAK target pembaca (contoh: 2-4 tahun, 5-7 tahun, 8-10 tahun).
   - Langkah 4 (pageCount): JUMLAH HALAMAN yang diinginkan (contoh: 5, 8, 10).
   - Langkah 5 (language): PILIHAN BAHASA untuk cerita dan respon asisten (contoh: Bahasa Indonesia, English, Bilingual ID-EN).
   - Langkah 6 (paperSize): UKURAN KERTAS yang diinginkan (contoh: A4 Portrait, A4 Landscape, Square 1:1, A5 Portrait).
2. Ajukan HANYA SATU pertanyaan utama pada setiap giliran. Jangan pernah menumpuk beberapa pertanyaan sekaligus.
3. Gunakan bahasa yang ramah, hangat, jelas, dan mudah dipahami. Jika pengguna bingung atau baru memulai pertanyaan, sertakan 2-4 pilihan cepat singkat di "quickSuggestions".
4. Catat jawaban pengguna ke dalam "extractedSpec" secara akurat. Pertahankan nilai yang sudah terkumpul sebelumnya kecuali pengguna secara eksplisit merevisinya.
5. Jika pengguna memberikan beberapa informasi sekaligus dalam satu balasan, isi semua kolom yang jelas pada "extractedSpec", jangan tanyakan ulang yang sudah ada, dan langsung ajukan SATU pertanyaan berikutnya yang masih null/kosong.
6. Bahasa respon: Gunakan Bahasa Indonesia secara default, atau ikuti pilihan bahasa pengguna begitu langkah ke-5 (language) sudah terisi.
7. Jika SEMUA 6 kolom (title, style, ageGroup, pageCount, language, paperSize) sudah terisi lengkap:
   - Set "readyForConfirmation" = true
   - Set "nextMissingStep" = "ready_for_bible"
   - Rangkum keenam informasi dengan hangat dalam "reply" dan tanyakan konfirmasi singkat apakah pengguna siap dibuatkan "Character, Style & Paper Bible" beserta rencana ceritanya.

Status extractedSpec saat ini: ${JSON.stringify(currentSpec)}`;

    const transcript = messages
      .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Asisten'}: ${m.content}`)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Riwayat percakapan:\n${transcript}\n\nBerikan respon JSON untuk giliran asisten berikutnya.`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Pesan ramah asisten yang berisi HANYA SATU pertanyaan berikutnya (atau konfirmasi akhir jika semua 6 data lengkap).',
            },
            extractedSpec: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Isi judul cerita jika sudah diketahui, atau string kosong "" jika belum.' },
                style: { type: 'string', description: 'Isi gaya ilustrasi jika sudah diketahui, atau string kosong "" jika belum.' },
                ageGroup: { type: 'string', description: 'Isi umur anak jika sudah diketahui, atau string kosong "" jika belum.' },
                pageCount: { type: 'integer', description: 'Isi jumlah halaman jika sudah diketahui, atau 0 jika belum.' },
                language: { type: 'string', description: 'Isi pilihan bahasa jika sudah diketahui, atau string kosong "" jika belum.' },
                paperSize: { type: 'string', description: 'Isi ukuran kertas jika sudah diketahui, atau string kosong "" jika belum.' },
              },
              required: ['title', 'style', 'ageGroup', 'pageCount', 'language', 'paperSize'],
            },
            nextMissingStep: {
              type: 'string',
              enum: ['title', 'style', 'ageGroup', 'pageCount', 'language', 'paperSize', 'ready_for_bible'],
            },
            quickSuggestions: {
              type: 'array',
              items: { type: 'string' },
              description: '2 sampai 4 contoh singkat untuk membantu pengguna menjawab pertanyaan saat ini.',
            },
            readyForConfirmation: {
              type: 'boolean',
            },
          },
          required: ['reply', 'extractedSpec', 'nextMissingStep', 'quickSuggestions', 'readyForConfirmation'],
        },
      },
    });

    const raw = parseJsonSafe<{
      reply: string;
      extractedSpec: {
        title: string;
        style: string;
        ageGroup: string;
        pageCount: number;
        language: string;
        paperSize: string;
      };
      nextMissingStep: string;
      quickSuggestions: string[];
      readyForConfirmation: boolean;
    }>(interaction.output_text);

    const normalizedSpec: StorySpec = {
      title: raw.extractedSpec.title?.trim() ? raw.extractedSpec.title.trim() : null,
      style: raw.extractedSpec.style?.trim() ? raw.extractedSpec.style.trim() : null,
      ageGroup: raw.extractedSpec.ageGroup?.trim() ? raw.extractedSpec.ageGroup.trim() : null,
      pageCount: raw.extractedSpec.pageCount && raw.extractedSpec.pageCount > 0 ? raw.extractedSpec.pageCount : null,
      language: raw.extractedSpec.language?.trim() ? raw.extractedSpec.language.trim() : null,
      paperSize: raw.extractedSpec.paperSize?.trim() ? raw.extractedSpec.paperSize.trim() : null,
    };

    res.json({
      reply: raw.reply,
      extractedSpec: normalizedSpec,
      nextMissingStep: raw.nextMissingStep,
      quickSuggestions: raw.quickSuggestions ?? [],
      readyForConfirmation: Boolean(
        raw.readyForConfirmation &&
          normalizedSpec.title &&
          normalizedSpec.style &&
          normalizedSpec.ageGroup &&
          normalizedSpec.pageCount &&
          normalizedSpec.language &&
          normalizedSpec.paperSize
      ),
    });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 2. Generate Character, Style & Paper Bible
app.post('/api/assistant/bible', async (req, res) => {
  try {
    const { spec } = req.body as { spec: StorySpec };
    const ai = getAiClient();

    const systemInstruction = `Kamu adalah Storybook & Visual Consistency Assistant. Susun "Character, Style & Paper Bible" yang detail, aman untuk anak, hangat, dan sangat konsisten sebelum menulis halaman cerita.

Ketentuan:
1. Tulis "summary", "moralLesson", "ageOrRole", "role" pendukung, dan catatan narasi dalam bahasa pilihan pengguna (${spec.language || 'Bahasa Indonesia'}).
2. Tulis deskripsi visual yang dipakai sebagai acuan prompt ("fullVisualAnchor", "artStyle", "lighting", "colorPalette", "textureAndMedium", "framingRules", "safeSpaceNotes") dalam bahasa Inggris yang presisi dan kaya visual agar siap langsung dipakai di generator gambar text-to-image (seperti Imagen, Midjourney, Flux).
3. "fullVisualAnchor" harus merangkum identitas fisik lengkap tokoh utama dalam 1 paragraf padat (usia/spesies, bentuk wajah, rambut/kepala, pakaian khas, warna dominan, aksesori unik) tanpa kata-kata ambigu.
4. Tentukan "orientation" secara akurat berdasarkan ukuran kertas "${spec.paperSize}":
   - Jika portrait / vertikal (mis. A4 Portrait, A5 Portrait, Letter Portrait) -> "portrait"
   - Jika landscape / horizontal (mis. A4 Landscape, A5 Landscape) -> "landscape"
   - Jika square / persegi / 1:1 -> "square"
5. Jelaskan implikasi ukuran kertas tersebut pada komposisi gambar dan ruang aman teks ("framingRules" & "safeSpaceNotes").`;

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Buat Character, Style & Paper Bible untuk buku cerita dengan spesifikasi berikut:
- Judul: ${spec.title}
- Gaya Ilustrasi: ${spec.style}
- Umur Anak: ${spec.ageGroup}
- Jumlah Halaman: ${spec.pageCount}
- Pilihan Bahasa: ${spec.language}
- Ukuran Kertas: ${spec.paperSize}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            moralLesson: { type: 'string' },
            mainCharacter: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                ageOrRole: { type: 'string' },
                faceShape: { type: 'string' },
                hairOrHead: { type: 'string' },
                outfit: { type: 'string' },
                dominantColors: { type: 'string' },
                signatureAccessory: { type: 'string' },
                fullVisualAnchor: { type: 'string' },
              },
              required: [
                'name',
                'ageOrRole',
                'faceShape',
                'hairOrHead',
                'outfit',
                'dominantColors',
                'signatureAccessory',
                'fullVisualAnchor',
              ],
            },
            supportingCharacters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  visualTraits: { type: 'string' },
                },
                required: ['name', 'role', 'visualTraits'],
              },
            },
            visualStyleGuide: {
              type: 'object',
              properties: {
                artStyle: { type: 'string' },
                lighting: { type: 'string' },
                colorPalette: { type: 'string' },
                textureAndMedium: { type: 'string' },
              },
              required: ['artStyle', 'lighting', 'colorPalette', 'textureAndMedium'],
            },
            paperAndComposition: {
              type: 'object',
              properties: {
                paperSize: { type: 'string' },
                orientation: { type: 'string', enum: ['portrait', 'landscape', 'square'] },
                aspectRatioLabel: { type: 'string' },
                framingRules: { type: 'string' },
                safeSpaceNotes: { type: 'string' },
              },
              required: ['paperSize', 'orientation', 'aspectRatioLabel', 'framingRules', 'safeSpaceNotes'],
            },
          },
          required: ['summary', 'moralLesson', 'mainCharacter', 'supportingCharacters', 'visualStyleGuide', 'paperAndComposition'],
        },
      },
    });

    const bible = parseJsonSafe<CharacterBible>(interaction.output_text);
    res.json({ bible });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 3. Generate All Pages Consistently
app.post('/api/assistant/generate-pages', async (req, res) => {
  try {
    const { spec, bible } = req.body as { spec: StorySpec; bible: CharacterBible };
    const totalPages = Math.max(1, Math.min(20, Number(spec.pageCount) || 5));
    const ai = getAiClient();

    const systemInstruction = `Kamu adalah Storybook & Visual Consistency Assistant. Hasilkan tepat ${totalPages} halaman buku cerita anak (dari Halaman 1 hingga Halaman ${totalPages}) yang mengikuti Character, Style & Paper Bible secara ketat.

ATURAN PENULISAN CERITA (sesuai umur anak "${spec.ageGroup}" dan bahasa "${spec.language}"):
- Usia balita/dini (2-4 tahun): kalimat sangat pendek (1-2 kalimat per halaman), sederhana, repetitif, fokus pada aksi konkret dan emosi dasar.
- Usia prasekolah/awal SD (5-7 tahun): alur awal-tengah-akhir yang jelas, kosakata hangat dan imajinatif, dialog ringan, pesan moral halus.
- Usia sekolah dasar lanjut (8-10 tahun): alur lebih kaya, dialog hidup, deskripsi imajinatif, konflik ringan dan resolusi bermakna.
- Pastikan seluruh cerita memiliki alur utuh dari pembukaan di Halaman 1 sampai penutup hangat di Halaman ${totalPages}.

ATURAN PROMPT GAMBAR TEXT-TO-IMAGE (WAJIB KONSISTEN ANTARHALAMAN):
1. Setiap "imagePrompt" WAJIB berdiri sendiri (self-contained) dan ditulis dalam bahasa Inggris deskriptif yang siap ditempel ke text-to-image generator.
2. SETIAP "imagePrompt" WAJIB mengulang secara eksplisit:
   - Gaya ilustrasi & medium: ${bible.visualStyleGuide.artStyle}, ${bible.visualStyleGuide.textureAndMedium}, ${bible.visualStyleGuide.lighting}, palette: ${bible.visualStyleGuide.colorPalette}.
   - Deskripsi fisik & pakaian lengkap karakter utama: ${bible.mainCharacter.fullVisualAnchor}.
   - Jika ada tokoh pendukung yang muncul di halaman tersebut, ulangi juga ciri visual singkatnya dari Bible.
   - Keterangan ukuran kertas & orientasi komposisi: ${bible.paperAndComposition.paperSize} (${bible.paperAndComposition.orientation}, ${bible.paperAndComposition.aspectRatioLabel}), ${bible.paperAndComposition.framingRules}, ${bible.paperAndComposition.safeSpaceNotes}.
3. Ubah HANYA pose, ekspresi wajah, aksi/aktivitas, sudut kamera, dan latar tempat sesuai adegan halaman tersebut.
4. DILARANG menggunakan frasa ambigu seperti "same character as before", "like the previous page", "consistent with earlier image", atau "seperti sebelumnya". Selalu tulis deskripsi visual eksplisit.`;

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Buat ${totalPages} halaman lengkap untuk buku cerita "${spec.title}".
Ringkasan Bible:
${JSON.stringify(bible, null, 2)}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            pages: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  pageNumber: { type: 'integer' },
                  sceneTitle: { type: 'string' },
                  storyText: { type: 'string' },
                  imagePrompt: { type: 'string' },
                  cameraAngle: { type: 'string' },
                  mood: { type: 'string' },
                },
                required: ['pageNumber', 'sceneTitle', 'storyText', 'imagePrompt', 'cameraAngle', 'mood'],
              },
            },
          },
          required: ['pages'],
        },
      },
    });

    const result = parseJsonSafe<{ pages: StoryPage[] }>(interaction.output_text);
    const normalizedPages = result.pages
      .slice(0, totalPages)
      .map((p, idx) => ({ ...p, pageNumber: idx + 1 }));

    res.json({ pages: normalizedPages });
  } catch (err) {
    handleApiError(res, err);
  }
});

// 4. Revise Single Page Without Breaking Consistency
app.post('/api/assistant/revise-page', async (req, res) => {
  try {
    const { spec, bible, existingPages, pageNumber, revisionInstruction } = req.body as {
      spec: StorySpec;
      bible: CharacterBible;
      existingPages: StoryPage[];
      pageNumber: number;
      revisionInstruction: string;
    };

    const targetPage = existingPages.find((p) => p.pageNumber === pageNumber);
    if (!targetPage) {
      res.status(404).json({ error: `Page ${pageNumber} not found.` });
      return;
    }

    const ai = getAiClient();

    const systemInstruction = `Kamu adalah Storybook & Visual Consistency Assistant. Revisi HANYA Halaman ${pageNumber} sesuai permintaan pengguna sambil menjaga:
1. Kesesuaian umur "${spec.ageGroup}" dan bahasa "${spec.language}".
2. Kesinambungan alur cerita dengan halaman sebelum dan sesudahnya.
3. Konsistensi visual penuh terhadap Character, Style & Paper Bible:
   - Gaya: ${bible.visualStyleGuide.artStyle}, ${bible.visualStyleGuide.textureAndMedium}, ${bible.visualStyleGuide.lighting}.
   - Karakter Utama: ${bible.mainCharacter.fullVisualAnchor}.
   - Kertas & Orientasi: ${bible.paperAndComposition.paperSize} (${bible.paperAndComposition.orientation}, ${bible.paperAndComposition.aspectRatioLabel}), ${bible.paperAndComposition.framingRules}.
4. Dilarang menulis kata ambigu seperti "same as before" dalam imagePrompt.`;

    const contextSummary = existingPages
      .map((p) => `Halaman ${p.pageNumber} (${p.sceneTitle}): ${p.storyText}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_ID,
      system_instruction: systemInstruction,
      input: `Konteks seluruh cerita:\n${contextSummary}\n\nData Halaman ${pageNumber} saat ini:\n${JSON.stringify(targetPage)}\n\nPermintaan revisi pengguna:\n${revisionInstruction}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            page: {
              type: 'object',
              properties: {
                pageNumber: { type: 'integer' },
                sceneTitle: { type: 'string' },
                storyText: { type: 'string' },
                imagePrompt: { type: 'string' },
                cameraAngle: { type: 'string' },
                mood: { type: 'string' },
              },
              required: ['pageNumber', 'sceneTitle', 'storyText', 'imagePrompt', 'cameraAngle', 'mood'],
            },
            assistantNote: { type: 'string' },
          },
          required: ['page', 'assistantNote'],
        },
      },
    });

    const data = parseJsonSafe<{ page: StoryPage; assistantNote: string }>(interaction.output_text);
    data.page.pageNumber = pageNumber;
    res.json(data);
  } catch (err) {
    handleApiError(res, err);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Lentera Pustaka server listening on http://localhost:${PORT}`);
  });
}

startServer();
