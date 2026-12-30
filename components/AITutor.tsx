import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Mic, MicOff, Radio, X, Loader2, FileUp, Plus,
  MessageSquare, Clock, ChevronRight, PanelRight, Volume2, VolumeX,
  Palette, Wand2, MessageCircle, CheckCircle2, UserCog, History as HistoryIcon,
  MoreVertical, ArrowLeft, Bookmark, BookmarkCheck, AlertCircle, Paperclip
} from 'lucide-react';
import {
  attachAudioElementLipSync,
  chatWithTutor,
  selectPreferredVoice,
  speakResponse,
  transcribeAudio,
  AttachmentPayload,
} from '../services/geminiService';
import { ChatMessage, ChatSession, AvatarConfig, AppView, TutorConfig, SavedMoment } from '../types';
import { triggerVibrate } from '../services/vibration';
import { THEME_GALLERY, getThemeMeta, stripForSpeech } from '../constants/themes';
import AmbientEffects from './AmbientEffects';
import MessageMarkdown from './MessageMarkdown';

interface AITutorProps {
  tutor: TutorConfig;
  exam: string;
  onBack: () => void;
  session?: ChatSession;
  allSessions: ChatSession[];
  onUpdateSession: (id: string, messages: ChatMessage[], title?: string) => void;
  onNavigateSession: (sessionId: string) => void;
  isMainSidebarOpen: boolean;
  onToggleMainSidebar: () => void;
  avatarConfig: AvatarConfig;
  onUpdateAvatarConfig: (config: AvatarConfig) => void;
  onNavigate: (view: AppView, params?: any) => void;
  onGoLive?: (tutorId: string) => void;
  onSaveMoment?: (title: string, content: string, tutorId?: string) => Promise<void> | void;
  savedMoments?: SavedMoment[];
}

const PERSONALITIES: Array<AvatarConfig['personality']> = ['Friendly', 'Strict', 'Wise', 'Energetic', 'Funny'];

const AITutor: React.FC<AITutorProps> = ({
  tutor,
  exam,
  onBack,
  session,
  allSessions,
  onUpdateSession,
  onNavigateSession,
  avatarConfig,
  onUpdateAvatarConfig,
  onNavigate,
  onGoLive,
  onSaveMoment,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(session?.messages || []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [isInternalSidebarOpen, setIsInternalSidebarOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'persona' | 'history'>('persona');
  const [attachment, setAttachment] = useState<AttachmentPayload | null>(null);
  const [bookmarkedIds, setBookmarkedIds] = useState<Record<string, boolean>>({});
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

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  useEffect(() => {
    if (session) {
      setMessages(session.messages);
    } else {
      setMessages([]);
    }
  }, [session, tutor.id]);

  const stopPlayback = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (detachLipSyncRef.current) {
      detachLipSyncRef.current();
      detachLipSyncRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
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
    utterance.rate = Math.min(1.1, Math.max(0.85, (avatarConfig.speed || 1.0) * 0.95));
    utterance.pitch = tutor.gender === 'female' ? 1.08 : 0.96;

    const matched = selectPreferredVoice('en', tutor.gender === 'female');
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

    const cleanText = stripForSpeech(text);
    if (!cleanText) return;
    setSpeakingMsgId(msgId);

    const voiceName = tutor.gender === 'female' ? 'Aoede' : 'Charon';
    try {
      const { audioBase64, mimeType } = await speakResponse(
        cleanText.slice(0, 800),
        voiceName,
        tutor.gender === 'female'
          ? `Soft, gentle, warm young female mentor ${tutor.name} teaching ${tutor.subject}`
          : `${tutor.name} teaching ${tutor.subject}`
      );
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.playbackRate = Math.max(0.75, Math.min(1.4, avatarConfig.speed || 0.98));
      audioPlayerRef.current = audio;
      detachLipSyncRef.current = attachAudioElementLipSync(audio, (lvl) => setAudioLevel(lvl));
      audio.onended = () => stopPlayback();
      audio.onerror = () => speakWithBrowserFallback(msgId, cleanText);
      await audio.play();
    } catch {
      speakWithBrowserFallback(msgId, cleanText);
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
        const base64 = String(reader.result || '').split(',')[1] || '';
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

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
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
        // Fallback to MediaRecorder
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
      const result = await chatWithTutor(
        tutor,
        exam,
        currentInput,
        messages.map((m) => ({ role: m.role as 'user' | 'model', text: m.text })),
        currentAttachment || undefined
      );
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: result,
        timestamp: Date.now(),
        sender: tutor.name,
      };
      const finalMessages = [...updatedMessages, botMsg];
      setMessages(finalMessages);
      const sessionId = session?.id || `tutor_${tutor.id}_${Date.now()}`;
      const title = session?.title || currentInput.slice(0, 40);
      onUpdateSession(sessionId, finalMessages, title);

      if (isAutoTalk) {
        speakMessage(botMsg.id, botMsg.text);
      }
    } catch (error: any) {
      setErrorBanner(error?.message || `Failed to reach ${tutor.name}. Please try again.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBookmark = async (msg: ChatMessage) => {
    if (!onSaveMoment) return;
    const title = `${tutor.name}: ${msg.text.split('\n')[0].slice(0, 95)}`;
    await onSaveMoment(title, msg.text.slice(0, 3900), tutor.id);
    setBookmarkedIds((prev) => ({ ...prev, [msg.id]: true }));
  };

  const startNewChat = () => {
    onNavigate(AppView.AI_TUTOR, { tutorId: tutor.id, sessionId: undefined });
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

  const triggerLive = () => {
    triggerVibrate(40);
    if (onGoLive) {
      onGoLive(tutor.id);
    } else {
      onNavigate(AppView.AI_TUTOR, { goLive: true, tutorId: tutor.id });
    }
  };

  const tutorSessions = allSessions.filter(
    (s) => s.tutorId === tutor.id || (s.id && s.id.startsWith(`tutor_${tutor.id}`))
  );

  return (
    <div
      className={`flex h-full w-full overflow-hidden relative transition-colors duration-500 ${
        avatarConfig.environment === 'plain-dark'
          ? 'chat-plain-dark bg-[#09090b]'
          : `bg-gradient-to-b ${activeThemeMeta.stageBg}`
      }`}
    >
      {avatarConfig.environment !== 'plain-dark' && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <AmbientEffects theme={avatarConfig.environment} intensity="normal" />
        </div>
      )}
      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col relative h-full w-full min-w-0 z-10">
        <header className="min-h-[64px] sm:h-[72px] flex items-center justify-between px-3 sm:px-6 lg:px-8 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:py-0 chat-glass-header z-40 shrink-0 gap-2">
          <div className="flex items-center gap-1.5 sm:gap-3 pl-12 lg:pl-0 min-w-0">
            <button
              onClick={() => {
                triggerVibrate(15);
                onBack();
              }}
              className="flex items-center gap-1.5 p-2 sm:px-3 sm:py-2 chat-glass-chip hover:bg-white/[0.14] rounded-xl text-zinc-200 hover:text-[#00d1ff] text-xs font-medium shrink-0 transition-all"
              aria-label="Go back"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Back</span>
            </button>
            <div className="px-2.5 sm:px-3 py-1.5 chat-glass-chip rounded-xl text-xs font-semibold text-[#00d1ff] truncate min-w-0">
              <span className="sm:hidden">{tutor.name}</span>
              <span className="hidden sm:inline">{tutor.name} · {tutor.subject}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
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

            <button
              onClick={triggerLive}
              className="px-3 sm:px-4 py-2 bg-[#00d1ff]/15 hover:bg-[#00d1ff] border border-[#00d1ff]/45 text-[#00d1ff] hover:text-black font-semibold rounded-xl text-xs flex items-center gap-1.5 shadow-lg transition-all"
              title="Open dedicated Live voice session"
            >
              <Radio size={14} />
              <span>Go Live</span>
            </button>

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
              title={isAutoTalk ? 'Mute Auto-Voice' : 'Auto-Read Tutor Answers'}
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
              aria-label="Open instructor settings"
            >
              <MoreVertical size={18} className="lg:hidden" />
              <PanelRight size={18} className="hidden lg:block" />
            </button>
          </div>
        </header>

        {/* CLEAN FULL-WIDTH CONVERSATION */}
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
            <div ref={scrollRef} className="flex-1 overflow-y-auto custom-scrollbar px-3 sm:px-6 lg:px-8 pt-5 pb-36 sm:pb-40">
              <div className="max-w-3xl mx-auto space-y-5 sm:space-y-6">
                {messages.length === 0 && (
                  <div className="py-6 sm:py-8 text-center space-y-5 sm:space-y-6 animate-in fade-in duration-500 px-1 sm:px-2">
                    <div className="space-y-2">
                      <h1 className="text-2xl lg:text-4xl font-black italic tracking-tighter uppercase text-white">
                        {tutor.name}
                      </h1>
                      <p className="text-zinc-300 font-medium text-xs sm:text-sm max-w-md mx-auto">
                        {tutor.personality}
                      </p>
                    </div>
                    <div className="grid grid-cols-1 gap-2.5 max-w-xl mx-auto pt-2">
                      {[
                        `Explain core ${tutor.subject} concepts for ${exam}`,
                        `Walk me through difficult ${tutor.subject} numericals step by step`,
                        `Give me a high-yield study strategy for ${exam} ${tutor.subject}`,
                      ].map((p) => (
                        <button
                          key={p}
                          onClick={() => {
                            triggerVibrate(15);
                            setInput(p);
                          }}
                          className="p-3.5 sm:p-4 chat-glass-card rounded-2xl text-xs sm:text-[13px] font-medium text-zinc-100 hover:text-white transition-all text-left flex items-center justify-between gap-3 group"
                        >
                          <span className="leading-snug">{p}</span>
                          <ChevronRight size={15} className="shrink-0 text-zinc-500" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {messages.map((msg) => (
                  <div key={msg.id} className={`flex gap-2.5 sm:gap-3 lg:gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div
                      className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl shrink-0 flex items-center justify-center border text-xs font-black ${
                        msg.role === 'user'
                          ? 'bg-white text-black border-white'
                          : 'bg-[#00d1ff] text-black border-[#00d1ff]'
                      }`}
                    >
                      {msg.role === 'user' ? 'S' : tutor.name[0]}
                    </div>
                    <div className={`flex-1 space-y-1.5 ${msg.role === 'user' ? 'text-right' : 'text-left'} max-w-[86%] sm:max-w-[85%] lg:max-w-none`}>
                      <div
                        className={`p-4 sm:p-5 rounded-2xl sm:rounded-3xl transition-colors ${
                          msg.role === 'user'
                            ? 'chat-glass-user text-white rounded-tr-sm'
                            : 'chat-glass-ai text-zinc-100 rounded-tl-sm w-full'
                        }`}
                      >
                        <MessageMarkdown content={msg.text} isUser={msg.role === 'user'} />

                        {msg.role !== 'user' && (
                          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                            <button
                              onClick={() => speakMessage(msg.id, msg.text)}
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold border transition-all backdrop-blur-md ${
                                speakingMsgId === msg.id
                                  ? 'bg-[#00d1ff] text-black border-[#00d1ff]'
                                  : 'bg-white/[0.08] hover:bg-white/[0.16] border-white/15 text-zinc-200 hover:border-[#00d1ff]/45 hover:text-white'
                              }`}
                            >
                              <Volume2 size={12} />
                              <span>{speakingMsgId === msg.id ? 'Stop' : 'Listen'}</span>
                            </button>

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
                      <div className="flex items-center gap-2 text-[9px] font-bold uppercase text-zinc-600 tracking-wider px-2">
                        <span>{msg.role === 'user' ? 'Scholar' : tutor.name}</span>
                        <span>•</span>
                        <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex gap-3 items-start">
                    <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#00d1ff] text-black flex items-center justify-center border border-[#00d1ff] text-xs font-black shrink-0 shadow-md">
                      {tutor.name[0]}
                    </div>
                    <div className="px-4 py-3.5 rounded-2xl rounded-tl-sm chat-glass-ai flex items-center gap-2.5">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:0ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:140ms]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#00d1ff] animate-bounce [animation-delay:280ms]" />
                      </span>
                      <span className="text-xs font-medium text-zinc-200">{tutor.name} is thinking...</span>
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
                      placeholder={isListening ? 'Listening...' : `Ask ${tutor.name} anything...`}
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
                        title="Attach Notes or Problem Image"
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
                        title={isListening ? 'Stop Voice Input' : 'Speak Question'}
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

      {/* MOBILE BACKDROP SCRIM FOR MENTOR HUB */}
      {isInternalSidebarOpen && (
        <div
          className="fixed inset-0 z-[95] bg-black/60 lg:hidden"
          onClick={() => setIsInternalSidebarOpen(false)}
        />
      )}

      {/* INSTRUCTOR HUB */}
      <aside
        className={`fixed lg:relative inset-x-0 bottom-0 lg:inset-y-0 z-[100] lg:z-30 h-[82dvh] lg:h-full pb-[env(safe-area-inset-bottom)] lg:pb-0 chat-glass-drawer border-t lg:border-t-0 lg:border-l border-white/15 rounded-t-3xl lg:rounded-none flex flex-col transition-all duration-300 overflow-hidden ${
          isInternalSidebarOpen ? 'translate-y-0 lg:translate-x-0 lg:w-80' : 'translate-y-full lg:translate-x-full lg:w-0'
        }`}
      >
        <header className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#00d1ff]">Mentor Hub</h3>
          <button onClick={() => setIsInternalSidebarOpen(false)} className="p-2 bg-white/[0.06] rounded-xl text-zinc-400 hover:text-white">
            <X size={18} />
          </button>
        </header>

        <div className="p-4 border-b border-white/10">
          <button
            onClick={() => {
              setIsInternalSidebarOpen(false);
              triggerLive();
            }}
            className="w-full py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-black font-semibold text-xs flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20"
          >
            <Radio size={15} /> Go Live with {tutor.name}
          </button>
        </div>

        <div className="flex p-3 gap-2 bg-black/25">
          <button
            onClick={() => setActiveTab('persona')}
            className={`flex-1 py-2.5 rounded-xl text-[10px] font-semibold uppercase tracking-wider flex items-center justify-center gap-1.5 ${
              activeTab === 'persona' ? 'bg-white/10 text-white border border-white/15' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <UserCog size={14} /> Persona
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-2.5 rounded-xl text-[9px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 ${
              activeTab === 'history' ? 'bg-zinc-800 text-white border border-zinc-700' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <HistoryIcon size={14} /> History
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 custom-scrollbar">
          {activeTab === 'persona' ? (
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
                      className={`px-3 py-2.5 rounded-xl border text-[9px] font-black uppercase ${
                        avatarConfig.personality === p
                          ? 'bg-cyan-500/15 border-cyan-500 text-cyan-300'
                          : 'bg-zinc-950 border-zinc-900 text-zinc-400'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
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

              <div className="space-y-2">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest flex items-center gap-2">
                  <MessageCircle size={12} className="text-[#00d1ff]" /> Pedagogical Directives
                </p>
                <textarea
                  value={avatarConfig.customInstructions || ''}
                  onChange={(e) => onUpdateAvatarConfig({ ...avatarConfig, customInstructions: e.target.value })}
                  placeholder={`Tell ${tutor.name} how to adapt explanations...`}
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
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-[9px] font-black uppercase text-zinc-500 tracking-widest">Expert Logs</p>
                <button
                  onClick={startNewChat}
                  className="p-2 bg-zinc-900 text-[#00d1ff] rounded-xl border border-zinc-800"
                >
                  <Plus size={15} />
                </button>
              </div>
              {tutorSessions.length === 0 ? (
                <div className="p-10 text-center text-zinc-600 space-y-2">
                  <Clock className="mx-auto" size={28} />
                  <p className="text-[10px] font-bold uppercase">No session history</p>
                </div>
              ) : (
                tutorSessions.map((s) => (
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
                      <p className="text-xs font-bold truncate">{s.title || 'Academic Interaction'}</p>
                      <p className="text-[9px] text-zinc-500">
                        {new Date(s.lastTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </button>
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
                <p className="text-xs text-zinc-400 mt-0.5">Choose Plain Dark for distraction-free matte focus, or live effects for {tutor.name}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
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
                <button onClick={() => setIsThemeModalOpen(false)} className="p-2.5 bg-white/[0.06] hover:bg-white/[0.12] rounded-xl text-zinc-300 hover:text-white cursor-pointer">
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

export default AITutor;