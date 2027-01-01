import {
  AvatarConfig,
  MockQuestion,
  Flashcard,
  TimetableResponse,
  ProgramAnalysis,
  NoteContent,
  CareerAnalysis,
  PYQAnalysisData,
  ChatMode,
  SuggestedProject,
  ProjectBlueprint,
} from '../types';

import { auth } from '../firebase';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Guest fallback handled server-side under strict Access-tier allowance
  }
  return headers;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data as T;
}

export interface AttachmentPayload {
  name?: string;
  mimeType?: string;
  data?: string;
  textContent?: string;
}

export const chatWithKo = async (
  prompt: string,
  history: { role: 'user' | 'model'; text: string }[] = [],
  mode: ChatMode = 'chat',
  config?: AvatarConfig,
  attachment?: AttachmentPayload
) => {
  return postJson<{ text: string; sources: any[] }>('/api/ko/chat', {
    prompt,
    history,
    mode,
    config,
    attachment,
  });
};

export const chatWithTutor = async (
  tutor: any,
  exam: string,
  prompt: string,
  history: any[] = [],
  attachment?: AttachmentPayload
) => {
  const data = await postJson<{ text: string }>('/api/tutor/chat', {
    tutor,
    exam,
    prompt,
    history,
    attachment,
  });
  return data.text;
};

export const generateTimetable = async (params: any): Promise<TimetableResponse> => {
  return postJson<TimetableResponse>('/api/tools/timetable', params);
};

export const generateSmartNotes = async (
  topic: string,
  subject: string,
  selectedExam: string,
  context: string
): Promise<NoteContent> => {
  return postJson<NoteContent>('/api/tools/smart-notes', {
    topic,
    subject,
    selectedExam,
    context,
  });
};

export interface MockExamOptions {
  examName?: string;
  subjectName?: string;
  paperType?: 'subject' | 'combined';
  academy?: string;
  difficulty?: 'foundational' | 'standard' | 'challenging';
  questionCount?: number;
  sectionNames?: string[];
}

export const generateMockExam = async (
  examType: string,
  options?: MockExamOptions
): Promise<MockQuestion[]> => {
  return postJson<MockQuestion[]>('/api/tools/mock-exam', { examType, ...(options || {}) });
};

export const speakResponse = async (
  text: string,
  voice = 'Zephyr',
  style = 'Soft, gentle, warm, sweet young female voice speaking smoothly and clearly like a caring close tutor, calm natural pace'
): Promise<{ audioBase64: string; mimeType: string }> => {
  return postJson<{ audioBase64: string; mimeType: string }>('/api/audio/tts', {
    text,
    voice,
    style,
  });
};

const TUTOR_VOICE_MAP: Record<string, { voice: string; style: string; female: boolean }> = {
  ko: {
    voice: 'Zephyr',
    style:
      'Soft, gentle, warm, sweet young female voice speaking smoothly and clearly like a caring close tutor, calm natural pace with subtle smile in voice',
    female: true,
  },
  vasu: { voice: 'Puck', style: 'Crisp, analytical, warm mathematics professor', female: false },
  bondz: { voice: 'Charon', style: 'Calm, structured chemistry lecturer', female: false },
  ohm: { voice: 'Fenrir', style: 'Energetic, insightful physics professor', female: false },
  aryan: { voice: 'Puck', style: 'Modern, pragmatic computer science engineer', female: false },
  sanjivani: {
    voice: 'Aoede',
    style: 'Soft, empathetic, warm, clear young female biology mentor',
    female: true,
  },
  kiki: {
    voice: 'Zephyr',
    style: 'Gentle, articulate, expressive young female literature scholar',
    female: true,
  },
  beth: {
    voice: 'Aoede',
    style: 'Warm, soothing, storytelling female history mentor',
    female: true,
  },
  sarah: {
    voice: 'Aoede',
    style: 'Soft, empathetic, clear biology mentor',
    female: true,
  },
  elena: {
    voice: 'Zephyr',
    style: 'Gentle, articulate, expressive literature scholar',
    female: true,
  },
  marcus: { voice: 'Orus', style: 'Authoritative, storytelling history mentor', female: false },
};

const SOFT_FEMALE_VOICE_RE =
  /ava|aria|jenny|emma|samantha|allison|karen|moira|tessa|victoria|sonia|libby|serena|hazel|susan|zira|female|google uk english female|google us english/i;

export const selectPreferredVoice = (
  langPrefix = 'en',
  preferFemale = true
): SpeechSynthesisVoice | undefined => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices() || [];
  if (voices.length === 0) return undefined;
  const prefix = langPrefix.toLowerCase().split('-')[0];
  const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = langVoices.length > 0 ? langVoices : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const candidates = pool.length > 0 ? pool : voices;
  if (preferFemale) {
    const softNatural = candidates.find(
      (v) => SOFT_FEMALE_VOICE_RE.test(v.name) && /neural|natural|enhanced|premium|online/i.test(v.name)
    );
    if (softNatural) return softNatural;
    const namedFemale = candidates.find((v) => SOFT_FEMALE_VOICE_RE.test(v.name));
    if (namedFemale) return namedFemale;
  }
  return candidates[0];
};

/**
 * Computes crisp real-time RMS speech loudness (0..1) from an AnalyserNode
 * using time-domain samples so vowels open cleanly and consonants/pauses close sharply.
 */
export const readRmsSpeechLevel = (
  analyser: AnalyserNode,
  buf: Uint8Array<ArrayBufferLike>
): number => {
  analyser.getByteTimeDomainData(buf as Uint8Array<ArrayBuffer>);
  let sumSq = 0;
  for (let i = 0; i < buf.length; i++) {
    const centered = (buf[i] - 128) / 128;
    sumSq += centered * centered;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, buf.length));
  // Noise gate prevents jitter during pauses; boost soft speech into a clean expressive 0..1 curve
  const gated = Math.max(0, rms - 0.012);
  return Math.min(1, Math.pow(gated * 5.2, 0.85));
};

export const attachAudioElementLipSync = (
  audioEl: HTMLAudioElement,
  onLevel: (level: number) => void
): (() => void) => {
  let active = true;
  let rafId = 0;
  let audioCtx: AudioContext | null = null;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return () => {};
    audioCtx = new AudioCtx();
    const source = audioCtx.createMediaElementSource(audioEl);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.25;
    source.connect(analyser);
    analyser.connect(audioCtx.destination);
    const buf = new Uint8Array(analyser.fftSize);
    const tick = () => {
      if (!active || audioEl.paused || audioEl.ended) {
        onLevel(0);
        return;
      }
      onLevel(readRmsSpeechLevel(analyser, buf));
      rafId = requestAnimationFrame(tick);
    };
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    const onPlay = () => {
      if (audioCtx?.state === 'suspended') audioCtx.resume().catch(() => {});
      if (rafId) cancelAnimationFrame(rafId);
      tick();
    };
    audioEl.addEventListener('play', onPlay);
    if (!audioEl.paused) tick();
    return () => {
      active = false;
      audioEl.removeEventListener('play', onPlay);
      if (rafId) cancelAnimationFrame(rafId);
      onLevel(0);
      try {
        audioCtx?.close();
      } catch {}
      audioCtx = null;
    };
  } catch {
    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      onLevel(0);
    };
  }
};

export const playTutorSpeech = async (
  text: string,
  voiceOrTutorId = 'ko',
  onStart?: () => void,
  onEnd?: () => void,
  onLevel?: (level: number) => void
): Promise<() => void> => {
  const cleanText = text
    .replace(/```[\s\S]*?```/g, ' code snippet omitted. ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/###?\s*/g, '')
    .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) {
    onEnd?.();
    return () => {};
  }

  let stopped = false;
  let audioEl: HTMLAudioElement | null = null;
  let detachAnalyser: (() => void) | null = null;
  let syllableTimer: ReturnType<typeof setInterval> | null = null;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    if (syllableTimer) {
      clearInterval(syllableTimer);
      syllableTimer = null;
    }
    if (detachAnalyser) {
      detachAnalyser();
      detachAnalyser = null;
    }
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.src = '';
      } catch {}
      audioEl = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    onLevel?.(0);
    onEnd?.();
  };

  const mapping = TUTOR_VOICE_MAP[voiceOrTutorId.toLowerCase()];
  const voice = mapping ? mapping.voice : voiceOrTutorId;
  const style = mapping
    ? mapping.style
    : 'Soft, gentle, warm, sweet young female voice speaking smoothly and clearly';
  const preferFemale = mapping ? mapping.female : true;

  let audioStarted = false;
  try {
    const { audioBase64, mimeType } = await speakResponse(cleanText, voice, style);
    if (stopped) return stop;

    if (audioBase64) {
      const src = `data:${mimeType || 'audio/wav'};base64,${audioBase64}`;
      audioEl = new Audio(src);
      audioEl.preload = 'auto';

      if (onLevel) {
        detachAnalyser = attachAudioElementLipSync(audioEl, onLevel);
      }

      audioEl.onplay = () => {
        if (stopped) {
          try {
            audioEl?.pause();
          } catch {}
          return;
        }
        audioStarted = true;
        onStart?.();
      };
      audioEl.onended = () => stop();
      audioEl.onerror = () => stop();
      await audioEl.play();
      return stop;
    }
  } catch {
    if (stopped || audioStarted) {
      stop();
      return stop;
    }
    // Fallback gracefully to Web Speech Synthesis only if Gemini audio never started
  }

  if (!stopped && !audioStarted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(cleanText);
      const chosenVoice = selectPreferredVoice('en', preferFemale);
      if (chosenVoice) {
        utter.voice = chosenVoice;
        utter.lang = chosenVoice.lang || 'en-US';
      } else {
        utter.lang = 'en-US';
      }
      utter.rate = 0.95;
      utter.pitch = preferFemale ? 1.08 : 0.96;

      // Drive lip-sync from real Web Speech word boundaries so mouth opens/closes per spoken word!
      let wordPulse = 0;
      let wordSyllables = 0;
      utter.onboundary = (ev) => {
        if (stopped) return;
        const word = cleanText.slice(ev.charIndex, ev.charIndex + Math.max(1, ev.charLength || 4));
        const vowelCount = (word.match(/[aeiouy]+/gi) || []).length;
        wordSyllables = Math.max(1, Math.min(4, vowelCount));
        wordPulse = 1.0;
      };

      utter.onstart = () => {
        onStart?.();
        if (onLevel) {
          let phase = 0;
          syllableTimer = setInterval(() => {
            if (stopped) return;
            if (wordPulse > 0.05) {
              phase += 0.85;
              const syllableWave = 0.45 + 0.55 * Math.abs(Math.sin(phase));
              onLevel(Math.min(1, wordPulse * syllableWave * 0.92));
              wordPulse *= wordSyllables > 1 ? 0.84 : 0.72;
            } else {
              onLevel(0);
            }
          }, 50);
        }
      };
      utter.onend = () => stop();
      utter.onerror = () => stop();
      window.speechSynthesis.speak(utter);
      return stop;
    } catch {}
  }

  onEnd?.();
  return stop;
};

export const transcribeAudio = async (data: string, mimeType = 'audio/webm'): Promise<string> => {
  const res = await postJson<{ text: string }>('/api/audio/transcribe', { data, mimeType });
  return res.text;
};

export const analyzePYQPaper = async (
  exam: string,
  paperName: string,
  year: string
): Promise<PYQAnalysisData> => {
  return postJson<PYQAnalysisData>('/api/tools/pyq-analyze', { exam, paperName, year });
};

export const deepAnalyzeContent = async (prompt: string, context?: any) => {
  const res = await postJson<{ text: string }>('/api/tools/deep-analyze', { prompt, context });
  return res.text;
};

export const evaluateCareerPath = async (data: any): Promise<CareerAnalysis> => {
  return postJson<CareerAnalysis>('/api/tools/career', data);
};

export const evaluateProgram = async (data: any): Promise<ProgramAnalysis> => {
  return postJson<ProgramAnalysis>('/api/tools/program', data);
};

export const generateFlashcardsForTopic = async (
  exam: string,
  subject: string,
  topic: string,
  notes: string
): Promise<Flashcard[]> => {
  return postJson<Flashcard[]>('/api/tools/flashcards', { exam, subject, topic, notes });
};

export const generatePYQSimulation = async (
  exam: string,
  paperName: string,
  year: string,
  academy?: string
): Promise<MockQuestion[]> => {
  return postJson<MockQuestion[]>('/api/tools/pyq-simulate', { exam, paperName, year, academy });
};

export const suggestAcademicProjects = async (
  domain: string,
  skills: string,
  goal: string
): Promise<SuggestedProject[]> => {
  return postJson<SuggestedProject[]>('/api/tools/project-suggest', { domain, skills, goal });
};

export const generateProjectBlueprint = async (
  projectTitle: string,
  domain: string,
  skills: string
): Promise<ProjectBlueprint> => {
  return postJson<ProjectBlueprint>('/api/tools/project-blueprint', {
    projectTitle,
    domain,
    skills,
  });
};

export const chatWithCounsellor = async (
  message: string,
  history: Array<{ role: 'user' | 'model'; text: string }> = []
): Promise<string> => {
  const res = await postJson<{ text: string }>('/api/tools/counselling', { message, history });
  return res.text;
};

export const analyzeVideoLecture = async (
  videoUrl: string
): Promise<{ analysis: string; sources: any[] }> => {
  return postJson<{ analysis: string; sources: any[] }>('/api/tools/video-analysis', { videoUrl });
};

export const generateDiagramSvg = async (
  prompt: string,
  aspectRatio = '16:9'
): Promise<{ title: string; caption: string; svgCode: string; keyLabels: string[] }> => {
  return postJson('/api/tools/diagram-svg', { prompt, aspectRatio });
};

export interface VideoLectureScene {
  sceneNumber: number;
  title: string;
  narration: string;
  visualFormula: string;
  bulletPoints: string[];
  accentColor: string;
  svgVisual: string;
  durationSeconds: number;
}

export interface VideoLectureStoryboard {
  title: string;
  subtitle: string;
  scenes: VideoLectureScene[];
}

export const generateVideoLectureStoryboard = async (
  notes: string,
  aspectRatio: '16:9' | '9:16',
  imageData?: string
): Promise<VideoLectureStoryboard> => {
  return postJson<VideoLectureStoryboard>('/api/tools/video-lecture', {
    notes,
    aspectRatio,
    imageData,
  });
};
