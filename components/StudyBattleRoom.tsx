import React, { useState, useRef, useEffect } from 'react';
import {
  Users,
  Globe,
  Plus,
  ArrowLeft,
  Bot,
  Monitor,
  Video,
  Mic,
  MicOff,
  VideoOff,
  MessageSquare,
  Send,
  X,
  Hand,
  Eraser,
  Paintbrush,
  PenTool,
  Eye,
  EyeOff,
  UserPlus,
  Trash2,
  Zap,
  Share2,
  Palette,
  Copy,
  CheckCircle2,
  ScreenShare,
  StopCircle,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { AppView, AvatarConfig, TutorConfig, User } from '../types';
import { TUTOR_CONFIGS } from '../constants';
import TutorAvatar3D from './three/TutorAvatar3D';
import { triggerVibrate } from '../services/vibration';
import { chatWithTutor, chatWithKo, playTutorSpeech } from '../services/geminiService';

interface StudyBattleRoomProps {
  avatarConfig: AvatarConfig;
  onNavigate: (view: AppView) => void;
  selectedExam: string;
}

const MOCK_TEAM: Partial<User>[] = [
  {
    id: '1',
    name: 'Aryan Solanki',
    points: 12500,
    targetExam: 'JEE Advanced',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Aryan',
    grade: 'Class 12',
  },
  {
    id: '2',
    name: 'Priya Mehta',
    points: 9800,
    targetExam: 'NEET UG',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Priya',
    grade: 'Class 11',
  },
  {
    id: '3',
    name: 'Zaid Khan',
    points: 4200,
    targetExam: 'NDA',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Zaid',
    grade: 'Class 12',
  },
];

const BOARD_THEMES = [
  { id: 'green', name: 'Classic Chalk', bg: '#1a2f23', stroke: '#ffffff' },
  { id: 'slate', name: 'Modern Slate', bg: '#1f2937', stroke: '#e2e8f0' },
  { id: 'black', name: 'Abyssal Pro', bg: '#050811', stroke: '#00d1ff' },
  { id: 'parchment', name: 'Scholar Paper', bg: '#f4efe1', stroke: '#4a3728' },
];

const PEN_COLORS = [
  '#ffffff',
  '#00d1ff',
  '#ff3b3b',
  '#ffea00',
  '#00ff41',
  '#a855f7',
  '#ec4899',
  '#f97316',
];

interface ChatMsg {
  id: string;
  sender: string;
  role: 'user' | 'model' | 'peer';
  text: string;
  timestamp: string;
}

const StudyBattleRoom: React.FC<StudyBattleRoomProps> = ({
  avatarConfig,
  onNavigate,
  selectedExam,
}) => {
  const [step, setStep] = useState<'entry' | 'teacher_select' | 'arena'>('entry');
  const [roomMode, setRoomMode] = useState<'global' | 'private'>('global');
  const [isUiVisible, setIsUiVisible] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'blackboard' | 'live'>('blackboard');
  const [learningMode, setLearningMode] = useState<'Learning' | 'Doubt' | 'Exam'>('Learning');
  const [selectedTutor, setSelectedTutor] = useState<TutorConfig | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bbTheme, setBbTheme] = useState<'green' | 'slate' | 'black' | 'parchment'>('green');
  const [brush, setBrush] = useState<'pen' | 'thick' | 'highlighter' | 'eraser'>('pen');
  const [brushColor, setBrushColor] = useState('#ffffff');
  const [isDrawing, setIsDrawing] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);

  const [handRaised, setHandRaised] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [selectedMember, setSelectedMember] = useState<Partial<User> | null>(null);

  // Live media states & 3D avatar lip-sync state
  const [isMicOn, setIsMicOn] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const stopVoiceRef = useRef<(() => void) | null>(null);

  // Live battle chat state
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([
    {
      id: '1',
      sender: 'Aryan Solanki',
      role: 'peer',
      text: 'Hey squad! Ready to break down today’s high-yield problems.',
      timestamp: '10:00 AM',
    },
    {
      id: '2',
      sender: 'Priya Mehta',
      role: 'peer',
      text: 'Sketch any diagram on the Board or switch to Live view with our mentor!',
      timestamp: '10:01 AM',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiSending, setIsAiSending] = useState(false);

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [hasCopiedCode, setHasCopiedCode] = useState(false);
  const [partnerRequestSent, setPartnerRequestSent] = useState(false);
  const [roomCode] = useState(() => `BATTLE-${Math.floor(1000 + Math.random() * 9000)}`);

  const isAllExams =
    selectedExam.toLowerCase() === 'all exams' || selectedExam.toLowerCase() === 'global hub';
  const hasSpecificTutors =
    !isAllExams &&
    Object.values(TUTOR_CONFIGS).some((t) =>
      t.specialty.some((s) => s.toLowerCase().includes(selectedExam.toLowerCase()))
    );

  const filteredTutors = hasSpecificTutors
    ? Object.values(TUTOR_CONFIGS).filter((t) =>
        t.specialty.some((s) => s.toLowerCase().includes(selectedExam.toLowerCase()))
      )
    : Object.values(TUTOR_CONFIGS);

  // Manage local webcam preview when camera is toggled on in live mode
  useEffect(() => {
    let active = true;
    const syncCam = async () => {
      if (step === 'arena' && viewMode === 'live' && isCameraOn) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: isMicOn });
          if (!active) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          localStreamRef.current = stream;
          if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        } catch {
          setIsCameraOn(false);
        }
      } else {
        if (localStreamRef.current) {
          localStreamRef.current.getTracks().forEach((t) => t.stop());
          localStreamRef.current = null;
        }
      }
    };
    syncCam();
    return () => {
      active = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
    };
  }, [step, viewMode, isCameraOn, isMicOn]);

  useEffect(() => {
    return () => {
      stopVoiceRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (step === 'arena' && viewMode === 'blackboard') {
      const resizeCanvas = () => {
        const canvas = canvasRef.current;
        const parent = canvas?.parentElement;
        if (canvas && parent) {
          const tempCanvas = document.createElement('canvas');
          const tempCtx = tempCanvas.getContext('2d');
          tempCanvas.width = canvas.width;
          tempCanvas.height = canvas.height;
          tempCtx?.drawImage(canvas, 0, 0);

          canvas.width = parent.clientWidth;
          canvas.height = parent.clientHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.drawImage(tempCanvas, 0, 0);
          }
        }
      };
      resizeCanvas();
      window.addEventListener('resize', resizeCanvas);
      return () => window.removeEventListener('resize', resizeCanvas);
    }
  }, [step, viewMode]);

  const getThemeBg = () => BOARD_THEMES.find((t) => t.id === bbTheme)?.bg || '#050811';

  const getPos = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    };
  };

  const startDrawing = (e: any) => {
    if (e.cancelable && e.type.startsWith('touch')) e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    setIsDrawing(true);
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.strokeStyle = brush === 'eraser' ? getThemeBg() : brushColor;
    ctx.lineWidth =
      brush === 'thick' ? 10 : brush === 'highlighter' ? 28 : brush === 'eraser' ? 54 : 3.5;
    ctx.globalAlpha = brush === 'highlighter' ? 0.35 : 1.0;
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    if (e.cancelable && e.type.startsWith('touch')) e.preventDefault();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pos = getPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const sendPromptToInstructor = async (textToSend: string, includeBoardImage = false) => {
    if (!textToSend.trim() || isAiSending) return;
    triggerVibrate(20);
    setChatInput('');
    setIsChatOpen(true);

    const userMsg: ChatMsg = {
      id: Date.now().toString(),
      sender: 'You',
      role: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsAiSending(true);

    try {
      let imageData: string | undefined;
      if (includeBoardImage && canvasRef.current) {
        const dataUrl = canvasRef.current.toDataURL('image/png');
        imageData = dataUrl.split(',')[1];
      }

      const historyPayload = chatMessages.map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

      const boardAttachment = imageData
        ? { data: imageData, mimeType: 'image/png', name: 'whiteboard.png' }
        : undefined;

      let aiText = '';
      if (selectedTutor) {
        aiText = await chatWithTutor(
          selectedTutor,
          selectedExam,
          `[Study Room Mode: ${learningMode}] ${textToSend}`,
          historyPayload,
          boardAttachment
        );
      } else {
        const koRes = await chatWithKo(
          `[Study Room Mode: ${learningMode}] ${textToSend}`,
          historyPayload,
          'chat',
          avatarConfig,
          boardAttachment
        );
        aiText = koRes.text;
      }

      const aiMsg: ChatMsg = {
        id: (Date.now() + 1).toString(),
        sender: selectedTutor ? selectedTutor.name : 'Ko AI (Instructor)',
        role: 'model',
        text: aiText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, aiMsg]);

      if (viewMode === 'live') {
        stopVoiceRef.current?.();
        setIsSpeaking(true);
        stopVoiceRef.current = await playTutorSpeech(
          aiText,
          selectedTutor?.id || 'ko',
          () => setIsSpeaking(true),
          () => {
            setIsSpeaking(false);
            setAudioLevel(0);
          },
          (lvl) => setAudioLevel(lvl)
        );
      }
    } catch {
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          sender: selectedTutor?.name || 'Ko AI',
          role: 'model',
          text: 'Connection interrupted. Please resend your question.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsAiSending(false);
    }
  };

  if (step === 'entry') {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center px-3 sm:px-6 py-8 space-y-8 animate-in fade-in duration-500">
        <div className="w-full max-w-4xl flex justify-start pl-12 lg:pl-0">
          <button
            onClick={() => onNavigate(AppView.HOME)}
            className="flex items-center gap-2 text-zinc-300 hover:text-[#00d1ff] transition-all text-xs font-semibold uppercase tracking-wider group bg-white/[0.05] backdrop-blur-xl px-4 py-2.5 rounded-xl border border-white/12 hover:border-[#00d1ff]/40 shadow-lg"
          >
            <ArrowLeft size={15} className="group-hover:-translate-x-1 transition-transform" />
            <span>Back to Dashboard</span>
          </button>
        </div>

        <div className="text-center space-y-2.5 px-2">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black italic tracking-tight text-[#00d1ff] uppercase drop-shadow-[0_0_25px_rgba(0,209,255,0.28)]">
            Interactive Study Room
          </h1>
          <p className="text-zinc-400 font-medium uppercase tracking-[0.28em] text-[10px] sm:text-xs">
            Collaborative AI Learning & Doubt Solving
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 w-full max-w-4xl">
          <button
            onClick={() => {
              triggerVibrate(25);
              setRoomMode('global');
              setStep('teacher_select');
            }}
            className="bg-white/[0.04] backdrop-blur-2xl p-8 sm:p-10 rounded-[2rem] border border-white/10 hover:border-[#00d1ff]/50 hover:bg-white/[0.07] transition-all group space-y-4 text-center shadow-[0_16px_50px_rgba(0,0,0,0.45)]"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#00d1ff]/12 border border-[#00d1ff]/25 text-[#00d1ff] rounded-2xl flex items-center justify-center mx-auto group-hover:scale-105 transition-transform shadow-xl">
              <Globe size={34} />
            </div>
            <h3 className="text-xl sm:text-2xl font-black uppercase italic text-white">Global Arena</h3>
            <p className="text-zinc-400 text-[11px] font-medium uppercase tracking-[0.16em]">
              Study with students nationwide
            </p>
          </button>

          <button
            onClick={() => {
              triggerVibrate(25);
              setRoomMode('private');
              setStep('teacher_select');
            }}
            className="bg-white/[0.04] backdrop-blur-2xl p-8 sm:p-10 rounded-[2rem] border border-white/10 hover:border-emerald-400/50 hover:bg-white/[0.07] transition-all group space-y-4 text-center shadow-[0_16px_50px_rgba(0,0,0,0.45)]"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-500/12 border border-emerald-400/25 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto group-hover:scale-105 transition-transform shadow-xl">
              <Plus size={34} />
            </div>
            <h3 className="text-xl sm:text-2xl font-black uppercase italic text-white">Private Squad</h3>
            <p className="text-zinc-400 text-[11px] font-medium uppercase tracking-[0.16em]">
              Invite your personal crew
            </p>
          </button>
        </div>
      </div>
    );
  }

  if (step === 'teacher_select') {
    return (
      <div className="min-h-[85vh] flex flex-col items-center justify-center px-3 sm:px-6 py-8 space-y-8 animate-in slide-in-from-right-5 duration-500">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase italic tracking-tight text-white">
            Choose Your Instructor
          </h2>
          <p className="text-zinc-400 font-medium uppercase tracking-[0.18em] text-[10px] sm:text-xs">
            {hasSpecificTutors
              ? `${selectedExam} Specialized Mentors`
              : `All Mentors for ${selectedExam}`}{' '}
            · {roomMode === 'private' ? `Room ${roomCode}` : 'Global Session'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 sm:gap-5 w-full max-w-5xl">
          <button
            onClick={() => {
              triggerVibrate(30);
              setSelectedTutor(null);
              setStep('arena');
            }}
            className="bg-white/[0.05] backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-[#00d1ff]/35 hover:border-[#00d1ff] hover:bg-[#00d1ff]/10 transition-all flex flex-col items-center text-center space-y-3 group shadow-xl"
          >
            <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#00d1ff]/15 rounded-2xl flex items-center justify-center text-[#00d1ff] border border-[#00d1ff]/30">
              <Sparkles size={24} />
            </div>
            <h4 className="font-bold text-sm text-white">Ko AI</h4>
            <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider">
              All-Subject Guide
            </p>
          </button>

          {filteredTutors.map((tutor) => (
            <button
              key={tutor.id}
              onClick={() => {
                triggerVibrate(30);
                setSelectedTutor(tutor);
                setStep('arena');
              }}
              className="bg-white/[0.04] backdrop-blur-xl p-5 sm:p-6 rounded-2xl border border-white/10 hover:border-[#00d1ff]/55 hover:bg-white/[0.08] transition-all flex flex-col items-center text-center space-y-3 group shadow-xl"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white/[0.06] rounded-2xl flex items-center justify-center text-zinc-300 group-hover:text-[#00d1ff] border border-white/10 transition-colors">
                <Bot size={24} />
              </div>
              <h4 className="font-bold text-sm text-white truncate max-w-full">{tutor.name}</h4>
              <p className="text-[10px] font-medium text-zinc-400 uppercase tracking-wider truncate max-w-full">
                {tutor.subject}
              </p>
            </button>
          ))}
        </div>

        <button
          onClick={() => {
            triggerVibrate(15);
            setStep('entry');
          }}
          className="flex items-center gap-2 text-zinc-300 hover:text-white transition-all text-xs font-semibold uppercase tracking-wider px-5 py-2.5 bg-white/[0.05] backdrop-blur-xl rounded-xl border border-white/12"
        >
          <ArrowLeft size={15} /> Back
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[120] bg-[#04070e] text-white flex flex-col overflow-hidden font-sans">
      {isSharing && isUiVisible && (
        <div className="h-9 bg-emerald-700 flex items-center justify-center gap-3 px-4 shrink-0">
          <ScreenShare size={15} />
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white">
            Sharing blackboard live with 3 squad scholars ({roomCode})
          </p>
          <button
            onClick={() => {
              triggerVibrate(15);
              setIsSharing(false);
            }}
            className="ml-3 px-3 py-0.5 bg-black/30 hover:bg-black/50 rounded-full text-[9px] font-black uppercase"
          >
            Stop Sharing
          </button>
        </div>
      )}

      <header
        className={`h-16 bg-[#070b14]/75 backdrop-blur-2xl border-b border-white/10 px-3 sm:px-5 flex items-center justify-between gap-2 shrink-0 z-50 transition-transform duration-300 ${
          !isUiVisible ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
          <button
            onClick={() => {
              triggerVibrate(15);
              onNavigate(AppView.HOME);
            }}
            className="p-2 rounded-xl bg-white/[0.05] border border-white/10 text-zinc-300 hover:text-white shrink-0"
            title="Exit Arena"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="hidden md:flex bg-black/45 p-1 rounded-full border border-white/12">
            {(['Learning', 'Doubt', 'Exam'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  triggerVibrate(15);
                  setLearningMode(mode);
                }}
                className={`px-3.5 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all ${
                  learningMode === mode ? 'bg-white text-black shadow' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <Bot className="text-[#00d1ff] shrink-0" size={17} />
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-zinc-100 truncate">
              {selectedTutor?.name || 'Ko AI'} Live
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="flex bg-black/45 p-1 rounded-full border border-white/12">
            <button
              onClick={() => {
                triggerVibrate(15);
                setViewMode('blackboard');
              }}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                viewMode === 'blackboard'
                  ? 'bg-[#00d1ff] text-black shadow-[0_0_14px_rgba(0,209,255,0.45)]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Monitor size={13} /> <span>Board</span>
            </button>
            <button
              onClick={() => {
                triggerVibrate(15);
                setViewMode('live');
              }}
              className={`px-3 sm:px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                viewMode === 'live' ? 'bg-red-500 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Video size={13} /> <span>Live</span>
            </button>
          </div>

          {viewMode === 'blackboard' && (
            <button
              onClick={() =>
                sendPromptToInstructor(
                  'Please review the problem or diagram sketched on our blackboard and explain the key solution steps.',
                  true
                )
              }
              disabled={isAiSending}
              className="hidden lg:flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#00d1ff]/12 border border-[#00d1ff]/35 text-[#00d1ff] hover:bg-[#00d1ff]/22 text-[10px] font-bold uppercase tracking-wider"
            >
              <Sparkles size={13} /> Solve Board
            </button>
          )}

          <button
            onClick={() => {
              triggerVibrate(20);
              setIsSharing(!isSharing);
            }}
            className={`hidden sm:flex items-center gap-1.5 px-3.5 py-2 rounded-full border transition-all font-bold uppercase tracking-wider text-[10px] ${
              isSharing
                ? 'bg-emerald-600 border-emerald-500 text-white'
                : 'bg-white/[0.05] border-white/12 text-zinc-200 hover:text-white'
            }`}
          >
            {isSharing ? <StopCircle size={14} /> : <ScreenShare size={14} />}
            <span className="hidden md:inline">{isSharing ? 'Stop' : 'Share Board'}</span>
          </button>

          <button
            onClick={() => {
              triggerVibrate(15);
              setIsUiVisible(false);
            }}
            className="p-2 bg-white/[0.05] border border-white/12 rounded-full text-zinc-300 hover:text-white"
            title="Hide Toolbar"
          >
            <EyeOff size={16} />
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        <main
          className="flex-1 relative overflow-hidden"
          style={{ background: viewMode === 'blackboard' ? getThemeBg() : '#04070e' }}
        >
          {/* BLACKBOARD MODE */}
          {viewMode === 'blackboard' && (
            <div className="absolute inset-0 flex flex-col">
              {/* Floating dark glassmorphic pill toolbar matching reference screenshot */}
              <div
                className={`absolute top-4 sm:top-5 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2.5 sm:gap-3.5 bg-black/65 backdrop-blur-2xl py-2 px-3 sm:px-5 rounded-full border border-white/15 shadow-[0_14px_45px_rgba(0,0,0,0.65)] transition-all duration-300 max-w-[95vw] overflow-x-auto custom-scrollbar ${
                  !isUiVisible ? 'opacity-0 -translate-y-20 pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="relative shrink-0">
                  <button
                    onClick={() => {
                      triggerVibrate(15);
                      setShowThemePicker(!showThemePicker);
                    }}
                    className={`px-3 py-2 rounded-full border transition-all flex items-center gap-2 ${
                      showThemePicker
                        ? 'bg-[#00d1ff] border-[#00d1ff] text-black'
                        : 'bg-white/[0.06] border-white/12 text-zinc-200 hover:text-white'
                    }`}
                    title="Board Appearance"
                  >
                    <Palette size={15} />
                    <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wider leading-none">
                      Board
                    </span>
                  </button>
                  {showThemePicker && (
                    <div className="fixed sm:absolute top-20 sm:top-full left-1/2 sm:left-0 -translate-x-1/2 sm:translate-x-0 mt-3 bg-[#090e1a]/95 backdrop-blur-2xl border border-white/15 rounded-2xl p-3 flex flex-col gap-2 shadow-2xl min-w-[190px] z-[80]">
                      {BOARD_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          onClick={() => {
                            setBbTheme(theme.id as any);
                            setShowThemePicker(false);
                          }}
                          className={`flex items-center gap-3 p-2.5 rounded-xl border text-left ${
                            bbTheme === theme.id
                              ? 'bg-[#00d1ff]/15 border-[#00d1ff]/50 text-white'
                              : 'bg-white/[0.03] border-transparent text-zinc-300 hover:bg-white/[0.08]'
                          }`}
                        >
                          <div
                            className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                            style={{ backgroundColor: theme.bg }}
                          />
                          <span className="text-[11px] font-semibold uppercase tracking-wide">{theme.name}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="w-px h-6 bg-white/15 shrink-0" />

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  {PEN_COLORS.map((c) => {
                    const isSelected = brushColor === c && brush !== 'eraser';
                    return (
                      <button
                        key={c}
                        onClick={() => {
                          setBrushColor(c);
                          setBrush('pen');
                        }}
                        className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full transition-all hover:scale-110 ${
                          isSelected ? 'scale-110 ring-2 ring-white/80' : ''
                        }`}
                        style={{
                          backgroundColor: c,
                          boxShadow: isSelected ? `0 0 14px ${c}` : undefined,
                        }}
                        aria-label={`Color ${c}`}
                      />
                    );
                  })}
                </div>

                <div className="w-px h-6 bg-white/15 shrink-0" />

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => setBrush('pen')}
                    className={`p-2 sm:p-2.5 rounded-xl transition-all ${
                      brush === 'pen'
                        ? 'bg-[#00d1ff] text-black shadow-[0_0_12px_rgba(0,209,255,0.45)]'
                        : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                    }`}
                    title="Pen"
                  >
                    <PenTool size={15} />
                  </button>
                  <button
                    onClick={() => setBrush('thick')}
                    className={`p-2 sm:p-2.5 rounded-xl transition-all ${
                      brush === 'thick'
                        ? 'bg-[#00d1ff] text-black shadow-[0_0_12px_rgba(0,209,255,0.45)]'
                        : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                    }`}
                    title="Marker"
                  >
                    <Paintbrush size={15} />
                  </button>
                  <button
                    onClick={() => setBrush('highlighter')}
                    className={`p-2 sm:p-2.5 rounded-xl transition-all ${
                      brush === 'highlighter'
                        ? 'bg-[#00d1ff] text-black shadow-[0_0_12px_rgba(0,209,255,0.45)]'
                        : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                    }`}
                    title="Highlighter"
                  >
                    <Zap size={15} />
                  </button>
                  <button
                    onClick={() => setBrush('eraser')}
                    className={`p-2 sm:p-2.5 rounded-xl transition-all ${
                      brush === 'eraser' ? 'bg-red-500 text-white' : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                    }`}
                    title="Eraser"
                  >
                    <Eraser size={15} />
                  </button>
                </div>

                <div className="w-px h-6 bg-white/15 shrink-0" />

                <button
                  onClick={() => {
                    const c = canvasRef.current;
                    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
                  }}
                  className="p-2 sm:p-2.5 bg-white/[0.06] border border-white/10 rounded-xl text-red-400 hover:bg-red-500 hover:text-white transition-all shrink-0"
                  title="Clear Board"
                >
                  <Trash2 size={15} />
                </button>
              </div>

              <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={() => setIsDrawing(false)}
                onMouseLeave={() => setIsDrawing(false)}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={() => setIsDrawing(false)}
                style={{ touchAction: 'none' }}
                className="w-full h-full touch-none select-none cursor-crosshair"
              />
            </div>
          )}

          {/* LIVE 3D AVATAR MODE (NO backdrop-blur over WebGL) */}
          {viewMode === 'live' && (
            <div className="absolute inset-0">
              <TutorAvatar3D
                tutorId={selectedTutor?.id || 'ko'}
                tutorName={selectedTutor?.name || 'Ko AI'}
                subject={selectedTutor?.subject || selectedExam}
                isSpeaking={isSpeaking}
                isThinking={isAiSending}
                audioLevel={audioLevel}
                avatarConfig={avatarConfig}
                className="w-full h-full"
              />

              {isCameraOn && (
                <div className="absolute top-6 right-6 w-32 aspect-[3/4] rounded-2xl overflow-hidden border border-white/20 bg-black shadow-2xl z-30">
                  <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                </div>
              )}

              <div
                className={`absolute bottom-6 sm:bottom-10 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 bg-[#070c16]/75 backdrop-blur-2xl p-2.5 px-5 rounded-full border border-white/15 shadow-2xl transition-all duration-300 ${
                  !isUiVisible ? 'opacity-0 translate-y-20 pointer-events-none' : 'opacity-100'
                }`}
              >
                <button
                  onClick={() => {
                    triggerVibrate(15);
                    setIsMicOn(!isMicOn);
                  }}
                  className={`p-3.5 rounded-full transition-all ${
                    isMicOn ? 'bg-[#00d1ff]/20 text-[#00d1ff] border border-[#00d1ff]/40' : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                  }`}
                  title={isMicOn ? 'Mute Mic' : 'Enable Mic'}
                >
                  {isMicOn ? <Mic size={18} /> : <MicOff size={18} />}
                </button>

                <button
                  onClick={() => {
                    triggerVibrate(15);
                    setIsCameraOn(!isCameraOn);
                  }}
                  className={`p-3.5 rounded-full transition-all ${
                    isCameraOn ? 'bg-[#00d1ff]/20 text-[#00d1ff] border border-[#00d1ff]/40' : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                  }`}
                  title={isCameraOn ? 'Turn Camera Off' : 'Turn Camera On'}
                >
                  {isCameraOn ? <Video size={18} /> : <VideoOff size={18} />}
                </button>

                <button
                  onClick={() => {
                    triggerVibrate(25);
                    const next = !handRaised;
                    setHandRaised(next);
                    if (next) {
                      setIsChatOpen(true);
                    }
                  }}
                  className={`p-3.5 rounded-full transition-all ${
                    handRaised ? 'bg-amber-400 text-black' : 'bg-white/[0.06] text-zinc-300 hover:text-white'
                  }`}
                  title={handRaised ? 'Lower Hand' : 'Raise Hand & Open Chat'}
                >
                  <Hand size={18} fill={handRaised ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
          )}
        </main>

        {/* FLOATING GLASS ACTION STRIP */}
        <div
          className={`fixed bottom-6 right-4 sm:right-6 z-[100] flex flex-col gap-3 transition-all duration-300 ${
            !isUiVisible ? 'translate-x-24 opacity-0 pointer-events-none' : ''
          }`}
        >
          <button
            onClick={() => {
              triggerVibrate(15);
              setIsSidebarOpen(!isSidebarOpen);
              if (isChatOpen) setIsChatOpen(false);
            }}
            className={`w-12 h-12 rounded-full flex items-center justify-center shadow-2xl transition-all relative border backdrop-blur-xl ${
              isSidebarOpen
                ? 'bg-[#00d1ff] text-black border-[#00d1ff]'
                : 'bg-black/60 border-white/15 text-zinc-200 hover:text-white'
            }`}
            title="Scholars In Room"
          >
            <Users size={20} />
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-[#00d1ff] text-black text-[10px] font-black rounded-full flex items-center justify-center border border-black">
              3
            </span>
          </button>

          <button
            onClick={() => {
              triggerVibrate(15);
              setIsChatOpen(!isChatOpen);
              if (isSidebarOpen) setIsSidebarOpen(false);
            }}
            className={`w-12 h-12 rounded-full flex items-center justify-center shadow-2xl transition-all border backdrop-blur-xl ${
              isChatOpen
                ? 'bg-[#00d1ff] text-black border-[#00d1ff]'
                : 'bg-black/60 border-white/15 text-zinc-200 hover:text-white'
            }`}
            title="Live Study Chat"
          >
            <MessageSquare size={20} />
          </button>
        </div>

        {/* PARTICIPANTS SIDEBAR */}
        <aside
          className={`absolute inset-y-0 left-0 z-40 w-80 bg-[#070b14] border-r border-zinc-800 flex flex-col py-6 transition-transform duration-300 ${
            isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="px-6 flex items-center justify-between mb-6">
            <div className="flex items-center gap-2.5">
              <UserCheck size={18} className="text-cyan-400" />
              <div className="text-xs font-black uppercase tracking-widest text-zinc-300">
                Scholars In Room
              </div>
            </div>
            <button
              onClick={() => setIsSidebarOpen(false)}
              className="p-2 text-zinc-400 hover:text-white bg-zinc-900 rounded-xl"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 space-y-3 custom-scrollbar">
            {MOCK_TEAM.map((member) => (
              <button
                key={member.id}
                onClick={() => setSelectedMember(member)}
                className="w-full flex items-center gap-4 p-4 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800 hover:border-cyan-500/30 transition-all text-left"
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="w-12 h-12 rounded-xl object-cover border border-zinc-700"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{member.name}</p>
                  <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider mt-0.5">
                    {member.grade} • {member.targetExam}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div className="p-4 mt-auto">
            <button
              onClick={() => setShowInviteModal(true)}
              className="w-full py-3.5 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center gap-2 text-zinc-200 font-black uppercase text-[10px] tracking-widest hover:border-cyan-500/40"
            >
              <UserPlus size={15} /> Invite To Room
            </button>
          </div>
        </aside>

        {/* LIVE CHAT DRAWER */}
        <aside
          className={`absolute inset-y-0 right-0 z-40 w-80 lg:w-96 bg-[#070b14] border-l border-zinc-800 flex flex-col transition-transform duration-300 ${
            isChatOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare size={18} className="text-[#00d1ff]" />
              <div>
                <h3 className="text-xs font-black uppercase tracking-wider text-white">
                  Live Battle Chat
                </h3>
                <p className="text-[10px] font-bold uppercase text-zinc-400">
                  {selectedTutor?.name || 'Ko AI'} & Squad
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsChatOpen(false)}
              className="p-2 text-zinc-400 hover:text-white bg-zinc-900 rounded-xl"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-2 mb-1 px-1">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      msg.role === 'model'
                        ? 'text-[#00d1ff]'
                        : msg.role === 'peer'
                        ? 'text-emerald-400'
                        : 'text-zinc-400'
                    }`}
                  >
                    {msg.sender}
                  </span>
                  <span className="text-[9px] text-zinc-500">{msg.timestamp}</span>
                </div>
                <div
                  className={`p-3 rounded-2xl max-w-[85%] text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#00d1ff] text-black rounded-tr-none font-bold'
                      : msg.role === 'model'
                      ? 'bg-zinc-900 border border-cyan-500/30 text-zinc-100 rounded-tl-none'
                      : 'bg-zinc-900/70 border border-zinc-800 text-zinc-300 rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {isAiSending && (
              <div className="flex items-center gap-2 text-[#00d1ff] text-xs p-2">
                <Bot size={15} className="animate-spin" /> {selectedTutor?.name || 'Instructor'} is
                responding...
              </div>
            )}
          </div>

          <div className="p-2 bg-zinc-950 border-t border-zinc-800 flex gap-2 overflow-x-auto custom-scrollbar shrink-0">
            {['Key Concept?', 'Solve Next Step', 'Quick Quiz Me', 'Explain Board'].map((tag) => (
              <button
                key={tag}
                onClick={() => sendPromptToInstructor(tag, tag === 'Explain Board')}
                className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 hover:border-[#00d1ff]/50 rounded-lg text-[10px] font-bold uppercase tracking-wider text-zinc-300 hover:text-white shrink-0"
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="p-4 bg-[#050811] border-t border-zinc-800 flex gap-2 shrink-0">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendPromptToInstructor(chatInput)}
              placeholder="Ask instructor or squad..."
              className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#00d1ff]"
            />
            <button
              onClick={() => sendPromptToInstructor(chatInput)}
              disabled={!chatInput.trim() || isAiSending}
              className={`p-3 rounded-xl transition-all ${
                chatInput.trim() ? 'bg-[#00d1ff] text-black' : 'bg-zinc-800 text-zinc-500'
              }`}
            >
              <Send size={16} />
            </button>
          </div>
        </aside>
      </div>

      {/* MEMBER MODAL */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[300] bg-black/85 flex items-center justify-center p-6"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="max-w-sm w-full bg-[#090e1a] p-8 rounded-3xl border border-zinc-800 space-y-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setSelectedMember(null)}
              className="absolute top-6 right-6 p-2 text-zinc-400 hover:text-white"
            >
              <X size={20} />
            </button>
            <div className="flex flex-col items-center text-center space-y-3">
              <img
                src={selectedMember.avatar}
                alt={selectedMember.name}
                className="w-24 h-24 rounded-2xl border-2 border-zinc-800 object-cover"
              />
              <h2 className="text-2xl font-black uppercase italic">{selectedMember.name}</h2>
              <p className="text-[#00d1ff] font-bold text-xs uppercase tracking-widest">
                {selectedMember.targetExam}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-zinc-500 uppercase">Mastery</p>
                <p className="text-lg font-black">{selectedMember.points?.toLocaleString()}</p>
              </div>
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl text-center">
                <p className="text-[10px] font-bold text-zinc-500 uppercase">Grade</p>
                <p className="text-lg font-black">{selectedMember.grade}</p>
              </div>
            </div>
            <button
              onClick={() => {
                triggerVibrate(25);
                setPartnerRequestSent(true);
                setTimeout(() => setPartnerRequestSent(false), 3000);
              }}
              className={`w-full py-4 font-black uppercase tracking-widest text-xs rounded-2xl transition-all ${
                partnerRequestSent ? 'bg-emerald-600 text-white' : 'bg-white text-black'
              }`}
            >
              {partnerRequestSent ? 'Partner Request Sent!' : 'Send Partner Request'}
            </button>
          </div>
        </div>
      )}

      {/* INVITE MODAL */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-[300] bg-black/85 flex items-center justify-center p-6"
          onClick={() => setShowInviteModal(false)}
        >
          <div
            className="max-w-md w-full bg-[#090e1a] p-8 rounded-3xl border border-zinc-800 space-y-6 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowInviteModal(false)}
              className="absolute top-6 right-6 p-2 text-zinc-400 hover:text-white"
            >
              <X size={20} />
            </button>
            <div className="text-center space-y-2">
              <div className="w-14 h-14 bg-[#00d1ff]/10 text-[#00d1ff] rounded-2xl flex items-center justify-center mx-auto border border-[#00d1ff]/20">
                <UserPlus size={26} />
              </div>
              <h2 className="text-2xl font-black uppercase italic">Invite Squad Scholars</h2>
              <p className="text-zinc-400 text-xs">
                Share this room code or URL to collaborate on the board.
              </p>
            </div>
            <div className="space-y-3">
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase text-zinc-500">Room Code</p>
                  <p className="text-lg font-black tracking-widest text-[#00d1ff]">{roomCode}</p>
                </div>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(roomCode);
                    setHasCopiedCode(true);
                    setTimeout(() => setHasCopiedCode(false), 2000);
                  }}
                  className="px-3.5 py-2 bg-zinc-800 rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  {hasCopiedCode ? (
                    <CheckCircle2 size={15} className="text-emerald-400" />
                  ) : (
                    <Copy size={15} />
                  )}
                  {hasCopiedCode ? 'Copied' : 'Copy'}
                </button>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/?room=${roomCode}`);
                  setHasCopiedCode(true);
                  setTimeout(() => setHasCopiedCode(false), 2000);
                }}
                className="w-full py-3.5 bg-[#00d1ff] text-black font-black uppercase tracking-widest text-xs rounded-2xl flex items-center justify-center gap-2"
              >
                <Share2 size={15} /> Copy Invite Link
              </button>
            </div>
          </div>
        </div>
      )}

      {!isUiVisible && (
        <button
          onClick={() => setIsUiVisible(true)}
          className="fixed top-5 right-5 z-[200] p-3.5 rounded-2xl bg-[#090e1a] border border-white/15 text-cyan-400 hover:text-white shadow-2xl"
          title="Show Toolbar"
        >
          <Eye size={20} />
        </button>
      )}
    </div>
  );
};

export default StudyBattleRoom;
