import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Mic, MicOff, Plus, Radio, X, Loader2, FileUp, Sparkles,
  MessageSquare, Clock, ChevronRight, PanelRight, Volume2, VolumeX,
  Palette, Wand2, MessageCircle, Image as ImageIcon, CheckCircle2, UserCog,
  History as HistoryIcon, MoreVertical, Globe, Bookmark, BookmarkCheck, AlertCircle, Paperclip,
  Copy, Check
} from 'lucide-react';
import {
  attachAudioElementLipSync,
  chatWithKo,
  selectPreferredVoice,
  speakResponse,
  transcribeAudio,
  AttachmentPayload,
} from '../services/geminiService';
import { ChatMessage, ChatSession, AvatarConfig, AppView, ChatMode, SavedMoment } from '../types';
import { triggerVibrate } from '../services/vibration';
import { KO_LOOKS, resolveKoLook } from '../constants/koLooks';
import { THEME_GALLERY, getThemeMeta, stripForSpeech } from '../constants/themes';
import KoAvatarImage from './KoAvatarImage';
import AmbientEffects from './AmbientEffects';
import MessageMarkdown from './MessageMarkdown';

interface KoAIProps {
  onGoLive: () => void;
  session?: ChatSession;
  allSessions: ChatSession[];
  onUpdateSession: (id: string, messages: ChatMessage[], title?: string) => void;
  onNavigateSession: (sessionId: string) => void;
  isMainSidebarOpen: boolean;
  onToggleMainSidebar: () => void;
  avatarConfig: AvatarConfig;
  onUpdateAvatarConfig: (config: AvatarConfig) => void;
  onNavigate: (view: AppView, params?: any) => void;
  userRole?: 'teacher' | 'student' | 'general';
  savedMoments?: SavedMoment[];
  onSaveMoment?: (title: string, content: string, tutorId?: string) => Promise<void> | void;
}

const PERSONALITIES: Array<AvatarConfig['personality']> = ['Friendly', 'Strict', 'Wise', 'Energetic', 'Funny'];

const KoAI: React.FC<KoAIProps> = ({
  onGoLive,
  session,
  allSessions,
  onUpdateSession,
  onNavigateSession,
  avatarConfig,
  onUpdateAvatarConfig,
  onNavigate,
  userRole = 'general',
  savedMoments = [],
  onSaveMoment,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(session?.messages || []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [activeMode, setActiveMode] = useState<ChatMode>(session?.mode || 'chat');
  const activeRole = userRole;
  const [isInternalSidebarOpen, setIsInternalSidebarOpen] = useState(false);
  const activeLook = resolveKoLook(avatarConfig.look);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'persona' | 'history' | 'saved'>('persona');

  const [attachment, setAttachment] = useState<AttachmentPayload | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const activeThemeMeta = getThemeMeta(avatarConfig.environment);

  // Voice & Speech synthesis state
  const [isAutoTalk, setIsAutoTalk] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [, setAudioLevel] = useState(0);
  const [isListening, setIsListening] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const detachLipSyncRef = useRef<(() => void) | null>(null);
  const audioLevelTimerRef = useRef<number | null>(null);
  const speakGenRef = useRef(0);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  useEffect(() => {
    if (session) {
      setMessages(session.messages);
      setActiveMode(session.mode || 'chat');
    } else {
      setMessages([]);
      setActiveMode('chat');
    }
  }, [session]);

  const stopPlayback = () => {
    speakGenRef.current += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
    if (detachLipSyncRef.current) {
      detachLipSyncRef.current();
      detachLipSyncRef.current = null;
    }
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.onended = null;
        audioPlayerRef.current.onerror = null;
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = '';
      } catch {}
      audioPlayerRef.current = null;
    }
    if (audioLevelTimerRef.current) {
      window.clearInterval(audioLevelTimerRef.current);
      audioLevelTimerRef.current = null;
    }
    setAudioLevel(0);
    setSpeakingMsgId(null);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const speakWithBrowserFallback = (msgId: string, cleanText: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeakingMsgId(null);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const selectedAccent = avatarConfig.accent || 'us-natural';
    const langMap: Record<string, string> = {
      'us-natural': 'en-US',
      'uk-crisp': 'en-GB',
      'in-direct': 'en-IN',
      'gu-gujarati': 'gu-IN',
      'hi-hindi': 'hi-IN',
      'mr-marathi': 'mr-IN',
      'au-friendly': 'en-AU',
    };
    utterance.lang = langMap[selectedAccent] || 'en-US';
    utterance.rate = Math.min(1.1, Math.max(0.85, (avatarConfig.speed || 1.0) * 0.95));
    utterance.pitch = avatarConfig.voiceTone || 1.08;

    const matched = selectPreferredVoice(utterance.lang, true);
    if (matched) utterance.voice = matched;

    let wordPulse = 0;
    utterance.onboundary = () => {
      wordPulse = 1;
    };
    utterance.onstart = () => {
      setSpeakingMsgId(msgId);
      let phase = 0;
      audioLevelTimerRef.current = window.setInterval(() => {
        if (wordPulse > 0.05) {
          phase += 0.85;
          setAudioLevel(Math.min(1, wordPulse * (0.45 + 0.55 * Math.abs(Math.sin(phase))) * 0.9));
          wordPulse *= 0.78;
        } else {
          setAudioLevel(0);
        }
      }, 50);
    };
    utterance.onend = () => stopPlayback();
    utterance.onerror = () => stopPlayback();
    window.speechSynthesis.speak(utterance);
  };

  const speakMessage = async (msgId: string, text: string) => {
    if (speakingMsgId === msgId) {
      stopPlayback();
      return;
    }
    stopPlayback();
    const myGen = speakGenRef.current;

    const cleanText = stripForSpeech(text);

    if (!cleanText) return;
    setSpeakingMsgId(msgId);

    try {
      const { audioBase64, mimeType } = await speakResponse(
        cleanText.slice(0, 800),
        'Zephyr',
        `Soft, gentle, warm, sweet young female voice speaking smoothly and clearly as a ${avatarConfig.personality} academic study mentor`
      );
      if (myGen !== speakGenRef.current) return;
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.playbackRate = Math.max(0.75, Math.min(1.4, avatarConfig.speed || 0.98));
      audioPlayerRef.current = audio;

      detachLipSyncRef.current = attachAudioElementLipSync(audio, (lvl) => {
        if (myGen === speakGenRef.current) setAudioLevel(lvl);
      });

      audio.onended = () => {
        if (myGen === speakGenRef.current) stopPlayback();
      };
      audio.onerror = () => {
        if (myGen === speakGenRef.current) speakWithBrowserFallback(msgId, cleanText);
      };
      await audio.play();
    } catch {
      if (myGen === speakGenRef.current) speakWithBrowserFallback(msgId, cleanText);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorBanner(null);

    if (file.size > 6 * 1024 * 1024) {
      setErrorBanner('Please attach a file smaller than 6 MB.');
      return;
    }

    if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.split(',')[1] || '';
        setAttachment({ name: file.name, mimeType: file.type, data: base64 });
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachment({
          name: file.name,
          mimeType: file.type || 'text/plain',
          textContent: String(reader.result || ''),
        });
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const toggleListening = async () => {
    triggerVibrate(20);
    setErrorBanner(null);

    if (isListening) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    // Interrupt Ko AI immediately when the student starts speaking
    stopPlayback();

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        const langMap: Record<string, string> = {
          'gu-gujarati': 'gu-IN',
          'hi-hindi': 'hi-IN',
          'mr-marathi': 'mr-IN',
          'uk-crisp': 'en-GB',
          'in-direct': 'en-IN',
          'au-friendly': 'en-AU',
          'us-natural': 'en-US',
        };
        recognition.lang = langMap[avatarConfig.accent || 'us-natural'] || 'en-US';
        recognition.onresult = (e: any) => {
          let transcript = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            transcript += e.results[i][0].transcript;
          }
          if (transcript) setInput(transcript);
        };
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);
        recognition.start();
        recognitionRef.current = recognition;
        setIsListening(true);
        return;
      } catch {
        // Fallback to MediaRecorder + Gemini Transcribe below
      }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (base64) {
            try {
              const text = await transcribeAudio(base64, blob.type || 'audio/webm');
              if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
            } catch (err: any) {
              setErrorBanner(err?.message || 'Voice transcription failed.');
            }
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsListening(true);
    } catch {
      setErrorBanner('Microphone access is unavailable. Check browser permissions or type your question.');
      setIsListening(false);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachment) || isLoading) return;
    triggerVibrate(30);
    setErrorBanner(null);

    const currentInput = input.trim() || `Analyze attached file: ${attachment?.name}`;
    const currentAttachment = attachment;
    setInput('');
    setAttachment(null);
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: currentAttachment ? `${currentInput}\n[Attached: ${currentAttachment.name}]` : currentInput,
      timestamp: Date.now(),
    };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const result = await chatWithKo(
        currentInput,
        messages.map((m) => ({ role: m.role as 'user' | 'model', text: m.text })),
        activeMode,
        avatarConfig,
        currentAttachment || undefined
      );
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: result.text,
        timestamp: Date.now(),
        sender: 'KO AI',
        sources: result.sources,
      };
      const finalMessages = [...updatedMessages, botMsg];
      setMessages(finalMessages);
      const sessionId = session?.id || `session_${Date.now()}`;
      const title = session?.title || currentInput.slice(0, 40);
      onUpdateSession(sessionId, finalMessages, title);

      if (isAutoTalk) {
        speakMessage(botMsg.id, botMsg.text);
      }
    } catch (error: any) {
      setErrorBanner(error?.message || 'Unable to reach Ko AI. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookmark = async (msg: ChatMessage) => {
    if (!onSaveMoment) return;
    const title = msg.text.split('\n')[0].slice(0, 120) || 'Ko AI Insight';
    await onSaveMoment(title, msg.text.slice(0, 3900), 'ko');
    setBookmarkedIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  const handleCopyMessage = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msgId);
      window.setTimeout(() => setCopiedId((prev) => (prev === msgId ? null : prev)), 1800);
    } catch {}
  };

  const startNewChat = () => {
    onNavigate(AppView.KO_AI, { sessionId: undefined });
    setIsInternalSidebarOpen(false);
  };

  const onInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={`flex h-full w-full overflow-hidden relative transition-colors duration-500 ${
        avatarConfig.environment === 'plain-dark'
          ? 'chat-plain-dark bg-[#09090b]'
          : `bg-gradient-to-b ${activeThemeMeta.stageBg}`
      }`}
    >
      {/* LIVE AMBIENT ATMOSPHERE LAYER (Hidden on Plain Dark) */}
      {avatarConfig.environment !== 'plain-dark' && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <AmbientEffects theme={avatarConfig.environment} intensity="normal" />
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col relative h-full w-full min-w-0 z-10">
        <header className="chat-glass-header z-40 shrink-0 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 pt-[max(0.625rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-2 min-h-[40px]">
            <div className="flex items-center gap-2 pl-12 lg:pl-0 min-w-0">
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl overflow-hidden border border-[#00d1ff]/45 shrink-0 block shadow-sm">
                <KoAvatarImage look={activeLook} variant="avatar" alt="Ko AI" />
              </span>
              <span className="sm:hidden text-sm font-black tracking-tight text-white truncate">
                Ko AI
              </span>
              <div className="hidden sm:flex chat-glass-chip rounded-xl p-1">
                {(['chat', 'analysis', 'writing', 'research'] as ChatMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      triggerVibrate(10);
                      setActiveMode(mode);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold capitalize tracking-wide transition-all shrink-0 ${
                      activeMode === mode ? 'bg-[#00d1ff] text-black shadow-sm' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              {/* ACCENT SELECTOR */}
              <div className="hidden xl:flex items-center gap-1.5 chat-glass-chip rounded-xl px-2.5 py-1.5">
                <Globe size={14} className="text-[#00d1ff]" />
                <select
                  value={avatarConfig.accent || 'us-natural'}
                  onChange={(e) => {
                    triggerVibrate(15);
                    onUpdateAvatarConfig({ ...avatarConfig, accent: e.target.value as any });
                  }}
                  className="bg-transparent border-none text-xs font-medium text-zinc-200 focus:outline-none cursor-pointer"
                >
                  <option value="us-natural" className="bg-zinc-900 text-white">US English</option>
                  <option value="uk-crisp" className="bg-zinc-900 text-white">British</option>
                  <option value="in-direct" className="bg-zinc-900 text-white">Indian English</option>
                  <option value="gu-gujarati" className="bg-zinc-900 text-white">Gujarati</option>
                  <option value="hi-hindi" className="bg-zinc-900 text-white">Hindi</option>
                  <option value="mr-marathi" className="bg-zinc-900 text-white">Marathi</option>
                </select>
              </div>

              {/* ATMOSPHERE PICKER (Snow, Space, Rain, etc.) */}
              <button
                onClick={() => {
                  triggerVibrate(15);
                  setIsThemeModalOpen(true);
                }}
                className="px-2.5 sm:px-3 py-2 chat-glass-chip hover:bg-white/[0.14] rounded-xl text-xs font-medium text-zinc-100 flex items-center gap-1.5 transition-all"
                title={`Atmosphere: ${activeThemeMeta.name} (${activeThemeMeta.effectLabel})`}
                aria-label="Choose chat atmosphere"
              >
                <Palette size={14} className="text-[#00d1ff]" />
                <span className="hidden lg:inline">{activeThemeMeta.name}</span>
              </button>

              {/* DEDICATED GO LIVE BUTTON */}
              <button
                onClick={() => {
                  triggerVibrate(30);
                  onGoLive();
                }}
                className="px-3 sm:px-4 py-2 bg-[#00d1ff]/15 hover:bg-[#00d1ff] border border-[#00d1ff]/45 text-[#00d1ff] hover:text-black font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-lg shadow-cyan-500/15 active:scale-95 transition-all"
                title="Open dedicated Live voice session"
              >
                <Radio size={14} />
                <span>Go Live</span>
              </button>

              {/* AUTO TALK */}
              <button
                onClick={() => {
                  triggerVibrate(15);
                  if (isAutoTalk) stopPlayback();
                  setIsAutoTalk(!isAutoTalk);
                }}
                className={`p-2 sm:p-2.5 rounded-xl border transition-all ${
                  isAutoTalk
                    ? 'bg-[#00d1ff]/20 border-[#00d1ff]/50 text-[#00d1ff]'
                    : 'chat-glass-chip text-zinc-300 hover:text-white'
                }`}
                title={isAutoTalk ? 'Auto-Talk Active' : 'Enable Auto-Talk'}
                aria-label={isAutoTalk ? 'Mute Auto-Talk' : 'Enable Auto-Talk'}
              >
                {isAutoTalk ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              <button
                onClick={() => {
                  triggerVibrate(15);
                  setIsInternalSidebarOpen(!isInternalSidebarOpen);
                }}
                className={`p-2 sm:p-2.5 rounded-xl border transition-all ${
                  isInternalSidebarOpen
                    ? 'bg-[#00d1ff] border-[#00d1ff] text-black'
                    : 'chat-glass-chip text-zinc-300 hover:text-white'
                }`}
                aria-label="Open tutor settings and history"
              >
                <MoreVertical size={17} className="lg:hidden" />
                <PanelRight size={18} className="hidden lg:block" />
              </button>
            </div>
          </div>

          {/* Mobile mode switcher row (clean full width, no clipping) */}
          <div className="sm:hidden grid grid-cols-4 gap-1 chat-glass-chip rounded-xl p-1 mt-2.5">
            {(['chat', 'analysis', 'writing', 'research'] as ChatMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  triggerVibrate(10);
                  setActiveMode(mode);
                }}
                className={`py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all ${
                  activeMode === mode ? 'bg-[#00d1ff] text-black shadow-sm' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </header>

        {/* CLEAN FULL-WIDTH CONVERSATION (Live mode launches separately via Go Live) */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar px-3 sm:px-6 lg:px-8 pt-6 pb-40 sm:pb-44">
              <div className="max-w-3xl mx-auto space-y-6">
                {messages.length === 0 && (
                  <div className="py-10 sm:py-16 text-center space-y-7 animate-in fade-in duration-500 px-1 sm:px-2">
                    <div className="flex flex-col items-center gap-4 max-w-xl mx-auto">
                      <div className="relative">
                        <div className="absolute -inset-2 rounded-3xl bg-[#00d1ff]/15 blur-xl pointer-events-none" />
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden border border-[#00d1ff]/45 shadow-2xl shadow-cyan-500/20 bg-white">
                          <KoAvatarImage look={activeLook} variant="avatar" alt="Ko AI" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white">
                          Ko AI
                        </h1>
                        <p className="text-xs sm:text-sm text-zinc-300/90 max-w-md leading-relaxed">
                          Smart, adaptive answers matched to how you ask — upload notes, ask anything, or tap Go Live for a 3D voice session.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-zinc-300">
                        <span className="px-3 py-1 rounded-full chat-glass-chip">
                          {activeThemeMeta.name} · {activeThemeMeta.effectLabel}
                        </span>
                        <span className="px-3 py-1 rounded-full chat-glass-chip">
                          {avatarConfig.personality} Tone
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
                      {(activeRole === 'teacher'
                        ? [
                            'Create a 45-minute lesson plan for Class 12 Physics on Thermodynamics',
                            'Generate 5 high-yield MCQs with explanations for Organic Chemistry',
                            'Give me 3 engaging classroom analogies for Newton’s Third Law',
                            'Design a quick 10-minute revision quiz for Calculus basics',
                          ]
                        : activeRole === 'student'
                        ? [
                            'Explain Thermodynamics laws with an intuitive real-world analogy',
                            'Design a daily revision strategy for JEE Main & NEET physics',
                            'Help me solve quadratic equations quickly with exam shortcuts',
                            'Quiz me on 3 high-yield NCERT Biology concepts right now',
                          ]
                        : [
                            'Walk me through Rotational Dynamics core equations step by step',
                            'Quiz me on 3 key high-yield NCERT Biology concepts',
                            'Explain how black holes bend time like I’m 15',
                            'Compare Python lists, tuples, and sets with quick examples',
                          ]
                      ).map((p) => (
                        <button
                          key={p}
                          onClick={() => {
                            triggerVibrate(15);
                            setInput(p);
                            textareaRef.current?.focus();
                          }}
                          className="p-4 chat-glass-card rounded-2xl text-xs sm:text-[13px] font-medium text-zinc-100 hover:text-white transition-all text-left flex items-start justify-between gap-3 group"
                        >
                          <span className="leading-relaxed">{p}</span>
                          <ChevronRight size={15} className="shrink-0 mt-0.5 text-zinc-500 group-hover:text-[#00d1ff] group-hover:translate-x-0.5 transition-all" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 sm:gap-3.5 ${msg.role === 'user' ? 'flex-row-reverse' : 'items-start'}`}
                  >
                    {msg.role === 'user' ? (
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shrink-0 flex items-center justify-center border text-xs font-black bg-[#00d1ff] text-black border-[#00d1ff]/60 shadow-md shadow-cyan-500/20">
                        S
                      </div>
                    ) : (
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-[#00d1ff]/45 shrink-0 bg-white shadow-md shadow-cyan-500/15 mt-0.5">
                        <KoAvatarImage look={activeLook} variant="avatar" alt="Ko AI" />
                      </div>
                    )}
                    <div className={`min-w-0 space-y-1.5 ${msg.role === 'user' ? 'max-w-[82%] sm:max-w-[74%] flex flex-col items-end' : 'flex-1 max-w-[90%] sm:max-w-[88%]'}`}>
                      <div
                        className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl transition-colors ${
                          msg.role === 'user'
                            ? 'chat-glass-user text-white rounded-tr-sm'
                            : 'chat-glass-ai text-zinc-100 rounded-tl-sm w-full'
                        }`}
                      >
                        <MessageMarkdown content={msg.text} isUser={msg.role === 'user'} />

                        {msg.sources && msg.sources.length > 0 && (
                          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
                            {msg.sources.map((src: any, idx: number) =>
                              src?.web?.uri ? (
                                <a
                                  key={idx}
                                  href={src.web.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[#7dd3fc] hover:border-[#00d1ff]/40 hover:text-white truncate max-w-[240px] transition-colors"
                                >
                                  {src.web.title || src.web.uri}
                                </a>
                              ) : null
                            )}
                          </div>
                        )}

                        {msg.role !== 'user' && (
                          <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => speakMessage(msg.id, msg.text)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all ${
                                  speakingMsgId === msg.id
                                    ? 'bg-[#00d1ff] text-black border-[#00d1ff]'
                                    : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/15 text-zinc-200 hover:border-[#00d1ff]/45 hover:text-white backdrop-blur-md'
                                }`}
                              >
                                <Volume2 size={12} />
                                <span>{speakingMsgId === msg.id ? 'Stop' : 'Listen'}</span>
                              </button>

                              <button
                                onClick={() => handleCopyMessage(msg.id, msg.text)}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border bg-white/[0.08] hover:bg-white/[0.16] border-white/15 text-zinc-200 hover:border-white/30 hover:text-white backdrop-blur-md transition-all"
                              >
                                {copiedId === msg.id ? (
                                  <Check size={12} className="text-emerald-400" />
                                ) : (
                                  <Copy size={12} />
                                )}
                                <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>

                            {onSaveMoment && (
                              <button
                                onClick={() => handleBookmark(msg)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all backdrop-blur-md ${
                                  bookmarkedIds[msg.id]
                                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                    : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/15 text-zinc-200 hover:border-white/30 hover:text-white'
                                }`}
                              >
                                {bookmarkedIds[msg.id] ? <BookmarkCheck size={12} /> : <Bookmark size={12} />}
                                <span>{bookmarkedIds[msg.id] ? 'Saved' : 'Save'}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <div className={`flex items-center gap-2 text-[10px] font-medium text-zinc-400/80 px-1.5 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                        <span>{msg.role === 'user' ? 'You' : 'Ko AI'}</span>
                        <span>•</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl overflow-hidden border border-[#00d1ff]/45 shrink-0 bg-white shadow-md">
                      <KoAvatarImage look={activeLook} variant="avatar" alt="Ko AI thinking" />
                    </div>
                    <div className="px-4 py-3.5 rounded-2xl rounded-tl-sm chat-glass-ai flex items-center gap-2.5">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:140ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:280ms]" />
                      </span>
                      <span className="text-xs font-medium text-zinc-300">Ko AI is thinking...</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* INPUT BAR */}
            <div className="absolute bottom-0 left-0 right-0 px-3 sm:px-4 lg:px-8 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-5 pt-4 z-30 chat-glass-composer-scrim">
              <div className="max-w-2xl mx-auto space-y-2">
                {errorBanner && (
                  <div className="p-3 sm:p-3.5 rounded-2xl bg-[#1c0c10] border border-red-500/50 text-red-200 text-xs font-semibold flex items-center justify-between gap-3 shadow-2xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertCircle size={16} className="text-red-400 shrink-0" />
                      <span className="break-words">{errorBanner}</span>
                    </div>
                    <button onClick={() => setErrorBanner(null)} className="text-red-300 hover:text-white shrink-0">
                      <X size={14} />
                    </button>
                  </div>
                )}

                {attachment && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-cyan-500/40 rounded-xl text-[11px] font-bold text-cyan-300">
                    <Paperclip size={12} />
                    <span className="max-w-[200px] truncate">{attachment.name}</span>
                    <button onClick={() => setAttachment(null)} className="text-zinc-400 hover:text-white">
                      <X size={12} />
                    </button>
                  </div>
                )}

                <div className="chat-glass-composer rounded-3xl p-1.5 flex items-center transition-all">
                  <div className="flex items-center gap-1 sm:gap-1.5 pl-2.5 pr-1 sm:px-3 flex-1 min-w-0">
                    <textarea
                      ref={textareaRef}
                      value={input}
                      onChange={onInputChange}
                      onKeyDown={handleKeyDown}
                      placeholder={isListening ? 'Listening to your voice...' : 'Ask KO anything...'}
                      className="flex-1 bg-transparent border-none outline-none text-white text-[16px] sm:text-sm py-2.5 placeholder-zinc-500 font-medium resize-none min-h-[44px] max-h-[120px] custom-scrollbar min-w-0"
                      rows={1}
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,.pdf,.txt,.md,.csv"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="p-2 sm:p-2.5 bg-white/5 hover:bg-white/10 rounded-full text-zinc-400 hover:text-[#00d1ff] transition-all border border-white/5"
                        title="Attach Notes or Image"
                        aria-label="Attach file"
                      >
                        <FileUp size={16} />
                      </button>
                      <button
                        onClick={toggleListening}
                        className={`p-2 sm:p-2.5 rounded-full transition-all border ${
                          isListening
                            ? 'bg-red-500 text-white border-red-400'
                            : 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-[#00d1ff] border-white/5'
                        }`}
                        title={isListening ? 'Stop Voice Input' : 'Speak Your Question'}
                        aria-label="Voice input"
                      >
                        {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                      </button>
                      <button
                        onClick={() => {
                          triggerVibrate(30);
                          handleSend();
                        }}
                        disabled={isLoading || (!input.trim() && !attachment)}
                        className={`p-2.5 sm:p-3 rounded-2xl transition-all ${
                          input.trim() || attachment ? 'bg-[#00d1ff] text-black' : 'bg-zinc-800 text-zinc-600'
                        }`}
                        aria-label="Send message"
                      >
                        <Send size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* MOBILE BACKDROP SCRIM FOR TUTOR HUB */}
      {isInternalSidebarOpen && (
        <div
          className="fixed inset-0 z-[95] bg-black/60 lg:hidden"
          onClick={() => setIsInternalSidebarOpen(false)}
        />
      )}

      {/* INTELLIGENCE HUB DRAWER */}
      <aside
        className={`fixed lg:relative inset-x-0 bottom-0 lg:inset-y-0 z-[100] lg:z-30 h-[82dvh] lg:h-full pb-[env(safe-area-inset-bottom)] lg:pb-0 chat-glass-drawer border-t lg:border-t-0 lg:border-l border-white/15 rounded-t-3xl lg:rounded-none flex flex-col transition-all duration-300 overflow-hidden ${
          isInternalSidebarOpen ? 'translate-y-0 lg:translate-x-0 lg:w-80' : 'translate-y-full lg:translate-x-full lg:w-0'
        }`}
      >
        <header className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between shrink-0">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00d1ff]">Tutor Hub</h3>
          <button onClick={() => setIsInternalSidebarOpen(false)} className="p-2 bg-white/[0.06] rounded-xl text-zinc-400 hover:text-white">
            <X size={18} />
          </button>
        </header>

        <div className="p-4 border-b border-white/10 shrink-0">
          <button
            onClick={() => {
              triggerVibrate(50);
              onGoLive();
              setIsInternalSidebarOpen(false);
            }}
            className="w-full py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-black font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
          >
            <Radio size={15} /> Go Live with Ko AI
          </button>
        </div>

        <div className="flex p-3 gap-1.5 bg-black/25 shrink-0">
          {([
            { id: 'persona', label: 'Tone', icon: <UserCog size={13} /> },
            { id: 'history', label: 'History', icon: <HistoryIcon size={13} /> },
            { id: 'saved', label: 'Saved', icon: <Bookmark size={13} /> },
          ] as const).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 ${
                activeTab === t.id ? 'bg-zinc-800 text-white border border-zinc-700' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 custom-scrollbar">
          {activeTab === 'persona' && (
            <div className="space-y-6">
              <div className="space-y-2.5">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest flex items-center gap-2">
                  <Wand2 size={12} className="text-[#00d1ff]" /> Personality Profile
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PERSONALITIES.map((p) => (
                    <button
                      key={p}
                      onClick={() => onUpdateAvatarConfig({ ...avatarConfig, personality: p })}
                      className={`px-3 py-2.5 rounded-xl border text-[9px] font-black uppercase tracking-wider transition-all ${
                        avatarConfig.personality === p
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">Ko AI Appearance</p>
                <div className="grid grid-cols-3 gap-2">
                  {KO_LOOKS.map((item) => {
                    const selected = activeLook.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          triggerVibrate(15);
                          onUpdateAvatarConfig({ ...avatarConfig, look: item.id });
                        }}
                        className={`p-1.5 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                          selected
                            ? `${item.badgeClass} shadow-sm`
                            : 'bg-zinc-950 border-zinc-900 text-zinc-400 hover:text-white hover:border-zinc-700'
                        }`}
                      >
                        <span className="w-full aspect-square rounded-lg overflow-hidden border border-white/10 block bg-white">
                          <KoAvatarImage look={item} variant="avatar" alt={item.label} />
                        </span>
                        <span className="text-[10px] font-bold leading-none">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[10px] font-semibold uppercase text-zinc-400 tracking-wider">Visual Style</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['anime', 'game', 'realistic'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => onUpdateAvatarConfig({ ...avatarConfig, style: st })}
                      className={`py-2 rounded-xl border text-[9px] font-black uppercase ${
                        avatarConfig.style === st
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-400'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Camera Framing</p>
                <div className="grid grid-cols-3 gap-2">
                  {(['close', 'mid', 'wide'] as const).map((cam) => (
                    <button
                      key={cam}
                      onClick={() => onUpdateAvatarConfig({ ...avatarConfig, cameraAngle: cam })}
                      className={`py-2 rounded-xl border text-[9px] font-black uppercase ${
                        avatarConfig.cameraAngle === cam
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-400'
                      }`}
                    >
                      {cam}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[9px] font-black uppercase text-zinc-500">
                  <span>Speech Speed</span>
                  <span className="text-cyan-400">{(avatarConfig.speed || 1).toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min="0.75"
                  max="1.4"
                  step="0.05"
                  value={avatarConfig.speed || 1}
                  onChange={(e) => onUpdateAvatarConfig({ ...avatarConfig, speed: Number(e.target.value) })}
                  className="w-full accent-[#00d1ff]"
                />
              </div>

              <div className="space-y-2">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest flex items-center gap-2">
                  <MessageCircle size={12} className="text-[#00d1ff]" /> Directives
                </p>
                <textarea
                  value={avatarConfig.customInstructions || ''}
                  onChange={(e) => onUpdateAvatarConfig({ ...avatarConfig, customInstructions: e.target.value })}
                  placeholder="Customize how Ko AI explains concepts..."
                  className="w-full bg-zinc-950 border border-zinc-900 rounded-xl p-3 text-xs text-zinc-300 placeholder-zinc-600 outline-none focus:border-cyan-500/40 min-h-[90px] resize-none"
                />
              </div>

              <button
                onClick={() => setIsThemeModalOpen(true)}
                className="w-full py-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-[10px] font-black uppercase text-zinc-300 hover:text-white flex items-center justify-center gap-2"
              >
                <Palette size={14} className="text-[#00d1ff]" /> Select Live Backdrop
              </button>
            </div>
          )}

          {activeTab === 'history' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Academic Logs</p>
                <button
                  onClick={startNewChat}
                  className="p-2 bg-zinc-900 text-[#00d1ff] rounded-xl border border-zinc-800"
                >
                  <Plus size={15} />
                </button>
              </div>
              {allSessions.length === 0 ? (
                <div className="p-10 text-center text-zinc-600 space-y-2">
                  <Clock className="mx-auto" size={28} />
                  <p className="text-[10px] font-bold uppercase">No chat logs yet</p>
                </div>
              ) : (
                allSessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      onNavigateSession(s.id);
                      setIsInternalSidebarOpen(false);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 ${
                      session?.id === s.id
                        ? 'bg-zinc-900 border-zinc-700 text-white'
                        : 'border-zinc-900 text-zinc-400 hover:bg-zinc-900/50'
                    }`}
                  >
                    <MessageSquare size={14} className="shrink-0 text-[#00d1ff]" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{s.title || 'Academic Log'}</p>
                      <p className="text-[9px] text-zinc-500">
                        {new Date(s.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="space-y-3">
              <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Saved Study Moments</p>
              {savedMoments.length === 0 ? (
                <div className="p-10 text-center text-zinc-600 space-y-2">
                  <Bookmark className="mx-auto" size={28} />
                  <p className="text-[10px] font-bold uppercase">Bookmark tutor answers to revise later</p>
                </div>
              ) : (
                savedMoments.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-1.5">
                    <p className="text-xs font-bold text-white line-clamp-1">{m.title}</p>
                    <p className="text-[11px] text-zinc-400 line-clamp-3">{m.content}</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </aside>

      {/* ENVIRONMENT MODAL */}
      {isThemeModalOpen && (
        <div
          className="fixed inset-0 z-[2000] bg-black/82 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setIsThemeModalOpen(false)}
        >
          <div
            className="max-w-4xl w-full max-h-[86vh] overflow-y-auto custom-scrollbar chat-glass-modal p-5 sm:p-8 rounded-3xl space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-white">Chat Theme & Atmosphere</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Choose Plain Dark for distraction-free matte focus, or pick a live glass theme
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    triggerVibrate(20);
                    onUpdateAvatarConfig({ ...avatarConfig, environment: 'plain-dark' });
                    setIsThemeModalOpen(false);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    avatarConfig.environment === 'plain-dark'
                      ? 'bg-white text-black border-white'
                      : 'bg-zinc-900 border-white/15 text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {avatarConfig.environment === 'plain-dark' ? 'Plain Dark Active' : 'Use Plain Dark'}
                </button>
                <button onClick={() => setIsThemeModalOpen(false)} className="p-2.5 bg-white/[0.06] hover:bg-white/[0.12] rounded-xl text-zinc-300 hover:text-white transition-colors cursor-pointer">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {THEME_GALLERY.map((theme) => {
                const selected = avatarConfig.environment === theme.id;
                return (
                  <button
                    key={theme.id}
                    onClick={() => {
                      triggerVibrate(30);
                      onUpdateAvatarConfig({ ...avatarConfig, environment: theme.id });
                      setIsThemeModalOpen(false);
                    }}
                    className={`relative h-28 rounded-2xl overflow-hidden border-2 p-4 flex flex-col justify-between text-left bg-gradient-to-br ${theme.preview} transition-all ${
                      selected
                        ? 'border-[#00d1ff] shadow-lg shadow-cyan-500/20'
                        : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="pointer-events-none absolute inset-0 opacity-80">
                      <AmbientEffects theme={theme.id} intensity="subtle" />
                    </div>
                    <div className="relative z-10 flex items-center justify-between w-full">
                      <span className="px-2 py-0.5 rounded-md bg-black/45 border border-white/10 text-[10px] font-semibold text-zinc-200">
                        {theme.effectLabel}
                      </span>
                      {selected && <CheckCircle2 size={17} className="text-[#00d1ff]" />}
                    </div>
                    <div className="relative z-10">
                      <p className="text-sm font-bold text-white leading-tight">{theme.name}</p>
                      <p className="text-[11px] text-zinc-300/90 mt-0.5 truncate">{theme.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KoAI;