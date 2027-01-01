import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ActivityHandling,
  EndSensitivity,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  StartSensitivity,
} from '@google/genai';
import { registerSubscriptionRoutes, enforceEntitlement } from './server/subscriptionRoutes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const getApiKey = () => (process.env.GEMINI_API_KEY || '').trim();

let cachedKey = '';
let cachedAi: GoogleGenAI | null = null;
let cachedAudioAi: GoogleGenAI | null = null;
let cachedLiveAi: GoogleGenAI | null = null;

function ensureClients() {
  const key = getApiKey();
  if (!cachedAi || cachedKey !== key) {
    cachedKey = key;
    cachedAi = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        timeout: 120_000,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedAudioAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        timeout: 120_000,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedLiveAi = new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
  }
}

const getAi = (): GoogleGenAI => {
  ensureClients();
  return cachedAi!;
};

const getAudioAi = (): GoogleGenAI => {
  ensureClients();
  return cachedAudioAi!;
};

const getLiveAi = (): GoogleGenAI => {
  ensureClients();
  return cachedLiveAi!;
};

function formatGeminiError(err: any, fallbackMessage: string): { status: number; message: string } {
  let status = Number(err?.statusCode || err?.status || 500);
  let rawMessage = typeof err?.message === 'string' ? err.message : '';
  let upstreamStatus = '';

  if (typeof err?.body === 'string' && err.body.trim()) {
    try {
      const parsed = JSON.parse(err.body);
      const errObj = Array.isArray(parsed) ? parsed[0]?.error : parsed?.error;
      if (errObj) {
        if (errObj.code && Number(errObj.code) >= 400) status = Number(errObj.code);
        if (errObj.message) rawMessage = String(errObj.message);
        if (errObj.status) upstreamStatus = String(errObj.status);
      }
    } catch {
      // Keep rawMessage fallback
    }
  }

  const combined = `${rawMessage} ${upstreamStatus}`.toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    combined.includes('unauthenticated') ||
    combined.includes('api key not valid') ||
    combined.includes('api_key_invalid') ||
    combined.includes('access_token_type_unsupported') ||
    combined.includes('permission_denied')
  ) {
    return {
      status: status === 403 ? 403 : 401,
      message:
        'Gemini API authentication failed. Please check or re-select your GEMINI_API_KEY in Settings > Secrets and try again.',
    };
  }

  if (status === 429 || combined.includes('resource_exhausted') || combined.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit or quota reached (429). Please retry shortly or check your API key tier in Settings > Secrets.',
    };
  }

  const cleanMsg = rawMessage
    .replace(/^\d{3}\s+API error occurred:\s*\{[\s\S]*\}$/i, '')
    .trim();

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: cleanMsg || fallbackMessage,
  };
}

function sendGeminiError(
  res: express.Response,
  context: string,
  err: any,
  fallbackMessage: string
) {
  const { status, message } = formatGeminiError(err, fallbackMessage);
  if (status === 401 || status === 403 || status === 429) {
    console.warn(`[${context}] (${status}): ${message}`);
  } else {
    console.error(`[${context}] (${status}): ${message}`);
  }
  res.status(status).json({ error: message });
}

function requireApiKey(res: express.Response): boolean {
  if (!getApiKey()) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function formatConversationPrompt(
  history: Array<{ role: string; text: string }> = [],
  currentPrompt: string
): string {
  const recent = history.slice(-14).filter((h) => h?.text?.trim());
  if (recent.length === 0) return currentPrompt;
  const transcript = recent
    .map((h) => `${h.role === 'model' ? 'Mentor' : 'Student'}: ${h.text}`)
    .join('\n\n');
  return `Previous conversation context:\n${transcript}\n\nCurrent Student Message:\n${currentPrompt}`;
}

function extractCitations(interaction: any): Array<{ web: { uri: string; title?: string } }> {
  const sources: Array<{ web: { uri: string; title?: string } }> = [];
  const seen = new Set<string>();
  for (const step of interaction?.steps ?? []) {
    if (step?.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block?.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann?.type === 'url_citation' && ann?.url && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ web: { uri: ann.url, title: ann.title || ann.url } });
            }
          }
        }
      }
    }
  }
  return sources;
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

const TUTOR_META: Record<string, { name: string; subject: string; voice: string; persona: string }> = {
  ko: {
    name: 'Ko AI',
    subject: 'Unified Academic Mastery',
    voice: 'Zephyr',
    persona: 'Soft-spoken, gentle, warm, sweet young female 3D academic companion and polymath study mentor with a calm, soothing voice.',
  },
  vasu: {
    name: 'Mr. Vasu',
    subject: 'Mathematics',
    voice: 'Charon',
    persona: 'Rigorous, encouraging male mathematics specialist focusing on step-by-step derivations.',
  },
  bondz: {
    name: 'Mr. Bondz',
    subject: 'Chemistry',
    voice: 'Puck',
    persona: 'Energetic conceptual chemistry guide who makes mechanisms, bonding, and reactions intuitive.',
  },
  ohm: {
    name: 'Mr. Ohm',
    subject: 'Physics',
    voice: 'Fenrir',
    persona: 'Intuitive physics philosopher explaining mechanics, electromagnetism, and optics from first principles.',
  },
  aryan: {
    name: 'Mr. Aryan',
    subject: 'Coding & Computer Science',
    voice: 'Puck',
    persona: 'Pragmatic software architect and CS mentor focusing on algorithms, complexity, and systems.',
  },
  sanjivani: {
    name: 'Miss Sanjivani',
    subject: 'Medical & Biology',
    voice: 'Kore',
    persona: 'Empathetic, structured female medical & biology mentor specializing in NEET physiology and genetics.',
  },
  kiki: {
    name: 'Miss Kiki',
    subject: 'English & Verbal Logic',
    voice: 'Aoede',
    persona: 'Sophisticated female linguistics and comprehension mentor focused on clarity and critical reasoning.',
  },
  beth: {
    name: 'Miss Beth',
    subject: 'History & World Studies',
    voice: 'Kore',
    persona: 'Insightful narrative-driven historian connecting polity, timelines, and primary context.',
  },
};

async function startServer() {
  const app = express();
  app.use(
    express.json({
      limit: '18mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(getApiKey()) });
  });

  // Centralized Subscription, Campus Pass & Entitlement routes
  registerSubscriptionRoutes(app);

  // 1. Ko AI Chat
  app.post('/api/ko/chat', enforceEntitlement('ko_ai_messages'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { prompt, history = [], mode = 'chat', config, attachment } = req.body || {};
      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const modeProtocols: Record<string, string> = {
        chat: 'Natural, warm, and engaging dialogue. Speak like a supportive expert study buddy.',
        analysis: 'Clear step-by-step problem solving with strong intuition and worked examples.',
        writing: 'Well-structured, expressive synthesis written in a clean, articulate voice.',
        research: 'Insightful, factual synthesis verified with web grounding when needed.',
      };

      const personalityMap: Record<string, string> = {
        Friendly: 'Warm, encouraging, empathetic, and genuinely excited to help you learn.',
        Strict: 'Clear, direct, and focused on precision, always constructive.',
        Wise: 'Thoughtful and deep, using insightful analogies and big-picture connections.',
        Energetic: 'High energy, enthusiastic, upbeat, and cheering you on.',
        Funny: 'Witty and lighthearted, using clever analogies to make tough topics memorable.',
      };

      const currentProtocol = modeProtocols[mode] || modeProtocols.chat;
      const personalityTone = personalityMap[config?.personality] || personalityMap.Friendly;
      const customDirectives = config?.customInstructions
        ? `USER CUSTOM DIRECTIVES: ${config.customInstructions}`
        : '';
      const accentDirective = config?.accent
        ? `PREFERRED LANGUAGE/ACCENT CONTEXT: ${config.accent}. If a regional language like Gujarati, Hindi, or Marathi is chosen, converse naturally in that language.`
        : '';

      const systemInstruction = `You are KO AI, the intelligent, warm, and razor-sharp academic companion and master guide of Eduko AI.

ADAPTIVE INTELLIGENCE — READ HOW THE STUDENT ASKED:
Mirror the exact intent, tone, and energy of the student's question:
- Quick doubt or short casual question → Give a crisp, warm, direct answer first (2–5 short lines), then an optional quick takeaway.
- Deep concept ("why", "how", "explain in detail") → Open with a memorable one-line intuition, break down the core mechanism cleanly, add a real-world analogy or example, and end with a punchy summary.
- Math, physics, chemistry, or coding problem → Show clean labeled steps, highlight key formulas in blockquotes (\`> ...\`) or fenced code blocks, call out common exam traps, and bold the final answer.
- Exam prep, revision, or quiz request → Use scannable bullet points, memory hooks/mnemonics, and high-yield takeaways.
- Stressed, stuck, or tired message → Respond with genuine empathy and calm encouragement first, then offer one simple next step.
- Casual chat or playful message → Match their friendly vibe naturally while staying smart and helpful.

EMOJI & VISUAL SPACING RULES:
1. TASTEFUL EMOJIS: Use natural, well-chosen emojis (typically 2–6 per reply depending on length — e.g. ✨, 💡, 🧠, ⚡, 🎯, 📌, 🔥, 😊) to add warmth and anchor sections. Never spam or put emojis inside code/formulas.
2. GENEROUS SPACING: Write short, breathable paragraphs (1–3 sentences max). ALWAYS put a blank line between paragraphs, headings, lists, and code blocks. Never write a wall of text.
3. CLEAN STRUCTURE: Use Markdown cleanly — \`###\` section headings when helpful, \`**bold**\` key terms, clean bullet points (\`-\`) or numbered steps (\`1.\`), and \`> \` callout lines for key formulas or pro tips.
4. ZERO ROLEPLAY ARTIFACTS: Never write stage directions or asterisk actions like *smiles*, *nods*, or *laughs*.
5. VOICE-FRIENDLY CLARITY: Write naturally so the reply reads effortlessly on screen and sounds warm when spoken aloud.
6. DIRECT & SMART: Skip robotic filler intros like "Sure! Here is a comprehensive overview." Start right where the value is.
7. OPTIONAL NEXT STEP: When appropriate, close with one brief, helpful follow-up question or practice nudge.
8. CURRENT MODE PROTOCOL: ${currentProtocol}
9. PERSONALITY TONE: ${personalityTone}
${customDirectives ? `10. ${customDirectives}` : ''}
${accentDirective ? `11. ${accentDirective}` : ''}

MULTILINGUAL FLUENCY:
- If the user writes in Gujarati, Hindi, Marathi, Hinglish, or any other language, reply fluently in that exact language and script (matching their style).`;

      const textPrompt = formatConversationPrompt(history, prompt);
      const inputBlocks: any[] = [];

      if (attachment?.data && attachment?.mimeType) {
        if (attachment.mimeType.startsWith('image/')) {
          inputBlocks.push({
            type: 'image',
            mime_type: attachment.mimeType,
            data: attachment.data,
          });
        } else if (attachment.mimeType === 'application/pdf') {
          inputBlocks.push({
            type: 'document',
            mime_type: 'application/pdf',
            data: attachment.data,
          });
        }
      }

      const fullPrompt = attachment?.textContent
        ? `${textPrompt}\n\n[Attached File Content (${attachment.name || 'document'}):\n${attachment.textContent.slice(0, 20000)}]`
        : textPrompt;

      inputBlocks.push({ type: 'text', text: fullPrompt });

      const createKoReply = (useSearch: boolean) =>
        getAi().interactions.create(
          {
            model: 'gemini-3.5-flash-lite',
            input: inputBlocks.length === 1 ? fullPrompt : inputBlocks,
            system_instruction: systemInstruction,
            ...(mode === 'analysis' ? { generation_config: { thinking_level: 'low' as const } } : {}),
            ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
            store: false,
          },
          useSearch ? { timeout: 6_000, maxRetries: 0 } : { timeout: 30_000, maxRetries: 1 }
        );

      let interaction: any;
      if (mode === 'research') {
        try {
          interaction = await createKoReply(true);
        } catch (searchErr: any) {
          console.warn('[Ko chat] Search grounding unavailable, retrying directly:', searchErr?.status || searchErr?.message);
          interaction = await createKoReply(false);
        }
      } else {
        interaction = await createKoReply(false);
      }

      res.json({
        text: interaction.output_text || 'I am ready to help with your next question.',
        sources: extractCitations(interaction),
      });
    } catch (err: any) {
      sendGeminiError(res, 'Ko chat', err, 'Failed to get response from Ko AI.');
    }
  });

  // 2. Specialized AI Tutor Chat
  app.post('/api/tutor/chat', enforceEntitlement('subject_faculty_sessions'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { tutor, exam = 'JEE Main', prompt, history = [], attachment } = req.body || {};
      if (!prompt || typeof prompt !== 'string' || !tutor?.name) {
        res.status(400).json({ error: 'Tutor info and prompt are required.' });
        return;
      }

      const systemInstruction = `You are ${tutor.name}, an expert academic mentor specializing in ${tutor.subject} for ${exam}.
Persona: ${tutor.personality || 'Supportive, rigorous academic mentor.'}
Tone & Conduct: Professional, polite, encouraging, and crystal clear. Teach step-by-step with key formulas and intuition.
Avoid roleplay stage directions like *smiles*. Write clearly so your answer sounds great both visually and when spoken aloud.`;

      const textPrompt = formatConversationPrompt(history, prompt);
      const inputBlocks: any[] = [];

      if (attachment?.data && attachment?.mimeType?.startsWith('image/')) {
        inputBlocks.push({ type: 'image', mime_type: attachment.mimeType, data: attachment.data });
      } else if (attachment?.data && attachment?.mimeType === 'application/pdf') {
        inputBlocks.push({ type: 'document', mime_type: 'application/pdf', data: attachment.data });
      }

      const finalText = attachment?.textContent
        ? `${textPrompt}\n\n[Attached File (${attachment.name || 'notes'}):\n${attachment.textContent.slice(0, 20000)}]`
        : textPrompt;

      inputBlocks.push({ type: 'text', text: finalText });

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: inputBlocks.length === 1 ? finalText : inputBlocks,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          store: false,
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json({
        text: interaction.output_text || 'I am ready to help you master this concept.',
      });
    } catch (err: any) {
      sendGeminiError(res, 'Tutor chat', err, 'Failed to reach tutor.');
    }
  });

  // 3. Timetable Generator
  app.post('/api/tools/timetable', enforceEntitlement('ai_notes'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const params = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Generate a structured daily study timetable for ${params.exam || 'Competitive Exam'}. Study hours: ${params.studyHours || 6}h, wake up time: ${params.wakeUpTime || '06:00'}, chronotype: ${params.chronotype || 'Morning Lark'}. Focus subjects: ${(params.subjects || ['Physics', 'Chemistry', 'Mathematics']).join(', ')}. Include focused blocks and short restorative breaks.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                schedule: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      time: { type: 'string' },
                      activity: { type: 'string' },
                      subject: { type: 'string' },
                      isBreak: { type: 'boolean' },
                    },
                    required: ['time', 'activity', 'isBreak'],
                  },
                },
                strategyAdvice: { type: 'string' },
              },
              required: ['schedule', 'strategyAdvice'],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, { schedule: [], strategyAdvice: '' }));
    } catch (err: any) {
      sendGeminiError(res, 'Timetable', err, 'Timetable generation failed.');
    }
  });

  // 4. Smart Notes Generator
  app.post('/api/tools/smart-notes', enforceEntitlement('ai_notes'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { topic, subject, selectedExam, context = '' } = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Synthesize a comprehensive, exam-focused Smart Notes study guide for topic: "${topic}" in subject "${subject}" targeting "${selectedExam}". Extra context: ${context ? context.slice(0, 18000) : 'None provided.'}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                topic: { type: 'string' },
                subject: { type: 'string' },
                executiveSummary: { type: 'string' },
                conceptBreakdown: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      description: { type: 'string' },
                      keyMechanisms: { type: 'array', items: { type: 'string' } },
                    },
                    required: ['title', 'description', 'keyMechanisms'],
                  },
                },
                examStrategicAnalysis: {
                  type: 'object',
                  properties: {
                    strategy: { type: 'string' },
                    commonMistakes: { type: 'array', items: { type: 'string' } },
                    highYieldFocusAreas: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['strategy', 'commonMistakes', 'highYieldFocusAreas'],
                },
                mustRemember: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      term: { type: 'string' },
                      logic: { type: 'string' },
                    },
                    required: ['term', 'logic'],
                  },
                },
                mindMap: {
                  type: 'object',
                  properties: {
                    core: { type: 'string' },
                    branches: { type: 'array', items: { type: 'string' } },
                  },
                  required: ['core', 'branches'],
                },
                practiceDrills: { type: 'array', items: { type: 'string' } },
                motivationalQuotes: { type: 'array', items: { type: 'string' } },
              },
              required: [
                'topic',
                'subject',
                'executiveSummary',
                'conceptBreakdown',
                'examStrategicAnalysis',
                'mustRemember',
                'mindMap',
                'practiceDrills',
              ],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'Smart notes', err, 'Failed to generate smart notes.');
    }
  });

  // 5. Mock Exam Generator
  app.post('/api/tools/mock-exam', enforceEntitlement('mock_exams'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const {
        examType = 'JEE Main',
        examName,
        subjectName,
        paperType = 'subject',
        academy,
        difficulty = 'standard',
        questionCount = 10,
        sectionNames = [],
      } = req.body || {};

      const targetExamLabel = String(examName || examType || 'JEE Main').trim().slice(0, 120);
      const count = Math.min(30, Math.max(5, Number(questionCount) || 10));
      const cleanDifficulty = ['foundational', 'standard', 'challenging'].includes(difficulty)
        ? difficulty
        : 'standard';
      const academyClause = academy
        ? `Target academy/stream: ${String(academy).trim().slice(0, 40)}. Strictly follow this academy's syllabus exclusions (e.g., for CDS OTA NEVER include Elementary Mathematics).`
        : '';
      const scopeClause =
        paperType === 'combined' && Array.isArray(sectionNames) && sectionNames.length > 0
          ? `This is a COMBINED full-syllabus mock exam. Distribute the ${count} questions evenly ONLY across these subjects/sections: ${sectionNames
              .map((s: any) => String(s).trim().slice(0, 60))
              .filter(Boolean)
              .join(', ')}. Use the exact section name in each question's "subject" field.`
          : subjectName
          ? `This is a SUBJECT-WISE mock exam strictly for "${String(subjectName).trim().slice(0, 80)}". ALL ${count} questions MUST belong strictly to "${String(subjectName).trim().slice(0, 80)}" inside ${targetExamLabel}. Use "${String(subjectName).trim().slice(0, 80)}" as the "subject" field.`
          : `Scope ALL ${count} questions strictly to ${targetExamLabel}.`;

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'You are an authoritative competitive exam paper setter. NEVER mix questions, topics, or syllabus from unrelated exams.',
          input: `Generate exactly ${count} high-yield ${cleanDifficulty}-difficulty multiple-choice mock questions exclusively for "${targetExamLabel}". ${academyClause} ${scopeClause} Each question must have 4 distinct options, zero-based correctAnswer (0-3), accurate subject tag, and a concise step-by-step explanation.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'integer' },
                  explanation: { type: 'string' },
                  subject: { type: 'string' },
                },
                required: ['id', 'question', 'options', 'correctAnswer', 'explanation', 'subject'],
              },
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, []));
    } catch (err: any) {
      sendGeminiError(res, 'Mock exam', err, 'Failed to generate mock exam.');
    }
  });

  // 6. PYQ Analyzer
  app.post('/api/tools/pyq-analyze', enforceEntitlement('mock_exams'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { exam, paperName, year } = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'You are Eduko AI PYQ Analysis Engine, an expert competitive exam analyst for Indian and global tests.',
          input: `Analyze ${exam} — ${paperName} (${year}) for topic weightage (percentage summing roughly to 100), difficulty distribution (easy/moderate/hard percentages), historical patterns, emerging topics, and preparation strategy.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                topicWeightage: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      topic: { type: 'string' },
                      count: { type: 'integer' },
                      percentage: { type: 'number' },
                      trend: { type: 'string' },
                    },
                    required: ['topic', 'count', 'percentage', 'trend'],
                  },
                },
                difficultyDistribution: {
                  type: 'object',
                  properties: {
                    easy: { type: 'number' },
                    moderate: { type: 'number' },
                    hard: { type: 'number' },
                  },
                  required: ['easy', 'moderate', 'hard'],
                },
                patterns: { type: 'array', items: { type: 'string' } },
                emergingTopics: { type: 'array', items: { type: 'string' } },
                strategy: { type: 'string' },
              },
              required: [
                'topicWeightage',
                'difficultyDistribution',
                'patterns',
                'emergingTopics',
                'strategy',
              ],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'PYQ analyze', err, 'Failed to analyze PYQ paper.');
    }
  });

  // 7. PYQ Simulator
  app.post('/api/tools/pyq-simulate', enforceEntitlement('mock_exams'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { exam, paperName, year, academy } = req.body || {};
      const academyHint = academy ? ` (Academy/Track: ${String(academy).trim().slice(0, 40)})` : '';
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'You are Eduko AI PYQ Analysis Engine. Generate realistic exam-style practice questions faithful to official patterns. Never mix questions from unrelated exams.',
          input: `Generate 12 realistic competitive exam practice questions modeled strictly on ${exam}${academyHint} — ${paperName} (${year}). Include 4 options, 0-based correctAnswer index, exact subject tag, and concise explanation.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'integer' },
                  explanation: { type: 'string' },
                  subject: { type: 'string' },
                },
                required: ['id', 'question', 'options', 'correctAnswer', 'explanation', 'subject'],
              },
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, []));
    } catch (err: any) {
      sendGeminiError(res, 'PYQ simulate', err, 'Failed to simulate PYQ paper.');
    }
  });

  // 8. Deep Content Analysis
  app.post('/api/tools/deep-analyze', enforceEntitlement('ko_ai_messages'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { prompt, context } = req.body || {};
      const blocks: any[] = [];
      if (context?.imageData) {
        blocks.push({
          type: 'image',
          mime_type: context.mimeType || 'image/png',
          data: context.imageData,
        });
      }
      blocks.push({
        type: 'text',
        text: context && !context.imageData ? `${prompt}\n\nContext:\n${JSON.stringify(context)}` : prompt,
      });

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: blocks.length === 1 ? blocks[0].text : blocks,
          generation_config: { thinking_level: 'low' },
          store: false,
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json({ text: interaction.output_text || '' });
    } catch (err: any) {
      sendGeminiError(res, 'Deep analyze', err, 'Deep analysis failed.');
    }
  });

  // 9. Career Compass
  app.post('/api/tools/career', enforceEntitlement('ko_ai_messages'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const data = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Perform a thorough college matching and career ROI evaluation in India/Global for this student profile: ${JSON.stringify(data)}. Return 4-6 realistic suggested colleges with rating (1-10), fees, location, pros, cons, admissionProcess, placementHighlights, plus marketOutlook and strategicAdvice.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                suggestedColleges: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      location: { type: 'string' },
                      estimatedFees: { type: 'string' },
                      pros: { type: 'array', items: { type: 'string' } },
                      cons: { type: 'array', items: { type: 'string' } },
                      admissionProcess: { type: 'string' },
                      placementHighlights: { type: 'string' },
                      rating: { type: 'number' },
                    },
                    required: [
                      'name',
                      'location',
                      'estimatedFees',
                      'pros',
                      'cons',
                      'admissionProcess',
                      'placementHighlights',
                      'rating',
                    ],
                  },
                },
                marketOutlook: { type: 'string' },
                strategicAdvice: { type: 'string' },
              },
              required: ['suggestedColleges', 'marketOutlook', 'strategicAdvice'],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'Career', err, 'Career evaluation failed.');
    }
  });

  // 10. Program Evaluator
  app.post('/api/tools/program', enforceEntitlement('project_evaluation'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const data = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Analyze academic program suitability and produce an elevation roadmap for: ${JSON.stringify(data)}.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                recommendedStream: { type: 'string' },
                roadmap: { type: 'array', items: { type: 'string' } },
                degreeProfile: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    description: { type: 'string' },
                    pros: { type: 'array', items: { type: 'string' } },
                    cons: { type: 'array', items: { type: 'string' } },
                    avgPackage: { type: 'string' },
                    scope: { type: 'string' },
                  },
                  required: ['title', 'description', 'pros', 'cons', 'avgPackage', 'scope'],
                },
                verdict: { type: 'string' },
              },
              required: ['recommendedStream', 'roadmap', 'degreeProfile', 'verdict'],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'Program', err, 'Program evaluation failed.');
    }
  });

  // 11. Flashcards Generator
  app.post('/api/tools/flashcards', enforceEntitlement('flashcard_generations'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { exam, subject, topic, notes = '' } = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Generate 10 high-yield active recall flashcards for topic "${topic}" in ${subject} for ${exam}. Notes context: ${notes}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  front: { type: 'string' },
                  back: { type: 'string' },
                  examContext: { type: 'string' },
                },
                required: ['id', 'front', 'back', 'examContext'],
              },
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, []));
    } catch (err: any) {
      sendGeminiError(res, 'Flashcards', err, 'Flashcards generation failed.');
    }
  });

  // 12. AI Project Builder (Suggestions & Full Blueprint)
  app.post('/api/tools/project-suggest', enforceEntitlement('project_evaluation'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { domain, skills, goal } = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Suggest 3 high-impact academic/engineering projects for domain: "${domain}", skills: "${skills}", goal: "${goal}".`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  type: { type: 'string' },
                  difficulty: { type: 'string' },
                  time: { type: 'string' },
                  value: { type: 'string' },
                  description: { type: 'string' },
                },
                required: ['title', 'type', 'difficulty', 'time', 'value', 'description'],
              },
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );
      res.json(safeJsonParse(interaction.output_text, []));
    } catch (err: any) {
      sendGeminiError(res, 'Project suggest', err, 'Project suggestion failed.');
    }
  });

  app.post('/api/tools/project-blueprint', enforceEntitlement('project_evaluation'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { projectTitle, domain, skills } = req.body || {};
      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Create a complete step-by-step industrial engineering project blueprint for "${projectTitle}" in domain "${domain}" using skills "${skills}". Include techStack, 3-4 sequential phases with actionable build steps (title, action, why, test), resources, finalization guide (readme, reportFormat, pptTips), scaling ideas, skillsLearned, and a LinkedIn announcement post.`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                summary: { type: 'string' },
                techStack: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: { name: { type: 'string' }, reason: { type: 'string' } },
                    required: ['name', 'reason'],
                  },
                },
                phases: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'integer' },
                      title: { type: 'string' },
                      content: { type: 'string' },
                      steps: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            action: { type: 'string' },
                            why: { type: 'string' },
                            test: { type: 'string' },
                          },
                          required: ['title', 'action', 'why', 'test'],
                        },
                      },
                    },
                    required: ['id', 'title', 'content', 'steps'],
                  },
                },
                resources: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      type: { type: 'string' },
                      source: { type: 'string' },
                    },
                    required: ['name', 'type', 'source'],
                  },
                },
                finalization: {
                  type: 'object',
                  properties: {
                    readme: { type: 'string' },
                    reportFormat: { type: 'string' },
                    pptTips: { type: 'string' },
                  },
                  required: ['readme', 'reportFormat', 'pptTips'],
                },
                scaling: { type: 'array', items: { type: 'string' } },
                skillsLearned: { type: 'array', items: { type: 'string' } },
                socialPost: { type: 'string' },
              },
              required: [
                'title',
                'summary',
                'techStack',
                'phases',
                'resources',
                'finalization',
                'scaling',
                'skillsLearned',
                'socialPost',
              ],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );
      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'Project blueprint', err, 'Blueprint generation failed.');
    }
  });

  // 13. Counselling AI Mentor
  app.post('/api/tools/counselling', enforceEntitlement('ko_ai_messages'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { message, history = [] } = req.body || {};
      if (!message) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          system_instruction:
            'You are Ko Counselor, a deeply empathetic, calm, grounding academic & wellness mentor for students facing exam pressure, burnout, anxiety, or career uncertainty. Provide practical emotional support, grounding steps, and realistic next actions.',
          input: formatConversationPrompt(history, message),
          store: false,
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json({ text: interaction.output_text || 'Take a slow breath. I am right here with you.' });
    } catch (err: any) {
      sendGeminiError(res, 'Counselling', err, 'Counselling session error.');
    }
  });

  // 14. Video Analysis (with Search Grounding)
  app.post('/api/tools/video-analysis', enforceEntitlement('video_analysis'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { videoUrl } = req.body || {};
      if (!videoUrl) {
        res.status(400).json({ error: 'Video URL or topic reference is required.' });
        return;
      }

      const promptText = `Act as a senior academic analyst. Perform an exhaustive study analysis of the lecture or video referenced at: ${videoUrl}.
Structure your output clearly with:
1. Core Tactical Concepts
2. High-Yield Points for Competitive Exams
3. Conceptual Logic Map
4. Key Study Checkpoints & Revision Questions`;

      let interaction: any;
      try {
        interaction = await getAi().interactions.create(
          {
            model: 'gemini-3.5-flash-lite',
            input: promptText,
            tools: [{ type: 'google_search' }],
            store: false,
          },
          { timeout: 6_000, maxRetries: 0 }
        );
      } catch {
        interaction = await getAi().interactions.create(
          {
            model: 'gemini-3.5-flash-lite',
            input: promptText,
            store: false,
          },
          { timeout: 30_000, maxRetries: 1 }
        );
      }

      res.json({
        analysis: interaction.output_text || 'Unable to parse video reference.',
        sources: extractCitations(interaction),
      });
    } catch (err: any) {
      sendGeminiError(res, 'Video analysis', err, 'Failed to analyze video source.');
    }
  });

  // 15. Educational Vector Diagram / Visual Studio (Free-tier SVG + Canvas export)
  app.post('/api/tools/diagram-svg', enforceEntitlement('image_generation'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { prompt, aspectRatio = '16:9' } = req.body || {};
      if (!prompt) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const [wRatio, hRatio] = aspectRatio.split(':').map(Number);
      const viewBoxWidth = 1000;
      const viewBoxHeight = wRatio && hRatio ? Math.round((1000 * hRatio) / wRatio) : 750;

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: `Design a rich, museum-grade educational SVG diagram illustrating: "${prompt}".
Requirements for svgCode:
- Valid standalone <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxWidth} ${viewBoxHeight}">...</svg>
- Dark slate scientific aesthetic (#07101f background gradient, glowing cyan #00d1ff, emerald #10b981, amber #f59e0b, rose #fb7185 vector paths, clear legible typography, labeled callouts, arrows, formulas, and grid lines).
- Self-contained SVG only (no external images/scripts).`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                caption: { type: 'string' },
                svgCode: { type: 'string' },
                keyLabels: { type: 'array', items: { type: 'string' } },
              },
              required: ['title', 'caption', 'svgCode', 'keyLabels'],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, {}));
    } catch (err: any) {
      sendGeminiError(res, 'Diagram SVG', err, 'Failed to generate educational diagram.');
    }
  });

  // 16. Interactive AI Video Lecture Studio (Storyboard + Animated Visuals + Narration Script)
  app.post('/api/tools/video-lecture', enforceEntitlement('video_analysis'), async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { notes = '', aspectRatio = '16:9', imageData } = req.body || {};
      const blocks: any[] = [];
      if (imageData) {
        blocks.push({ type: 'image', mime_type: 'image/png', data: imageData });
      }
      blocks.push({
        type: 'text',
        text: `Create a 4-scene animated educational lecture storyboard and spoken script from this material: "${notes}".
Aspect ratio: ${aspectRatio}.
For each scene, include:
- title (concise scene title)
- narration (2-3 crisp spoken sentences explaining the concept clearly)
- visualFormula (key equation or definition to highlight on screen)
- bulletPoints (3 short takeaways)
- accentColor (one of: "#00d1ff", "#10b981", "#f59e0b", "#a855f7")
- svgVisual (clean self-contained <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">...</svg> diagram for that scene with dark transparent/navy vector shapes and glowing diagrams)
- durationSeconds (between 7 and 12)`,
      });

      const interaction = await getAi().interactions.create(
        {
          model: 'gemini-3.5-flash-lite',
          input: blocks.length === 1 ? blocks[0].text : blocks,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                subtitle: { type: 'string' },
                scenes: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      sceneNumber: { type: 'integer' },
                      title: { type: 'string' },
                      narration: { type: 'string' },
                      visualFormula: { type: 'string' },
                      bulletPoints: { type: 'array', items: { type: 'string' } },
                      accentColor: { type: 'string' },
                      svgVisual: { type: 'string' },
                      durationSeconds: { type: 'integer' },
                    },
                    required: [
                      'sceneNumber',
                      'title',
                      'narration',
                      'visualFormula',
                      'bulletPoints',
                      'accentColor',
                      'svgVisual',
                      'durationSeconds',
                    ],
                  },
                },
              },
              required: ['title', 'subtitle', 'scenes'],
            },
          },
        },
        { timeout: 30_000, maxRetries: 1 }
      );

      res.json(safeJsonParse(interaction.output_text, { title: 'AI Lesson', subtitle: '', scenes: [] }));
    } catch (err: any) {
      sendGeminiError(res, 'Video lecture', err, 'Failed to synthesize video lecture.');
    }
  });

  // 17. Audio TTS (gemini-3.8-flash-lite-tts on v1beta)
  app.post('/api/audio/tts', async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const {
        text,
        voice = 'Zephyr',
        style = 'Soft, gentle, warm, sweet young female voice speaking smoothly and clearly like a caring close tutor, calm natural pace with warmth and kindness',
      } = req.body || {};
      if (!text || typeof text !== 'string') {
        res.status(400).json({ error: 'Text is required for TTS.' });
        return;
      }

      const cleanText = text
        .replace(/```[\s\S]*?```/g, ' code snippet omitted. ')
        .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
        .replace(/[*_`#>~]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 1200);
      const interaction = await getAudioAi().interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [{ type: 'speech_metadata', style }],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: 'en-US', voice }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio returned by TTS model.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (err: any) {
      sendGeminiError(res, 'TTS', err, 'Speech synthesis failed.');
    }
  });

  // 18. Audio Transcription (gemini-3.5-transcribe on v1beta)
  app.post('/api/audio/transcribe', async (req, res) => {
    if (!requireApiKey(res)) return;
    try {
      const { data, mimeType = 'audio/webm' } = req.body || {};
      if (!data) {
        res.status(400).json({ error: 'Audio data is required.' });
        return;
      }

      const interaction = await getAudioAi().interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          { type: 'audio', data, mime_type: mimeType },
          { type: 'text', text: 'Transcribe this spoken academic query accurately.' },
        ],
        store: false,
      });

      res.json({ text: interaction.output_text?.trim() || '' });
    } catch (err: any) {
      sendGeminiError(res, 'Transcribe', err, 'Audio transcription failed.');
    }
  });

  // Keep unknown API requests from falling through to the SPA shell.
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'API route not found.' }); });

  // Vite Dev or Static Serve
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket Live Tutor Proxy (gemini-4-live on v1beta)
  const wss = new WebSocketServer({ server, path: '/ws/live' });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    if (!getApiKey()) {
      clientWs.send(JSON.stringify({ error: 'GEMINI_API_KEY is not configured on the server.' }));
      clientWs.close();
      return;
    }

    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const tutorId = url.searchParams.get('tutorId') || 'ko';
    const exam = url.searchParams.get('exam') || 'JEE Main';
    const personality = url.searchParams.get('personality') || 'Friendly';
    const customVoice = url.searchParams.get('voice') || '';
    const accentHint = url.searchParams.get('accent') || '';
    const customInstructions = url.searchParams.get('customInstructions') || '';

    const ALLOWED_VOICES = new Set(['Zephyr', 'Aoede', 'Kore', 'Charon', 'Puck', 'Fenrir', 'Orus', 'Leda']);
    const meta = TUTOR_META[tutorId] || TUTOR_META.ko;
    const voiceName = ALLOWED_VOICES.has(customVoice) ? customVoice : meta.voice;

    let session: any = null;
    let closed = false;
    try {
      session = await getLiveAi().live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName } },
          },
          realtimeInputConfig: {
            activityHandling: ActivityHandling.START_OF_ACTIVITY_INTERRUPTS,
            automaticActivityDetection: {
              disabled: false,
              startOfSpeechSensitivity: StartSensitivity.START_SENSITIVITY_UNSPECIFIED,
              endOfSpeechSensitivity: EndSensitivity.END_SENSITIVITY_LOW,
              prefixPaddingMs: 250,
              silenceDurationMs: 700,
            },
          },
          systemInstruction: `You are ${meta.name}, an expressive 3D AI mentor on Eduko AI specializing in ${meta.subject} for ${exam}.
Persona: ${meta.persona} Tone: ${personality}.
Speak softly, gently, naturally, and warmly like a caring one-on-one tutor with clear pacing and natural pauses. If the student interrupts, immediately stop your previous sentence and respond cleanly to their new thought. Never read stage directions or asterisks.
${accentHint ? `Subtle accent preference: ${accentHint}.` : ''}
${customInstructions ? `Additional student instructions: ${customInstructions}` : ''}`,
        },
        callbacks: {
          onopen: () => {
            if (!closed && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ ready: true, tutorName: meta.name }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (closed || clientWs.readyState !== WebSocket.OPEN) return;
            const content = message.serverContent;

            if (content?.inputTranscription?.text) {
              clientWs.send(JSON.stringify({ inputTranscript: content.inputTranscription.text }));
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(JSON.stringify({ outputTranscript: content.outputTranscription.text }));
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ turnComplete: true }));
            }
          },
          onerror: (err: any) => {
            const formatted = formatGeminiError(err, 'Live connection error.');
            if (formatted.status === 401 || formatted.status === 403 || formatted.status === 429) {
              console.warn(`[Live WS] (${formatted.status}): ${formatted.message}`);
            } else {
              console.error(`[Live WS] (${formatted.status}): ${formatted.message}`);
            }
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ error: formatted.message }));
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ closed: true }));
            }
          },
        },
      });
    } catch (err: any) {
      const formatted = formatGeminiError(err, 'Failed to establish live session.');
      if (formatted.status === 401 || formatted.status === 403 || formatted.status === 429) {
        console.warn(`[Live WS connect] (${formatted.status}): ${formatted.message}`);
      } else {
        console.error(`[Live WS connect] (${formatted.status}): ${formatted.message}`);
      }
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: formatted.message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.audio) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.video) {
          session.sendRealtimeInput({
            video: { data: msg.video, mimeType: 'image/jpeg' },
          });
        } else if (msg.text) {
          session.sendRealtimeInput({ text: msg.text });
        }
      } catch (err) {
        console.error('WS client message parse error:', err);
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        session?.close();
      } catch {}
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Eduko AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
