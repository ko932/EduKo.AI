import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  X,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Loader2,
  Eye,
  EyeOff,
  RefreshCw,
  MessageSquare,
  Send,
  Sparkles,
  AlertCircle,
  Radio,
  Subtitles,
  Volume2,
  VolumeX,
  Square,
  SlidersHorizontal,
  Smile,
  ArrowLeft,
  ChevronRight,
  AudioLines,
} from 'lucide-react';
import { TUTOR_CONFIGS } from '../constants';
import { AvatarConfig } from '../types';
import TutorAvatar3D, { AvatarExpression } from './three/TutorAvatar3D';
import KoAvatarImage from './KoAvatarImage';
import { KO_LOOKS, resolveKoLook } from '../constants/koLooks';
import { THEME_GALLERY } from '../constants/themes';
import { triggerVibrate } from '../services/vibration';
import {
  chatWithKo,
  chatWithTutor,
  playTutorSpeech,
  readRmsSpeechLevel,
  transcribeAudio,
} from '../services/geminiService';

function encodeBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

async function decodePcmAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer, data.byteOffset, Math.floor(data.byteLength / 2));
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

interface TranscriptTurn {
  id: string;
  role: 'user' | 'tutor';
  text: string;
  time: string;
}

interface LiveTutorProps {
  onClose: () => void;
  onSwitchToChat?: (tutorId?: string) => void;
  onSelectTutor?: (tutorId: string) => void;
  onUpdateAvatarConfig?: (config: AvatarConfig) => void;
  selectedExam: string;
  tutorId?: string;
  avatarConfig: AvatarConfig;
}

const EXPRESSIONS: { id: AvatarExpression; label: string }[] = [
  { id: 'happy', label: 'Smile' },
  { id: 'neutral', label: 'Natural' },
  { id: 'thinking', label: 'Think' },
  { id: 'wink', label: 'Wink' },
  { id: 'smug', label: 'Smug' },
  { id: 'shy', label: 'Shy' },
  { id: 'pout', label: 'Pout' },
  { id: 'surprised', label: 'Surprise' },
];

const LiveTutor: React.FC<LiveTutorProps> = ({
  onClose,
  onSwitchToChat,
  onSelectTutor,
  onUpdateAvatarConfig,
  selectedExam,
  tutorId = 'ko',
  avatarConfig,
}) => {
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [showMyCam, setShowMyCam] = useState(true);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [handsFreeLoop, setHandsFreeLoop] = useState(true);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListeningStt, setIsListeningStt] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const [expression, setExpression] = useState<AvatarExpression>('happy');
  const [blinkTrigger, setBlinkTrigger] = useState(0);

  const [currentSentence, setCurrentSentence] = useState('');
  const [userTranscription, setUserTranscription] = useState('');
  const [interimStt, setInterimStt] = useState('');
  const [transcriptLog, setTranscriptLog] = useState<TranscriptTurn[]>([]);

  const [liveMode, setLiveMode] = useState<'websocket' | 'voice_sync'>('websocket');
  const [isTranscriptOpen, setIsTranscriptOpen] = useState(false);
  const [isTextModalOpen, setIsTextModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExpressionsOpen, setIsExpressionsOpen] = useState(false);
  const [textInput, setTextInput] = useState('');

  const isMicOnRef = useRef(true);
  const isCameraOnRef = useRef(true);
  const handsFreeRef = useRef(true);
  const ttsEnabledRef = useRef(true);
  const isSpeakingRef = useRef(false);
  const isAiProcessingRef = useRef(false);
  const liveModeRef = useRef<'websocket' | 'voice_sync'>('websocket');
  const avatarConfigRef = useRef(avatarConfig);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextInRef = useRef<AudioContext | null>(null);
  const audioContextOutRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const wsRef = useRef<WebSocket | null>(null);
  const videoTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);
  const clipRecorderRef = useRef<MediaRecorder | null>(null);
  const captionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeAudioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const mountedRef = useRef(true);
  const stopAudioPlaybackRef = useRef<(() => void) | null>(null);

  const activeTutor = useMemo(() => {
    if (tutorId && tutorId !== 'ko' && TUTOR_CONFIGS[tutorId]) return TUTOR_CONFIGS[tutorId];
    return {
      id: 'ko',
      name: 'Ko AI',
      subject: 'Personal Mentor',
      personality: 'Warm, expressive academic guide.',
      color: '#00d1ff',
      specialty: [selectedExam],
      gender: 'female' as const,
    };
  }, [tutorId, selectedExam]);

  useEffect(() => {
    isMicOnRef.current = isMicOn;
  }, [isMicOn]);

  useEffect(() => {
    isCameraOnRef.current = isCameraOn;
  }, [isCameraOn]);

  useEffect(() => {
    handsFreeRef.current = handsFreeLoop;
  }, [handsFreeLoop]);

  useEffect(() => {
    ttsEnabledRef.current = ttsEnabled;
  }, [ttsEnabled]);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isAiProcessingRef.current = isAiProcessing;
  }, [isAiProcessing]);

  useEffect(() => {
    liveModeRef.current = liveMode;
  }, [liveMode]);

  useEffect(() => {
    avatarConfigRef.current = avatarConfig;
  }, [avatarConfig]);

  useEffect(() => {
    if (showMyCam && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [showMyCam, isLoading]);

  const appendTranscript = useCallback((role: 'user' | 'tutor', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setTranscriptLog((prev) => [
      ...prev.slice(-39),
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role,
        text: clean,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, []);

  const stopAllAiSpeechAndAudio = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }

    if (stopAudioPlaybackRef.current) {
      try {
        stopAudioPlaybackRef.current();
      } catch {}
      stopAudioPlaybackRef.current = null;
    }

    if (activeAudioSourcesRef.current.length > 0) {
      activeAudioSourcesRef.current.forEach((source) => {
        try {
          source.stop();
        } catch {}
      });
      activeAudioSourcesRef.current = [];
    }

    if (audioContextOutRef.current) {
      nextStartTimeRef.current = audioContextOutRef.current.currentTime;
    }

    if (captionTimerRef.current) {
      clearTimeout(captionTimerRef.current);
      captionTimerRef.current = null;
    }
    setCurrentSentence('');
    setIsSpeaking(false);
    isSpeakingRef.current = false;
    setAudioLevel(0);
  }, []);

  const pushCaptionText = useCallback((text: string) => {
    if (!text || !text.trim()) return;
    const clean = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/###?\s*/g, '')
      .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .trim();

    if (!clean) return;
    if (captionTimerRef.current) clearTimeout(captionTimerRef.current);
    setCurrentSentence(clean);
    captionTimerRef.current = setTimeout(() => {
      if (mountedRef.current) setCurrentSentence('');
    }, 6500);
  }, []);

  // Poll AnalyserNode with time-domain RMS energy for accurate WebSocket PCM lip-sync
  useEffect(() => {
    let raf = 0;
    const data = new Uint8Array(256);
    const tick = () => {
      if (analyserRef.current && isSpeaking && liveMode === 'websocket') {
        setAudioLevel(readRmsSpeechLevel(analyserRef.current, data));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isSpeaking, liveMode]);

  const stopBrowserStt = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListeningStt(false);
    setInterimStt('');
  }, []);

  const startBrowserSttRef = useRef<() => void>(() => {});

  const speakLiveReply = useCallback(
    async (replyText: string) => {
      pushCaptionText(replyText);
      if (!ttsEnabledRef.current) {
        if (handsFreeRef.current && isMicOnRef.current && mountedRef.current) {
          startBrowserSttRef.current();
        }
        return;
      }

      stopAllAiSpeechAndAudio();
      // Pause STT briefly while TTS plays so AI doesn't transcribe its own speakers
      stopBrowserStt();

      setExpression('happy');

      stopAudioPlaybackRef.current = await playTutorSpeech(
        replyText,
        activeTutor.id,
        () => {
          if (!mountedRef.current) return;
          setIsSpeaking(true);
          isSpeakingRef.current = true;
        },
        () => {
          if (!mountedRef.current) return;
          setIsSpeaking(false);
          isSpeakingRef.current = false;
          setAudioLevel(0);
          if (handsFreeRef.current && isMicOnRef.current && liveModeRef.current === 'voice_sync') {
            setTimeout(() => {
              if (mountedRef.current && isMicOnRef.current && !isSpeakingRef.current) {
                startBrowserSttRef.current();
              }
            }, 250);
          }
        },
        (lvl) => {
          if (mountedRef.current) setAudioLevel(lvl);
        }
      );
    },
    [activeTutor.id, pushCaptionText, stopAllAiSpeechAndAudio, stopBrowserStt]
  );

  const handleSendPrompt = useCallback(
    async (promptText: string) => {
      const trimmed = promptText.trim();
      if (!trimmed || isAiProcessingRef.current) return;

      setUserTranscription(trimmed);
      setInterimStt('');
      appendTranscript('user', trimmed);

      // Forward directly if Gemini Live WebSocket is active
      if (liveMode === 'websocket' && wsRef.current?.readyState === WebSocket.OPEN) {
        stopAllAiSpeechAndAudio();
        wsRef.current.send(JSON.stringify({ text: trimmed }));
        return;
      }

      // Live STT/TTS Sync Mode
      stopAllAiSpeechAndAudio();
      setIsAiProcessing(true);
      isAiProcessingRef.current = true;
      setExpression('thinking');

      try {
        const recentHistory = transcriptLog.slice(-10).map((t) => ({
          role: (t.role === 'user' ? 'user' : 'model') as 'user' | 'model',
          text: t.text,
        }));

        let reply = '';
        if (activeTutor.id !== 'ko' && TUTOR_CONFIGS[activeTutor.id]) {
          reply = await chatWithTutor(TUTOR_CONFIGS[activeTutor.id], selectedExam, trimmed, recentHistory);
        } else {
          const res = await chatWithKo(trimmed, recentHistory, 'chat', avatarConfig);
          reply = res.text;
        }

        appendTranscript('tutor', reply);
        await speakLiveReply(reply);
      } catch (err: any) {
        const msg = err?.message || 'Unable to reach live tutor right now. Please try again.';
        setMediaNotice(msg);
        setExpression('neutral');
      } finally {
        if (mountedRef.current) {
          setIsAiProcessing(false);
          isAiProcessingRef.current = false;
        }
      }
    },
    [
      activeTutor.id,
      appendTranscript,
      avatarConfig,
      liveMode,
      pushCaptionText,
      selectedExam,
      speakLiveReply,
      stopAllAiSpeechAndAudio,
      transcriptLog,
    ]
  );

  const startBrowserStt = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition || !isMicOnRef.current || isSpeakingRef.current) return;

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch {}
      }
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;

      const langMap: Record<string, string> = {
        'us-natural': 'en-US',
        'uk-crisp': 'en-GB',
        'in-direct': 'en-IN',
        'gu-gujarati': 'gu-IN',
        'hi-hindi': 'hi-IN',
        'mr-marathi': 'mr-IN',
        'au-friendly': 'en-AU',
      };
      recognition.lang = langMap[avatarConfigRef.current.accent || 'us-natural'] || 'en-US';

      recognition.onstart = () => {
        if (mountedRef.current) setIsListeningStt(true);
      };

      recognition.onresult = (event: any) => {
        if (!mountedRef.current || isSpeakingRef.current) return;
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const part = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText += part + ' ';
          else interim += part;
        }
        if (interim.trim()) setInterimStt(interim.trim());
        if (finalText.trim() && isMicOnRef.current) {
          setInterimStt('');
          handleSendPrompt(finalText.trim());
        }
      };

      recognition.onerror = () => {
        if (mountedRef.current) setIsListeningStt(false);
      };

      recognition.onend = () => {
        if (mountedRef.current) setIsListeningStt(false);
        if (
          mountedRef.current &&
          isMicOnRef.current &&
          handsFreeRef.current &&
          liveModeRef.current === 'voice_sync' &&
          !isSpeakingRef.current &&
          !isAiProcessingRef.current
        ) {
          setTimeout(() => {
            if (mountedRef.current && isMicOnRef.current && !isSpeakingRef.current) {
              startBrowserSttRef.current();
            }
          }, 300);
        }
      };

      recognition.start();
      recognitionRef.current = recognition;
    } catch {}
  }, [handleSendPrompt]);

  useEffect(() => {
    startBrowserSttRef.current = startBrowserStt;
  }, [startBrowserStt]);

  // Universal Voice Clip STT using server /api/audio/transcribe (works even when Web Speech API is blocked)
  const toggleVoiceClipStt = async () => {
    triggerVibrate(20);
    if (isRecordingClip) {
      try {
        clipRecorderRef.current?.stop();
      } catch {}
      setIsRecordingClip(false);
      return;
    }

    stopAllAiSpeechAndAudio();
    stopBrowserStt();

    try {
      const stream =
        streamRef.current && streamRef.current.getAudioTracks().length > 0
          ? new MediaStream(streamRef.current.getAudioTracks())
          : await navigator.mediaDevices.getUserMedia({ audio: true });

      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = String(reader.result || '').split(',')[1];
          if (!base64) return;
          setIsTranscribing(true);
          try {
            const text = await transcribeAudio(base64, blob.type || 'audio/webm');
            if (text && text.trim()) {
              await handleSendPrompt(text.trim());
            } else {
              setMediaNotice('No clear speech detected — try speaking a little closer to the mic.');
            }
          } catch (err: any) {
            setMediaNotice(err?.message || 'Speech transcription failed. Please try again.');
          } finally {
            if (mountedRef.current) setIsTranscribing(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      clipRecorderRef.current = recorder;
      setIsRecordingClip(true);
    } catch {
      setMediaNotice('Microphone permission denied or unavailable. Use the text button to type.');
      setIsRecordingClip(false);
    }
  };

  const cleanupSession = useCallback(() => {
    if (videoTimerRef.current) {
      clearInterval(videoTimerRef.current);
      videoTimerRef.current = null;
    }
    if (captionTimerRef.current) {
      clearTimeout(captionTimerRef.current);
      captionTimerRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {}
      wsRef.current = null;
    }
    if (clipRecorderRef.current && clipRecorderRef.current.state !== 'inactive') {
      try {
        clipRecorderRef.current.stop();
      } catch {}
    }
    stopBrowserStt();
    if (audioContextInRef.current) {
      try {
        audioContextInRef.current.close();
      } catch {}
      audioContextInRef.current = null;
    }
    if (audioContextOutRef.current) {
      try {
        audioContextOutRef.current.close();
      } catch {}
      audioContextOutRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    stopAllAiSpeechAndAudio();
  }, [stopAllAiSpeechAndAudio, stopBrowserStt]);

  const initLiveSession = useCallback(async () => {
    cleanupSession();
    setIsLoading(true);
    setMediaNotice(null);

    let stream: MediaStream | null = null;
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          setIsCameraOn(false);
          setShowMyCam(false);
        } catch {
          setIsMicOn(false);
          setIsCameraOn(false);
          setShowMyCam(false);
          setMediaNotice('Microphone/Camera blocked — use Push-to-Type or grant mic access for Live STT.');
        }
      }
    } else {
      setIsMicOn(false);
      setIsCameraOn(false);
      setShowMyCam(false);
      setMediaNotice('Media devices unavailable — Live TTS audio & text prompts are active.');
    }

    if (!mountedRef.current) {
      stream?.getTracks().forEach((t) => t.stop());
      return;
    }

    if (stream) {
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    const outputCtx = new AudioCtx({ sampleRate: 24000 });
    const analyser = outputCtx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.25;
    analyser.connect(outputCtx.destination);
    audioContextOutRef.current = outputCtx;
    analyserRef.current = analyser;
    if (outputCtx.state === 'suspended') {
      outputCtx.resume().catch(() => {});
    }

    const cfg = avatarConfigRef.current;
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const query = new URLSearchParams({
      tutorId: activeTutor.id,
      exam: selectedExam,
      personality: cfg.personality || 'Friendly',
      accent: cfg.accent || '',
      customInstructions: [cfg.customInstructions, cfg.sharedFileContext]
        .filter(Boolean)
        .join('\n'),
    });

    const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws/live?${query.toString()}`);
    wsRef.current = ws;

    let fellBack = false;
    const activateVoiceSync = (notice?: string) => {
      if (fellBack || !mountedRef.current) return;
      fellBack = true;
      liveModeRef.current = 'voice_sync';
      setLiveMode('voice_sync');
      setIsLoading(false);
      if (notice) setMediaNotice(notice);
      const greeting = `Hi! I'm ${activeTutor.name}. Tap or speak anytime and we'll study ${selectedExam} together live!`;
      appendTranscript('tutor', greeting);
      speakLiveReply(greeting);
    };

    const connectTimeout = setTimeout(() => {
      if (ws.readyState !== WebSocket.OPEN) {
        try {
          ws.close();
        } catch {}
        activateVoiceSync('Live STT + TTS Sync active — speak anytime or tap the mic clip button.');
      }
    }, 4500);

    ws.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.ready) {
          clearTimeout(connectTimeout);
          setIsLoading(false);
          liveModeRef.current = 'websocket';
          setLiveMode('websocket');

          // Stream 16kHz PCM mic
          if (stream && stream.getAudioTracks().length > 0) {
            const inputCtx = new AudioCtx({ sampleRate: 16000 });
            audioContextInRef.current = inputCtx;
            if (inputCtx.state === 'suspended') {
              inputCtx.resume().catch(() => {});
            }
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processor.onaudioprocess = (e) => {
              if (!isMicOnRef.current || ws.readyState !== WebSocket.OPEN) return;
              const inputData = e.inputBuffer.getChannelData(0);
              const int16 = new Int16Array(inputData.length);
              for (let i = 0; i < inputData.length; i++) {
                const s = Math.max(-1, Math.min(1, inputData[i]));
                int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
              }
              ws.send(JSON.stringify({ audio: encodeBase64(new Uint8Array(int16.buffer)) }));
            };
            source.connect(processor);
            processor.connect(inputCtx.destination);
          }

          // Stream 1 FPS JPEG webcam frames
          if (stream && stream.getVideoTracks().length > 0) {
            const offscreen = document.createElement('canvas');
            offscreen.width = 320;
            offscreen.height = 240;
            const ctx = offscreen.getContext('2d');
            videoTimerRef.current = setInterval(() => {
              if (
                !isCameraOnRef.current ||
                !videoRef.current ||
                ws.readyState !== WebSocket.OPEN ||
                !ctx ||
                videoRef.current.readyState < 2
              ) {
                return;
              }
              ctx.drawImage(videoRef.current, 0, 0, offscreen.width, offscreen.height);
              const dataUrl = offscreen.toDataURL('image/jpeg', 0.6);
              const base64 = dataUrl.split(',')[1];
              if (base64) {
                ws.send(JSON.stringify({ video: base64 }));
              }
            }, 1000);
          }
        } else if (msg.interrupted) {
          stopAllAiSpeechAndAudio();
        } else if (msg.inputTranscript) {
          setUserTranscription(msg.inputTranscript);
          appendTranscript('user', msg.inputTranscript);
        } else if (msg.outputTranscript) {
          pushCaptionText(msg.outputTranscript);
          appendTranscript('tutor', msg.outputTranscript);
        } else if (msg.audio && audioContextOutRef.current && analyserRef.current) {
          if (!ttsEnabledRef.current) return;
          setIsSpeaking(true);
          isSpeakingRef.current = true;
          const ctxOut = audioContextOutRef.current;
          if (ctxOut.state === 'suspended') {
            await ctxOut.resume().catch(() => {});
          }
          nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctxOut.currentTime);
          const audioBuffer = await decodePcmAudioData(decodeBase64(msg.audio), ctxOut, 24000, 1);
          const source = ctxOut.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(analyserRef.current);
          activeAudioSourcesRef.current.push(source);
          source.onended = () => {
            activeAudioSourcesRef.current = activeAudioSourcesRef.current.filter((s) => s !== source);
            if (activeAudioSourcesRef.current.length === 0) {
              setIsSpeaking(false);
              isSpeakingRef.current = false;
              setAudioLevel(0);
            }
          };
          source.start(nextStartTimeRef.current);
          nextStartTimeRef.current += audioBuffer.duration;
        } else if (msg.error) {
          clearTimeout(connectTimeout);
          activateVoiceSync(
            typeof msg.error === 'string' && msg.error.trim()
              ? msg.error
              : 'Live STT + TTS Sync active — speak anytime or tap the mic clip button.'
          );
        }
      } catch {}
    };

    ws.onerror = () => {
      clearTimeout(connectTimeout);
      activateVoiceSync('Live STT + TTS Sync active — speak anytime or tap the mic clip button.');
    };
  }, [
    activeTutor.id,
    activeTutor.name,
    appendTranscript,
    cleanupSession,
    pushCaptionText,
    selectedExam,
    speakLiveReply,
    stopAllAiSpeechAndAudio,
  ]);

  useEffect(() => {
    mountedRef.current = true;
    initLiveSession();
    return () => {
      mountedRef.current = false;
      cleanupSession();
    };
  }, [initLiveSession, cleanupSession]);

  const handleEndSession = () => {
    triggerVibrate(40);
    cleanupSession();
    onClose();
  };

  const toggleMic = () => {
    triggerVibrate(20);
    const next = !isMicOn;
    setIsMicOn(next);
    isMicOnRef.current = next;
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = next;
      });
    }
    if (liveMode === 'voice_sync') {
      if (next && !isSpeakingRef.current) startBrowserStt();
      else stopBrowserStt();
    }
  };

  const toggleCamera = () => {
    triggerVibrate(20);
    const next = !isCameraOn;
    setIsCameraOn(next);
    isCameraOnRef.current = next;
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = next;
      });
    }
  };

  const replayTurnTts = async (text: string) => {
    await speakLiveReply(text);
  };

  const allTutors = useMemo(
    () => [
      { id: 'ko', name: 'Ko AI', subject: 'All-Subject Girl Mentor' },
      ...Object.values(TUTOR_CONFIGS).map((t) => ({ id: t.id, name: t.name, subject: t.subject })),
    ],
    []
  );

  const waveHeights = [0.45, 0.8, 1.0, 0.7, 0.9, 0.55].map((m) =>
    Math.max(5, Math.round((isSpeaking ? Math.max(0.25, audioLevel) : isListeningStt || isRecordingClip ? 0.45 : 0.12) * 24 * m))
  );

  return (
    <div className="relative h-full w-full bg-[#04070e] flex flex-col overflow-hidden text-white font-sans">
      {/* FULL-SCREEN ANIMATED 3D LIVE MENTOR STAGE */}
      <div className="absolute inset-0">
        <TutorAvatar3D
          tutorId={activeTutor.id}
          tutorName={activeTutor.name}
          subject={activeTutor.subject}
          isSpeaking={isSpeaking}
          isThinking={isLoading || isAiProcessing || isTranscribing}
          isListening={isListeningStt || isRecordingClip}
          audioLevel={audioLevel}
          expression={expression}
          blinkTrigger={blinkTrigger}
          avatarConfig={avatarConfig}
          className="w-full h-full"
        />
      </div>

      {/* TOP LIVE BAR (single clean row on phones so face & hair stay unobstructed) */}
      <header className="relative z-40 px-2.5 sm:px-5 lg:px-7 py-2.5 sm:py-3.5 pt-[max(0.625rem,env(safe-area-inset-top))] flex items-center justify-between gap-1.5 sm:gap-3 bg-gradient-to-b from-[#04070e]/92 via-[#04070e]/65 to-transparent">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            onClick={handleEndSession}
            className="p-2 sm:px-3 sm:py-2 bg-[#070c16]/92 hover:bg-white/15 border border-white/15 rounded-xl text-xs font-semibold text-zinc-100 flex items-center gap-1.5 transition-colors shrink-0"
            title="Exit Live Session"
            aria-label="Exit Live Session"
          >
            <ArrowLeft size={16} />
            <span className="hidden sm:inline">Exit Live</span>
          </button>

          {/* Live Mentor Switcher */}
          <select
            value={activeTutor.id}
            onChange={(e) => {
              stopAllAiSpeechAndAudio();
              onSelectTutor?.(e.target.value);
            }}
            className="bg-[#070c16]/92 border border-[#00d1ff]/40 text-white text-xs font-semibold rounded-xl px-2.5 sm:px-3 py-2 outline-none cursor-pointer min-w-0 max-w-[148px] sm:max-w-[230px] truncate"
            aria-label="Choose Live Mentor"
          >
            {allTutors.map((t) => (
              <option key={t.id} value={t.id} className="bg-zinc-950 text-white">
                {t.name} ({t.subject})
              </option>
            ))}
          </select>

          <span className="hidden lg:inline-block text-xs font-medium text-zinc-300 truncate">
            {selectedExam} · {liveMode === 'websocket' ? 'Live Voice' : 'STT + TTS Sync'}
          </span>
        </div>

        {/* Right Controls: Desktop expressions bar + compact action icons */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Desktop Expression & Blink Bar */}
          <div className="hidden xl:flex items-center gap-1 bg-[#080d18]/92 border border-white/10 rounded-xl p-1">
            {EXPRESSIONS.map((exp) => (
              <button
                key={exp.id}
                onClick={() => {
                  triggerVibrate(10);
                  setExpression(exp.id);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  expression === exp.id
                    ? 'bg-[#00d1ff] text-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {exp.label}
              </button>
            ))}
            <button
              onClick={() => {
                triggerVibrate(10);
                setBlinkTrigger((n) => n + 1);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/15 flex items-center gap-1"
              title="Trigger Eye Blink"
            >
              <Smile size={12} /> Blink
            </button>
          </div>

          {onSwitchToChat && (
            <button
              onClick={() => {
                stopAllAiSpeechAndAudio();
                onSwitchToChat(activeTutor.id);
              }}
              className="p-2 sm:px-3 sm:py-2 bg-[#0b1220]/92 hover:bg-zinc-800 border border-white/12 rounded-xl text-xs font-bold text-zinc-200 flex items-center gap-1.5 shrink-0"
              title="Switch to Text Chatbot"
              aria-label="Switch to Text Chatbot"
            >
              <MessageSquare size={15} className="text-cyan-400" />
              <span className="hidden md:inline">Chat</span>
            </button>
          )}

          <button
            onClick={() => setIsTranscriptOpen((v) => !v)}
            className={`p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
              isTranscriptOpen
                ? 'bg-[#00d1ff] border-[#00d1ff] text-black'
                : 'bg-[#0b1220]/92 border-white/12 text-zinc-200 hover:text-white'
            }`}
            title="Live Transcript"
            aria-label="Live Transcript"
          >
            <AudioLines size={15} />
            <span className="hidden md:inline">Transcript</span>
          </button>

          <button
            onClick={() => setShowSubtitles(!showSubtitles)}
            className={`hidden sm:flex p-2 sm:px-3 sm:py-2 rounded-xl border text-xs font-bold items-center gap-1.5 shrink-0 ${
              showSubtitles
                ? 'bg-[#0b2535]/95 border-cyan-500/50 text-cyan-300'
                : 'bg-[#0b1220]/92 border-white/12 text-zinc-400 hover:text-white'
            }`}
            title="Toggle Live Captions"
          >
            <Subtitles size={15} />
            <span className="hidden lg:inline">CC</span>
          </button>

          <button
            onClick={() => setShowMyCam(!showMyCam)}
            className="hidden sm:flex p-2 bg-[#0b1220]/92 rounded-xl border border-white/12 text-zinc-300 hover:text-white shrink-0"
            title={showMyCam ? 'Hide Self Camera' : 'Show Self Camera'}
          >
            {showMyCam ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>

          <button
            onClick={() => {
              setIsExpressionsOpen(false);
              setIsSettingsOpen((v) => !v);
            }}
            className={`p-2 rounded-xl border shrink-0 ${
              isSettingsOpen
                ? 'bg-[#00d1ff] border-[#00d1ff] text-black'
                : 'bg-[#0b1220]/92 border-white/12 text-zinc-300 hover:text-white'
            }`}
            title="Voice & Speech Settings"
            aria-label="Voice & Speech Settings"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </header>

      {/* NON-BLOCKING NOTICE */}
      {mediaNotice && !isLoading && (
        <div className="relative z-40 mx-auto max-w-[92vw] sm:max-w-lg px-3.5 py-1.5 bg-[#0c1424]/95 border border-cyan-500/35 rounded-xl flex items-center gap-2 text-[11px] sm:text-xs text-cyan-200 shadow-xl mt-1">
          <AlertCircle size={13} className="text-cyan-400 shrink-0" />
          <span className="truncate sm:whitespace-normal">{mediaNotice}</span>
          <button
            onClick={() => setMediaNotice(null)}
            className="text-zinc-400 hover:text-white ml-1 shrink-0"
            aria-label="Dismiss notice"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* MAIN UNOBSTRUCTED 3D STAGE OVERLAYS */}
      <div className="flex-1 relative pointer-events-none">
        {isLoading && (
          <div className="absolute inset-0 z-[60] bg-[#04070e]/95 flex flex-col items-center justify-center gap-5 p-6 pointer-events-auto">
            <Loader2 className="text-[#00d1ff] animate-spin" size={42} />
            <div className="text-center space-y-1.5">
              <p className="text-xs font-semibold text-white uppercase tracking-[0.22em]">
                Starting Live Session...
              </p>
              <p className="text-xs text-zinc-400">
                Preparing {activeTutor.name} for {selectedExam}
              </p>
            </div>
          </div>
        )}

        {/* FLOATING SELF CAMERA PREVIEW */}
        {showMyCam && streamRef.current && streamRef.current.getVideoTracks().length > 0 && (
          <div className="pointer-events-auto absolute top-2 right-2.5 sm:top-4 sm:right-5 w-[72px] sm:w-28 lg:w-36 aspect-[3/4] bg-[#090d16] rounded-xl sm:rounded-2xl border border-white/20 overflow-hidden shadow-2xl z-30">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${isCameraOn ? 'opacity-100' : 'opacity-20 grayscale'}`}
            />
            {!isCameraOn && (
              <div className="absolute inset-0 flex items-center justify-center text-zinc-400 font-bold text-[9px] uppercase">
                Off
              </div>
            )}
            <div className="absolute bottom-1 left-1 right-1 px-1.5 py-0.5 bg-[#04070e]/90 rounded text-[9px] sm:text-[10px] font-semibold text-zinc-300 truncate text-center">
              You
            </div>
          </div>
        )}

        {/* VOICE SETTINGS POPOVER */}
        {isSettingsOpen && (
          <div className="pointer-events-auto absolute top-2 right-2.5 sm:right-auto sm:left-5 w-[calc(100vw-20px)] max-w-[300px] max-h-[70vh] overflow-y-auto bg-[#070c16]/96 border border-white/15 rounded-2xl p-4 shadow-2xl z-40 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#00d1ff]">
                Live Voice & Look
              </span>
              <button onClick={() => setIsSettingsOpen(false)} className="p-1 text-zinc-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div className="flex sm:hidden gap-2">
              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                className={`flex-1 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                  showSubtitles
                    ? 'bg-[#0b2535] border-cyan-500/50 text-cyan-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                <Subtitles size={14} /> Captions
              </button>
              <button
                type="button"
                onClick={() => setShowMyCam((v) => !v)}
                className={`flex-1 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 ${
                  showMyCam
                    ? 'bg-zinc-800 border-white/20 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400'
                }`}
              >
                {showMyCam ? <EyeOff size={14} /> : <Eye size={14} />} Self Cam
              </button>
            </div>

            <label className="flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
              <span>Hands-Free Auto Listen</span>
              <input
                type="checkbox"
                checked={handsFreeLoop}
                onChange={(e) => setHandsFreeLoop(e.target.checked)}
                className="accent-[#00d1ff] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between text-xs text-zinc-200 cursor-pointer">
              <span>Live Spoken Replies (TTS)</span>
              <input
                type="checkbox"
                checked={ttsEnabled}
                onChange={(e) => {
                  const val = e.target.checked;
                  setTtsEnabled(val);
                  if (!val) stopAllAiSpeechAndAudio();
                }}
                className="accent-[#00d1ff] w-4 h-4"
              />
            </label>

            {onUpdateAvatarConfig && (
              <>
                <div className="space-y-1.5">
                  <span className="text-[11px] text-zinc-400 block">
                    {activeTutor.id === 'ko' ? 'Ko AI Look' : 'Mentor Look'}
                  </span>
                  {activeTutor.id === 'ko' ? (
                    <div className="grid grid-cols-3 gap-1.5">
                      {KO_LOOKS.map((item) => {
                        const selected = resolveKoLook(avatarConfig.look).id === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                              onUpdateAvatarConfig({ ...avatarConfig, look: item.id })
                            }
                            className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                              selected
                                ? `${item.badgeClass}`
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <span className="w-full aspect-square rounded-lg overflow-hidden border border-white/10 block bg-white">
                              <KoAvatarImage look={item} variant="avatar" alt={item.label} />
                            </span>
                            <span className="text-[10px] font-semibold leading-none">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAvatarConfig({ ...avatarConfig, look: 'blue-halter' })
                        }
                        className={`px-2.5 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                          (avatarConfig.look || 'blue-halter') === 'blue-halter'
                            ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        Sky Blue Bob
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAvatarConfig({ ...avatarConfig, look: 'yellow-sundress' })
                        }
                        className={`px-2.5 py-2 rounded-lg border text-[11px] font-semibold transition-colors ${
                          avatarConfig.look === 'yellow-sundress'
                            ? 'bg-amber-400/20 border-amber-400/60 text-amber-200'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                        }`}
                      >
                        Yellow Long
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] text-zinc-400">
                    <span>Voice Speed</span>
                    <span className="text-cyan-300 font-mono tabular-nums">{(avatarConfig.speed || 1).toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.75"
                    max="1.4"
                    step="0.05"
                    value={avatarConfig.speed || 1}
                    onChange={(e) =>
                      onUpdateAvatarConfig({ ...avatarConfig, speed: Number(e.target.value) })
                    }
                    className="w-full accent-[#00d1ff]"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] text-zinc-400 block">Speech Recognition Accent</span>
                  <select
                    value={avatarConfig.accent || 'us-natural'}
                    onChange={(e) =>
                      onUpdateAvatarConfig({ ...avatarConfig, accent: e.target.value })
                    }
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                  >
                    <option value="us-natural">English (US)</option>
                    <option value="uk-crisp">English (UK)</option>
                    <option value="in-direct">English (India)</option>
                    <option value="hi-hindi">Hindi</option>
                    <option value="gu-gujarati">Gujarati</option>
                    <option value="mr-marathi">Marathi</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] text-zinc-400 block">Live Atmosphere</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {THEME_GALLERY.map((theme) => {
                      const active = avatarConfig.environment === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() =>
                            onUpdateAvatarConfig({ ...avatarConfig, environment: theme.id })
                          }
                          className={`px-2 py-1.5 rounded-lg border text-left transition-colors bg-gradient-to-br ${theme.preview} ${
                            active
                              ? 'border-[#00d1ff] text-white'
                              : 'border-white/10 text-zinc-300 hover:border-white/30'
                          }`}
                        >
                          <span className="block text-[10px] font-semibold truncate">{theme.name}</span>
                          <span className="block text-[9px] text-zinc-400 truncate">{theme.effectLabel}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* LIVE SUBTITLES & REALTIME STT FEEDBACK */}
        {showSubtitles && (interimStt || userTranscription || currentSentence || isTranscribing) && (
          <div className="absolute bottom-2 sm:bottom-4 left-0 right-0 px-3 sm:px-6 lg:px-20 flex flex-col items-center gap-1.5 z-30">
            {isTranscribing && (
              <div className="bg-[#0a101d]/95 px-3.5 py-1.5 rounded-xl border border-cyan-500/40 text-xs text-cyan-300 flex items-center gap-2">
                <Loader2 size={13} className="animate-spin" />
                <span>Transcribing your voice clip...</span>
              </div>
            )}

            {(interimStt || userTranscription) && (
              <div className="bg-[#0a101d]/95 px-3.5 py-1.5 rounded-xl border border-zinc-700 text-center shadow-lg max-w-[92vw] sm:max-w-lg">
                <p className="text-xs font-semibold text-zinc-200 line-clamp-2">
                  <span className="text-[#00d1ff] font-bold mr-1.5">
                    {interimStt ? 'Listening:' : 'You:'}
                  </span>
                  "{interimStt || userTranscription}"
                </p>
              </div>
            )}

            {currentSentence && (
              <div className="bg-[#050811]/95 px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl border border-cyan-500/40 text-center shadow-2xl max-w-[92vw] sm:max-w-2xl">
                <p className="text-[13px] sm:text-sm font-semibold text-white leading-snug">
                  "{currentSentence}"
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BACKDROP SCRIM FOR TRANSCRIPT DRAWER */}
      {isTranscriptOpen && (
        <div
          className="fixed inset-0 z-[105] bg-black/55"
          onClick={() => setIsTranscriptOpen(false)}
        />
      )}

      {/* SLIDE-OVER LIVE TRANSCRIPT & QUICK CHAT DRAWER */}
      <aside
        className={`fixed inset-y-0 right-0 z-[110] w-full max-w-[92vw] sm:w-96 bg-[#060a14] border-l border-zinc-800 flex flex-col transition-transform duration-300 shadow-2xl ${
          isTranscriptOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 pt-[max(1rem,env(safe-area-inset-top))] border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-[#00d1ff]">
              Live Voice Transcript
            </h3>
            <p className="text-[11px] text-zinc-400">Real-time STT inputs & TTS responses</p>
          </div>
          <button
            onClick={() => setIsTranscriptOpen(false)}
            className="p-2 bg-zinc-900 rounded-xl text-zinc-400 hover:text-white"
            aria-label="Close transcript"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
          {transcriptLog.length === 0 ? (
            <div className="py-12 text-center text-zinc-500 text-xs">
              Start speaking or record a voice clip to see your live STT & TTS dialogue here.
            </div>
          ) : (
            transcriptLog.map((turn) => (
              <div
                key={turn.id}
                className={`p-3 rounded-2xl border text-xs space-y-1.5 ${
                  turn.role === 'user'
                    ? 'bg-zinc-900 border-zinc-800 text-white ml-6'
                    : 'bg-[#091322] border-cyan-500/30 text-zinc-100 mr-4'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-zinc-400">
                  <span className={turn.role === 'tutor' ? 'text-cyan-400' : 'text-zinc-300'}>
                    {turn.role === 'user' ? 'You (STT)' : `${activeTutor.name} (TTS)`}
                  </span>
                  <span>{turn.time}</span>
                </div>
                <p className="leading-relaxed whitespace-pre-wrap">{turn.text}</p>
                {turn.role === 'tutor' && (
                  <button
                    onClick={() => replayTurnTts(turn.text)}
                    className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 hover:text-white pt-1"
                  >
                    <Volume2 size={12} /> Replay Voice
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-zinc-800 flex gap-2 bg-[#04070e]">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && textInput.trim()) {
                handleSendPrompt(textInput);
                setTextInput('');
              }
            }}
            placeholder="Send prompt to live voice..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2.5 text-[16px] sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#00d1ff]"
          />
          <button
            onClick={() => {
              if (!textInput.trim()) return;
              handleSendPrompt(textInput);
              setTextInput('');
            }}
            disabled={!textInput.trim() || isAiProcessing}
            className="px-4 py-2.5 bg-[#00d1ff] text-black rounded-xl font-bold disabled:opacity-40 shrink-0"
          >
            <Send size={16} />
          </button>
        </div>
      </aside>

      {/* UNIFIED BOTTOM LIVE CALL DOCK */}
      <div className="relative z-50 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-6 pt-1.5 flex flex-col items-center gap-2 px-2 sm:px-4">
        {/* Mobile/Tablet toggleable expression strip */}
        {isExpressionsOpen && (
          <div className="xl:hidden flex items-center gap-1.5 bg-[#070c16]/95 border border-white/15 px-2.5 py-2 rounded-2xl shadow-2xl max-w-[96vw] overflow-x-auto custom-scrollbar">
            {EXPRESSIONS.map((exp) => (
              <button
                key={exp.id}
                onClick={() => {
                  triggerVibrate(10);
                  setExpression(exp.id);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 transition-colors ${
                  expression === exp.id
                    ? 'bg-[#00d1ff] text-black'
                    : 'bg-zinc-900 text-zinc-200 hover:text-white'
                }`}
              >
                {exp.label}
              </button>
            ))}
            <button
              onClick={() => {
                triggerVibrate(10);
                setBlinkTrigger((n) => n + 1);
              }}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 flex items-center gap-1 shrink-0"
            >
              <Smile size={12} /> Blink
            </button>
          </div>
        )}

        <div className="bg-[#070c16]/94 border border-white/15 px-2 sm:px-4 py-1.5 sm:py-2.5 rounded-full flex items-center justify-center gap-1 sm:gap-2 shadow-2xl max-w-[96vw]">
          {/* Audio Spectrum Meter */}
          <div className="hidden md:flex items-center gap-1 h-7 px-2 border-r border-white/10 mr-1">
            {waveHeights.map((h, i) => (
              <span
                key={i}
                className={`w-1 rounded-full transition-all duration-100 ${
                  isSpeaking
                    ? 'bg-[#00d1ff]'
                    : isListeningStt || isRecordingClip
                    ? 'bg-emerald-400'
                    : 'bg-zinc-600'
                }`}
                style={{ height: `${h}px` }}
              />
            ))}
          </div>

          {/* Toggle Hands-Free Mic (Continuous STT) */}
          <button
            onClick={toggleMic}
            className={`p-2.5 sm:px-3.5 sm:py-3 rounded-full sm:rounded-2xl transition-all flex items-center gap-2 text-xs font-bold shrink-0 ${
              isMicOn
                ? 'bg-zinc-900 border border-emerald-500/40 text-emerald-300 hover:text-white'
                : 'bg-red-600 border border-red-500 text-white'
            }`}
            title={isMicOn ? 'Mute Continuous Mic' : 'Unmute Continuous Mic'}
            aria-label={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
          >
            {isMicOn ? <Mic size={17} /> : <MicOff size={17} />}
            <span className="hidden md:inline">
              {isMicOn ? (isListeningStt ? 'Listening' : 'Mic On') : 'Muted'}
            </span>
          </button>

          {/* Push-to-Record Gemini STT Button */}
          <button
            onClick={toggleVoiceClipStt}
            disabled={isTranscribing || isAiProcessing}
            className={`p-2.5 sm:px-3.5 sm:py-3 rounded-full sm:rounded-2xl transition-all flex items-center gap-2 text-xs font-bold border shrink-0 ${
              isRecordingClip
                ? 'bg-red-600 border-red-400 text-white'
                : 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25'
            }`}
            title="Tap to record voice clip and send via Gemini STT"
            aria-label="Record voice clip"
          >
            {isTranscribing ? (
              <Loader2 size={16} className="animate-spin" />
            ) : isRecordingClip ? (
              <Square size={15} fill="currentColor" />
            ) : (
              <Radio size={17} />
            )}
            <span className="hidden sm:inline">
              {isTranscribing ? 'STT...' : isRecordingClip ? 'Stop & Send' : 'Voice Clip'}
            </span>
          </button>

          {/* Stop Speaking / Toggle TTS */}
          {isSpeaking ? (
            <button
              onClick={stopAllAiSpeechAndAudio}
              className="p-2.5 sm:px-3.5 sm:py-3 bg-amber-500 text-black font-bold rounded-full sm:rounded-2xl text-xs flex items-center gap-1.5 shrink-0"
              title="Interrupt Tutor Speech"
            >
              <Square size={15} fill="currentColor" />
              <span className="hidden sm:inline">Interrupt</span>
            </button>
          ) : (
            <button
              onClick={() => {
                const next = !ttsEnabled;
                setTtsEnabled(next);
                if (!next) stopAllAiSpeechAndAudio();
              }}
              className={`p-2.5 sm:p-3 rounded-full sm:rounded-2xl border shrink-0 ${
                ttsEnabled
                  ? 'bg-zinc-900 border-white/12 text-cyan-300 hover:text-white'
                  : 'bg-zinc-900 border-red-500/40 text-red-400'
              }`}
              title={ttsEnabled ? 'Voice Replies On (TTS)' : 'Voice Replies Muted'}
              aria-label={ttsEnabled ? 'Mute voice replies' : 'Enable voice replies'}
            >
              {ttsEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
          )}

          {/* Camera Toggle */}
          <button
            onClick={toggleCamera}
            className={`p-2.5 sm:p-3 rounded-full sm:rounded-2xl border shrink-0 ${
              isCameraOn
                ? 'bg-zinc-900 border-white/12 text-zinc-200 hover:text-white'
                : 'bg-red-600 border-red-500 text-white'
            }`}
            title={isCameraOn ? 'Turn Off Camera' : 'Turn On Camera'}
            aria-label={isCameraOn ? 'Turn off camera' : 'Turn on camera'}
          >
            {isCameraOn ? <Video size={17} /> : <VideoOff size={17} />}
          </button>

          {/* Expressions Toggle (Phone/Tablet) */}
          <button
            onClick={() => {
              setIsSettingsOpen(false);
              setIsExpressionsOpen((v) => !v);
            }}
            className={`xl:hidden p-2.5 sm:p-3 rounded-full sm:rounded-2xl border shrink-0 ${
              isExpressionsOpen
                ? 'bg-[#00d1ff] border-[#00d1ff] text-black'
                : 'bg-zinc-900 border-white/12 text-zinc-200 hover:text-white'
            }`}
            title="Expressions & Blink"
            aria-label="Expressions and blink"
          >
            <Smile size={17} />
          </button>

          {/* Ask via Quick Text */}
          <button
            onClick={() => {
              triggerVibrate(15);
              setIsTextModalOpen(true);
            }}
            className="p-2.5 sm:p-3 bg-zinc-900 border border-white/12 text-zinc-200 hover:text-white rounded-full sm:rounded-2xl shrink-0"
            title="Send Text Question to Voice Stage"
            aria-label="Type question"
          >
            <MessageSquare size={17} />
          </button>

          {/* Reconnect (desktop/tablet) */}
          <button
            onClick={() => initLiveSession()}
            className="hidden sm:flex p-3 bg-zinc-900 border border-white/12 text-zinc-300 hover:text-cyan-400 rounded-2xl shrink-0"
            title="Reconnect Live Audio"
          >
            <RefreshCw size={16} />
          </button>

          <button
            onClick={handleEndSession}
            className="px-3.5 sm:px-5 py-2.5 sm:py-3 bg-white text-black font-black rounded-full sm:rounded-2xl uppercase tracking-wider text-[11px] sm:text-xs hover:bg-cyan-300 transition-colors shrink-0"
          >
            <span className="sm:hidden">End</span>
            <span className="hidden sm:inline">End Live</span>
          </button>
        </div>
      </div>

      {/* TEXT PROMPT MODAL */}
      {isTextModalOpen && (
        <div
          className="fixed inset-0 z-[300] bg-black/82 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setIsTextModalOpen(false)}
        >
          <div
            className="max-w-lg w-full bg-[#090e1a] p-5 sm:p-7 rounded-3xl border border-zinc-700 space-y-4 sm:space-y-5 relative shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <Sparkles size={19} className="text-[#00d1ff]" />
                <h3 className="text-base sm:text-lg font-black uppercase italic tracking-tight">
                  Ask {activeTutor.name} Live
                </h3>
              </div>
              <button
                onClick={() => setIsTextModalOpen(false)}
                className="p-2 text-zinc-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 font-medium">
              Type a question and {activeTutor.name} will reply aloud with live voice and expressions.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && textInput.trim()) {
                    handleSendPrompt(textInput);
                    setTextInput('');
                    setIsTextModalOpen(false);
                  }
                }}
                placeholder="Ask a concept or exam question..."
                className="flex-1 bg-zinc-900 border border-zinc-700 rounded-2xl px-4 py-3 text-[16px] sm:text-sm text-white placeholder-zinc-500 outline-none focus:border-[#00d1ff]"
                autoFocus
              />
              <button
                onClick={() => {
                  if (!textInput.trim()) return;
                  handleSendPrompt(textInput);
                  setTextInput('');
                  setIsTextModalOpen(false);
                }}
                disabled={!textInput.trim() || isAiProcessing}
                className="px-5 bg-[#00d1ff] text-black font-black rounded-2xl hover:bg-cyan-300 transition-all"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveTutor;
