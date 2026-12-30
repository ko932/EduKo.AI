import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  ChatMessage,
  ChatSession,
  DailyMission,
  FlashcardItem,
  LeaderboardEntry,
  MockAttempt,
  MockPaperType,
  StudyLog,
  StudyLogSource,
  StudyRating,
  SubjectScore,
} from '../types';
import { normalizeExamId, resolveCanonicalExamName } from '../constants/examRegistry';

const isVerifiedOwner = (uid: string): boolean => {
  return Boolean(
    uid &&
      uid !== 'guest' &&
      auth.currentUser &&
      auth.currentUser.uid === uid &&
      auth.currentUser.emailVerified
  );
};

const safeReadLocal = <T>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};

const safeWriteLocal = <T>(key: string, value: T) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};

const makeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '');

export const toDateKey = (date: Date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// ============================================================
// STUDY LOGS (Pomodoro / Focus / Mock / Flashcard / Manual)
// ============================================================
export const listStudyLogs = async (uid: string): Promise<StudyLog[]> => {
  const localKey = `eduko_study_logs_${uid}`;
  if (isVerifiedOwner(uid)) {
    try {
      const q = query(
        collection(db, 'users', uid, 'studyLogs'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(120)
      );
      const snap = await getDocs(q);
      const docs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StudyLog, 'id'>),
      }));
      safeWriteLocal(localKey, docs);
      return docs;
    } catch (err) {
      console.warn('Study logs read fallback to localStorage:', err);
    }
  }
  return safeReadLocal<StudyLog[]>(localKey, []);
};

export const addStudyLog = async (
  uid: string,
  minutes: number,
  subject: string,
  source: StudyLogSource
): Promise<StudyLog> => {
  const cleanMinutes = Math.min(600, Math.max(1, Math.round(minutes)));
  const cleanSubject = subject.trim().slice(0, 80) || 'General Study';
  const dateKey = toDateKey();
  const id = makeId('log');
  const localKey = `eduko_study_logs_${uid}`;

  const log: StudyLog = {
    id,
    ownerId: uid,
    minutes: cleanMinutes,
    subject: cleanSubject,
    source,
    dateKey,
    createdAt: Date.now(),
  };

  const existing = safeReadLocal<StudyLog[]>(localKey, []);
  safeWriteLocal(localKey, [log, ...existing].slice(0, 180));

  if (isVerifiedOwner(uid)) {
    try {
      await setDoc(doc(db, 'users', uid, 'studyLogs', id), {
        ownerId: uid,
        minutes: cleanMinutes,
        subject: cleanSubject,
        source,
        dateKey,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Study log Firestore write fallback:', err);
    }
  }
  return log;
};

// ============================================================
// MOCK EXAM ATTEMPTS (Weak Topics & Readiness Analytics)
// ============================================================
export const listMockAttempts = async (uid: string): Promise<MockAttempt[]> => {
  const localKey = `eduko_mock_attempts_${uid}`;
  if (isVerifiedOwner(uid)) {
    try {
      const q = query(
        collection(db, 'users', uid, 'mockAttempts'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const docs: MockAttempt[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        let subjectScores: Record<string, SubjectScore> = {};
        try {
          if (typeof data.subjectScoresJson === 'string') {
            subjectScores = JSON.parse(data.subjectScoresJson);
          }
        } catch {}
        return {
          id: d.id,
          ownerId: String(data.ownerId || uid),
          examType: String(data.examType || 'Mock Exam'),
          examId: typeof data.examId === 'string' ? data.examId : normalizeExamId(String(data.examType || '')),
          subjectId: typeof data.subjectId === 'string' ? data.subjectId : undefined,
          subjectLabel: typeof data.subjectLabel === 'string' ? data.subjectLabel : undefined,
          paperType: data.paperType === 'combined' || data.paperType === 'subject' ? data.paperType : undefined,
          academy: typeof data.academy === 'string' ? data.academy : undefined,
          marks: typeof data.marks === 'number' ? data.marks : undefined,
          maxMarks: typeof data.maxMarks === 'number' ? data.maxMarks : undefined,
          accuracy: typeof data.accuracy === 'number' ? data.accuracy : undefined,
          score: Number(data.score || 0),
          total: Number(data.total || 1),
          subjectScores,
          weakTopics: Array.isArray(data.weakTopics) ? (data.weakTopics as string[]) : [],
          createdAt: data.createdAt,
        };
      });
      safeWriteLocal(localKey, docs);
      return docs;
    } catch (err) {
      console.warn('Mock attempts read fallback to localStorage:', err);
    }
  }
  return safeReadLocal<MockAttempt[]>(localKey, []);
};

export interface MockAttemptMetadata {
  examId?: string;
  subjectId?: string;
  subjectLabel?: string;
  paperType?: MockPaperType;
  academy?: string;
  marks?: number;
  maxMarks?: number;
  accuracy?: number;
}

export const recordMockAttempt = async (
  uid: string,
  examType: string,
  score: number,
  total: number,
  subjectScores: Record<string, SubjectScore>,
  meta?: MockAttemptMetadata
): Promise<MockAttempt> => {
  const safeTotal = Math.max(1, Math.round(total));
  const safeScore = Math.min(safeTotal, Math.max(0, Math.round(score)));
  const cleanExam = examType.trim().slice(0, 100) || 'Mock Exam';
  const examId = (meta?.examId || normalizeExamId(cleanExam)).slice(0, 64);
  const paperType: MockPaperType = meta?.paperType === 'combined' ? 'combined' : 'subject';
  const accuracy =
    typeof meta?.accuracy === 'number'
      ? Math.min(100, Math.max(0, Math.round(meta.accuracy)))
      : Math.round((safeScore / safeTotal) * 100);
  const safeMaxMarks =
    typeof meta?.maxMarks === 'number' && meta.maxMarks > 0
      ? Math.round(meta.maxMarks * 100) / 100
      : safeTotal;
  const safeMarks =
    typeof meta?.marks === 'number'
      ? Math.max(-safeMaxMarks, Math.min(safeMaxMarks, Math.round(meta.marks * 100) / 100))
      : safeScore;

  const weakTopics = Object.entries(subjectScores)
    .filter(([, s]) => s.total > 0 && s.correct / s.total < 0.7)
    .map(([name]) => name)
    .slice(0, 20);
  const id = makeId('mock');
  const localKey = `eduko_mock_attempts_${uid}`;

  const attempt: MockAttempt = {
    id,
    ownerId: uid,
    examType: cleanExam,
    examId,
    subjectId: meta?.subjectId?.slice(0, 64),
    subjectLabel: meta?.subjectLabel?.slice(0, 80),
    paperType,
    academy: meta?.academy?.slice(0, 32),
    marks: safeMarks,
    maxMarks: safeMaxMarks,
    accuracy,
    score: safeScore,
    total: safeTotal,
    subjectScores,
    weakTopics,
    createdAt: Date.now(),
  };

  const existing = safeReadLocal<MockAttempt[]>(localKey, []);
  safeWriteLocal(localKey, [attempt, ...existing].slice(0, 80));

  if (isVerifiedOwner(uid)) {
    try {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        examType: cleanExam,
        examId,
        paperType,
        marks: safeMarks,
        maxMarks: safeMaxMarks,
        accuracy,
        score: safeScore,
        total: safeTotal,
        subjectScoresJson: JSON.stringify(subjectScores).slice(0, 4000),
        weakTopics,
        createdAt: serverTimestamp(),
      };
      if (meta?.subjectId) payload.subjectId = meta.subjectId.slice(0, 64);
      if (meta?.subjectLabel) payload.subjectLabel = meta.subjectLabel.slice(0, 80);
      if (meta?.academy) payload.academy = meta.academy.slice(0, 32);

      await setDoc(doc(db, 'users', uid, 'mockAttempts', id), payload);
    } catch (err) {
      console.warn('Mock attempt Firestore write fallback:', err);
    }
  }
  return attempt;
};

export function filterAttemptsByExam(attempts: MockAttempt[], examName?: string | null): MockAttempt[] {
  if (!examName || examName.toLowerCase() === 'all exams') return attempts;
  const targetId = normalizeExamId(examName);
  return attempts.filter((a) => {
    const attemptExamId = a.examId || normalizeExamId(a.examType);
    return attemptExamId === targetId;
  });
}

// ============================================================
// SM-2 SPACED REPETITION FLASHCARDS
// ============================================================
export function computeSm2Next(
  card: Pick<FlashcardItem, 'interval' | 'easeFactor' | 'repetitions'>,
  rating: StudyRating
): { interval: number; easeFactor: number; repetitions: number; dueAtMs: number } {
  const qMap: Record<StudyRating, number> = {
    again: 1,
    hard: 3,
    good: 4,
    easy: 5,
  };
  const q = qMap[rating];
  let ef = Math.max(1.3, Math.min(3.5, card.easeFactor || 2.5));
  let reps = card.repetitions || 0;
  let interval = card.interval || 0;

  if (q < 3) {
    reps = 0;
    interval = 1;
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = rating === 'easy' ? 7 : rating === 'hard' ? 3 : 6;
    else interval = Math.max(1, Math.round(interval * ef * (rating === 'hard' ? 0.85 : rating === 'easy' ? 1.25 : 1)));
    reps += 1;
  }

  ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  ef = Math.max(1.3, Math.min(3.5, Math.round(ef * 100) / 100));
  interval = Math.min(3650, interval);

  const dueAtMs =
    rating === 'again'
      ? Date.now() + 10 * 60 * 1000 // Re-queue in 10 minutes
      : Date.now() + interval * 24 * 60 * 60 * 1000;

  return { interval, easeFactor: ef, repetitions: reps, dueAtMs };
}

export const listFlashcards = async (uid: string): Promise<FlashcardItem[]> => {
  const localKey = `eduko_flashcards_${uid}`;
  if (isVerifiedOwner(uid)) {
    try {
      const q = query(
        collection(db, 'users', uid, 'flashcards'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(200)
      );
      const snap = await getDocs(q);
      const docs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FlashcardItem, 'id'>),
      }));
      safeWriteLocal(localKey, docs);
      return docs;
    } catch (err) {
      console.warn('Flashcards read fallback to localStorage:', err);
    }
  }
  return safeReadLocal<FlashcardItem[]>(localKey, []);
};

export const saveFlashcardsBatch = async (
  uid: string,
  cards: Array<{
    deck: string;
    subject: string;
    examId?: string;
    topic?: string;
    difficulty?: 'easy' | 'medium' | 'hard';
    front: string;
    back: string;
    examContext?: string;
  }>
): Promise<FlashcardItem[]> => {
  const localKey = `eduko_flashcards_${uid}`;
  const now = Date.now();
  const created: FlashcardItem[] = cards.map((c) => ({
    id: makeId('card'),
    ownerId: uid,
    deck: c.deck.trim().slice(0, 100) || 'General Deck',
    subject: c.subject.trim().slice(0, 80) || 'General',
    ...(c.examId ? { examId: c.examId.slice(0, 64) } : {}),
    ...(c.topic ? { topic: c.topic.trim().slice(0, 120) } : {}),
    ...(c.difficulty ? { difficulty: c.difficulty } : {}),
    bookmarked: false,
    front: c.front.trim().slice(0, 1000),
    back: c.back.trim().slice(0, 2000),
    examContext: (c.examContext || '').trim().slice(0, 1000),
    interval: 0,
    easeFactor: 2.5,
    repetitions: 0,
    dueAtMs: now,
    createdAt: now,
  }));

  const existing = safeReadLocal<FlashcardItem[]>(localKey, []);
  safeWriteLocal(localKey, [...created, ...existing].slice(0, 250));

  if (isVerifiedOwner(uid)) {
    for (const card of created) {
      try {
        const docPayload: Record<string, unknown> = {
          ownerId: uid,
          deck: card.deck,
          subject: card.subject,
          front: card.front,
          back: card.back,
          examContext: card.examContext || '',
          interval: card.interval,
          easeFactor: card.easeFactor,
          repetitions: card.repetitions,
          dueAtMs: card.dueAtMs,
          bookmarked: false,
          createdAt: serverTimestamp(),
        };
        if (card.examId) docPayload.examId = card.examId;
        if (card.topic) docPayload.topic = card.topic;
        if (card.difficulty) docPayload.difficulty = card.difficulty;
        await setDoc(doc(db, 'users', uid, 'flashcards', card.id), docPayload);
      } catch (err) {
        console.warn('Flashcard Firestore write fallback:', err);
      }
    }
  }
  return created;
};

export const toggleFlashcardBookmark = async (
  uid: string,
  card: FlashcardItem
): Promise<FlashcardItem> => {
  const updated: FlashcardItem = { ...card, bookmarked: !card.bookmarked };
  const localKey = `eduko_flashcards_${uid}`;
  const existing = safeReadLocal<FlashcardItem[]>(localKey, []);
  safeWriteLocal(
    localKey,
    existing.map((c) => (c.id === card.id ? updated : c))
  );
  if (isVerifiedOwner(uid)) {
    try {
      await updateDoc(doc(db, 'users', uid, 'flashcards', card.id), {
        bookmarked: Boolean(updated.bookmarked),
      });
    } catch (err) {
      console.warn('Flashcard bookmark update fallback:', err);
    }
  }
  return updated;
};

export const reviewFlashcard = async (
  uid: string,
  card: FlashcardItem,
  rating: StudyRating
): Promise<FlashcardItem> => {
  const next = computeSm2Next(card, rating);
  const now = Date.now();
  const updated: FlashcardItem = {
    ...card,
    ...next,
    lastReviewedAtMs: now,
  };

  const localKey = `eduko_flashcards_${uid}`;
  const existing = safeReadLocal<FlashcardItem[]>(localKey, []);
  safeWriteLocal(
    localKey,
    existing.map((c) => (c.id === card.id ? updated : c))
  );

  if (isVerifiedOwner(uid)) {
    try {
      await updateDoc(doc(db, 'users', uid, 'flashcards', card.id), {
        interval: updated.interval,
        easeFactor: updated.easeFactor,
        repetitions: updated.repetitions,
        dueAtMs: updated.dueAtMs,
        lastReviewedAtMs: now,
      });
    } catch (err) {
      console.warn('Flashcard SM-2 update fallback:', err);
    }
  }
  return updated;
};

export const deleteFlashcard = async (uid: string, cardId: string) => {
  const localKey = `eduko_flashcards_${uid}`;
  const existing = safeReadLocal<FlashcardItem[]>(localKey, []);
  safeWriteLocal(
    localKey,
    existing.filter((c) => c.id !== cardId)
  );
  if (isVerifiedOwner(uid)) {
    try {
      await deleteDoc(doc(db, 'users', uid, 'flashcards', cardId));
    } catch (err) {
      console.warn('Flashcard delete fallback:', err);
    }
  }
};

// ============================================================
// DAILY MISSIONS
// ============================================================
export const listMissions = async (uid: string): Promise<DailyMission[]> => {
  const localKey = `eduko_missions_v2_${uid}`;
  if (isVerifiedOwner(uid)) {
    try {
      const q = query(
        collection(db, 'users', uid, 'missions'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      const docs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DailyMission, 'id'>),
      }));
      safeWriteLocal(localKey, docs);
      return docs;
    } catch (err) {
      console.warn('Missions read fallback:', err);
    }
  }
  return safeReadLocal<DailyMission[]>(localKey, []);
};

export const addMission = async (
  uid: string,
  title: string,
  subject: string,
  minutes: number
): Promise<DailyMission> => {
  const id = makeId('msn');
  const cleanTitle = title.trim().slice(0, 160);
  const cleanSubject = subject.trim().slice(0, 80) || 'General';
  const cleanMinutes = Math.min(480, Math.max(1, Math.round(minutes || 30)));
  const mission: DailyMission = {
    id,
    ownerId: uid,
    title: cleanTitle,
    subject: cleanSubject,
    minutes: cleanMinutes,
    completed: false,
    createdAt: Date.now(),
  };

  const localKey = `eduko_missions_v2_${uid}`;
  const existing = safeReadLocal<DailyMission[]>(localKey, []);
  safeWriteLocal(localKey, [mission, ...existing].slice(0, 60));

  if (isVerifiedOwner(uid)) {
    try {
      await setDoc(doc(db, 'users', uid, 'missions', id), {
        ownerId: uid,
        title: cleanTitle,
        subject: cleanSubject,
        minutes: cleanMinutes,
        completed: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.warn('Mission write fallback:', err);
    }
  }
  return mission;
};

export const toggleMission = async (uid: string, mission: DailyMission): Promise<DailyMission> => {
  const updated: DailyMission = { ...mission, completed: !mission.completed };
  const localKey = `eduko_missions_v2_${uid}`;
  const existing = safeReadLocal<DailyMission[]>(localKey, []);
  safeWriteLocal(
    localKey,
    existing.map((m) => (m.id === mission.id ? updated : m))
  );
  if (isVerifiedOwner(uid)) {
    try {
      await updateDoc(doc(db, 'users', uid, 'missions', mission.id), {
        completed: updated.completed,
      });
    } catch (err) {
      console.warn('Mission toggle fallback:', err);
    }
  }
  return updated;
};

export const deleteMission = async (uid: string, missionId: string) => {
  const localKey = `eduko_missions_v2_${uid}`;
  const existing = safeReadLocal<DailyMission[]>(localKey, []);
  safeWriteLocal(
    localKey,
    existing.filter((m) => m.id !== missionId)
  );
  if (isVerifiedOwner(uid)) {
    try {
      await deleteDoc(doc(db, 'users', uid, 'missions', missionId));
    } catch (err) {
      console.warn('Mission delete fallback:', err);
    }
  }
};

// ============================================================
// CHAT SESSIONS (Synced to Firestore & localStorage)
// ============================================================
export const listChatSessions = async (uid: string): Promise<ChatSession[]> => {
  const localKey = `eduko_chats_${uid}`;
  if (isVerifiedOwner(uid)) {
    try {
      const q = query(
        collection(db, 'users', uid, 'chatSessions'),
        where('ownerId', '==', uid),
        orderBy('lastTimestamp', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      const sessions: ChatSession[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        let messages: ChatMessage[] = [];
        try {
          if (typeof data.messagesJson === 'string') {
            messages = JSON.parse(data.messagesJson);
          }
        } catch {}
        return {
          id: d.id,
          type: (data.type as ChatSession['type']) || 'ko',
          title: String(data.title || 'Chat'),
          tutorId: typeof data.tutorId === 'string' ? data.tutorId : undefined,
          messages,
          lastTimestamp: Number(data.lastTimestamp || Date.now()),
          mode: 'chat',
        };
      });
      safeWriteLocal(localKey, sessions);
      return sessions;
    } catch (err) {
      console.warn('Chat sessions read fallback:', err);
    }
  }
  return safeReadLocal<ChatSession[]>(localKey, []);
};

export const saveChatSession = async (uid: string, session: ChatSession) => {
  const safeId = session.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const localKey = `eduko_chats_${uid}`;
  const existing = safeReadLocal<ChatSession[]>(localKey, []);
  const nextList = [session, ...existing.filter((s) => s.id !== session.id)].slice(0, 30);
  safeWriteLocal(localKey, nextList);

  if (isVerifiedOwner(uid)) {
    const trimmedMsgs = session.messages.slice(-40).map((m) => ({
      id: m.id,
      role: m.role,
      text: (m.text || '').slice(0, 3500),
      timestamp: m.timestamp,
      ...(m.sender ? { sender: m.sender } : {}),
    }));
    const serialized = JSON.stringify(trimmedMsgs).slice(0, 195000);
    const ref = doc(db, 'users', uid, 'chatSessions', safeId);
    try {
      await updateDoc(ref, {
        title: session.title.slice(0, 160),
        messagesJson: serialized,
        lastTimestamp: session.lastTimestamp,
      });
    } catch {
      try {
        await setDoc(ref, {
          ownerId: uid,
          type: session.type,
          title: session.title.slice(0, 160),
          ...(session.tutorId ? { tutorId: session.tutorId.slice(0, 64) } : {}),
          messagesJson: serialized,
          lastTimestamp: session.lastTimestamp,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Chat session write fallback:', err);
      }
    }
  }
};

// ============================================================
// ANALYTICS HELPERS (Pure functions over real persisted logs)
// ============================================================
export interface WeeklyDayPoint {
  day: string;
  dateKey: string;
  hours: number;
  minutes: number;
  sessions: number;
}

export function buildWeeklyStudySeries(logs: StudyLog[], weeksAgo: 0 | 1 = 0): WeeklyDayPoint[] {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets: WeeklyDayPoint[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i - weeksAgo * 7);
    const key = toDateKey(d);
    const matching = logs.filter((l) => l.dateKey === key);
    const mins = matching.reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);
    buckets.push({
      day: days[d.getDay()],
      dateKey: key,
      minutes: mins,
      hours: Math.round((mins / 60) * 10) / 10,
      sessions: matching.length,
    });
  }
  return buckets;
}

export function computeStudyStreak(logs: StudyLog[]): number {
  const activeDates = new Set(logs.filter((l) => l.minutes > 0).map((l) => l.dateKey));
  if (activeDates.size === 0) return 0;

  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  if (!activeDates.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (activeDates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export interface SubjectAccuracyPoint {
  subject: string;
  score: number;
  correct: number;
  total: number;
}

export function buildSubjectPerformance(attempts: MockAttempt[]): SubjectAccuracyPoint[] {
  const agg: Record<string, SubjectScore> = {};
  for (const attempt of attempts) {
    for (const [subj, score] of Object.entries(attempt.subjectScores || {})) {
      if (!agg[subj]) agg[subj] = { correct: 0, total: 0 };
      agg[subj].correct += Number(score.correct || 0);
      agg[subj].total += Number(score.total || 0);
    }
  }
  return Object.entries(agg)
    .filter(([, s]) => s.total > 0)
    .map(([subject, s]) => ({
      subject,
      score: Math.round((s.correct / s.total) * 100),
      correct: s.correct,
      total: s.total,
    }))
    .sort((a, b) => a.score - b.score);
}

export function computeExamReadiness(
  attempts: MockAttempt[],
  logs: StudyLog[],
  cards: FlashcardItem[]
): number {
  if (attempts.length === 0 && logs.length === 0 && cards.length === 0) return 0;

  const avgMock =
    attempts.length > 0
      ? attempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
        attempts.length
      : 0;

  const weekMins = buildWeeklyStudySeries(logs, 0).reduce((s, d) => s + d.minutes, 0);
  const consistencyScore = Math.min(100, Math.round((weekMins / 600) * 100)); // 10h/week target

  const masteredCards = cards.filter((c) => c.repetitions >= 2).length;
  const recallScore = cards.length > 0 ? Math.round((masteredCards / cards.length) * 100) : 0;

  const weights =
    (attempts.length > 0 ? 0.55 : 0) +
    (logs.length > 0 ? 0.25 : 0) +
    (cards.length > 0 ? 0.2 : 0);

  if (weights === 0) return 0;
  return Math.round(
    ((attempts.length > 0 ? avgMock * 0.55 : 0) +
      (logs.length > 0 ? consistencyScore * 0.25 : 0) +
      (cards.length > 0 ? recallScore * 0.2 : 0)) /
      weights
  );
}

// ============================================================
// EXAM-ISOLATED LEADERBOARD (Real Mock Attempts Only, Zero PII)
// ============================================================
const toEpochMs = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (value && typeof (value as { toMillis?: () => number }).toMillis === 'function') {
    return (value as { toMillis: () => number }).toMillis();
  }
  return Date.now();
};

export const recordLeaderboardEntry = async (
  uid: string,
  displayName: string,
  avatar: string | undefined,
  attempt: MockAttempt
): Promise<LeaderboardEntry | null> => {
  if (!attempt || !attempt.id) return null;
  const examId = (attempt.examId || normalizeExamId(attempt.examType)).slice(0, 64);
  const examName = resolveCanonicalExamName(attempt.examType).slice(0, 100);
  const safeName = (displayName || 'Student').trim().slice(0, 60) || 'Student';
  const safeTotal = Math.max(1, Math.round(attempt.total || 1));
  const safeScore = Math.min(safeTotal, Math.max(0, Math.round(attempt.score || 0)));
  const maxMarks = Math.max(1, Math.round((attempt.maxMarks || safeTotal) * 100) / 100);
  const marks = Math.max(-maxMarks, Math.min(maxMarks, Math.round((attempt.marks ?? safeScore) * 100) / 100));
  const accuracy =
    typeof attempt.accuracy === 'number'
      ? Math.min(100, Math.max(0, Math.round(attempt.accuracy)))
      : Math.round((safeScore / safeTotal) * 100);

  const entry: LeaderboardEntry = {
    id: attempt.id,
    ownerId: uid,
    displayName: safeName,
    ...(avatar && avatar.startsWith('http') && avatar.length <= 500 ? { avatar } : {}),
    examId,
    examName,
    ...(attempt.subjectId ? { subjectId: attempt.subjectId.slice(0, 64) } : {}),
    ...(attempt.subjectLabel ? { subjectLabel: attempt.subjectLabel.slice(0, 80) } : {}),
    ...(attempt.academy ? { academy: attempt.academy.slice(0, 32) } : {}),
    paperType: attempt.paperType === 'combined' ? 'combined' : 'subject',
    attemptId: attempt.id,
    score: safeScore,
    total: safeTotal,
    marks,
    maxMarks,
    accuracy,
    isPublic: true,
    createdAt: Date.now(),
  };

  // Persist local cache so guests and offline users still see their real verified runs
  const localKey = `eduko_leaderboard_${examId}`;
  const existing = safeReadLocal<LeaderboardEntry[]>(localKey, []);
  const deduped = [entry, ...existing.filter((e) => e.attemptId !== entry.attemptId)].slice(0, 100);
  safeWriteLocal(localKey, deduped);

  if (isVerifiedOwner(uid)) {
    try {
      const payload: Record<string, unknown> = {
        ownerId: uid,
        displayName: safeName,
        examId,
        examName,
        paperType: entry.paperType,
        attemptId: entry.attemptId,
        score: entry.score,
        total: entry.total,
        marks: entry.marks,
        maxMarks: entry.maxMarks,
        accuracy: entry.accuracy,
        isPublic: true,
        createdAt: serverTimestamp(),
      };
      if (entry.avatar) payload.avatar = entry.avatar;
      if (entry.subjectId) payload.subjectId = entry.subjectId;
      if (entry.subjectLabel) payload.subjectLabel = entry.subjectLabel;
      if (entry.academy) payload.academy = entry.academy;

      await setDoc(doc(db, 'leaderboardEntries', attempt.id), payload);
    } catch (err) {
      console.warn('Leaderboard Firestore write fallback:', err);
    }
  }
  return entry;
};

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'overall';

export const listLeaderboardEntries = async (
  examName: string,
  period: LeaderboardPeriod = 'overall',
  subjectId?: string
): Promise<LeaderboardEntry[]> => {
  const examId = normalizeExamId(examName);
  const localKey = `eduko_leaderboard_${examId}`;
  const now = Date.now();
  const cutoff =
    period === 'weekly'
      ? now - 7 * 24 * 60 * 60 * 1000
      : period === 'monthly'
      ? now - 30 * 24 * 60 * 60 * 1000
      : 0;

  let entries: LeaderboardEntry[] = [];
  if (auth.currentUser) {
    try {
      const q = query(
        collection(db, 'leaderboardEntries'),
        where('examId', '==', examId),
        where('isPublic', '==', true),
        limit(120)
      );
      const snap = await getDocs(q);
      entries = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          ownerId: String(data.ownerId || ''),
          displayName: String(data.displayName || 'Student'),
          avatar: typeof data.avatar === 'string' ? data.avatar : undefined,
          examId: String(data.examId || examId),
          examName: String(data.examName || examName),
          subjectId: typeof data.subjectId === 'string' ? data.subjectId : undefined,
          subjectLabel: typeof data.subjectLabel === 'string' ? data.subjectLabel : undefined,
          academy: typeof data.academy === 'string' ? data.academy : undefined,
          paperType: data.paperType === 'combined' ? 'combined' : 'subject',
          attemptId: String(data.attemptId || d.id),
          score: Number(data.score || 0),
          total: Number(data.total || 1),
          marks: Number(data.marks ?? data.score ?? 0),
          maxMarks: Number(data.maxMarks ?? data.total ?? 1),
          accuracy: Number(data.accuracy || 0),
          isPublic: Boolean(data.isPublic),
          createdAt: toEpochMs(data.createdAt),
        };
      });
    } catch (err) {
      console.warn('Leaderboard Firestore read fallback to local cache:', err);
    }
  }

  // Merge local cached entries (deduped by attemptId) without introducing fake records
  const localEntries = safeReadLocal<LeaderboardEntry[]>(localKey, []);
  const byAttempt = new Map<string, LeaderboardEntry>();
  for (const e of [...entries, ...localEntries]) {
    if (e.examId !== examId) continue;
    if (!byAttempt.has(e.attemptId)) {
      byAttempt.set(e.attemptId, { ...e, createdAt: toEpochMs(e.createdAt) });
    }
  }

  return Array.from(byAttempt.values())
    .filter((e) => toEpochMs(e.createdAt) >= cutoff)
    .filter((e) => (!subjectId || subjectId === 'all' ? true : e.subjectId === subjectId))
    .sort((a, b) => {
      if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      if (b.marks !== a.marks) return b.marks - a.marks;
      return toEpochMs(a.createdAt) - toEpochMs(b.createdAt);
    });
};
