
import React, { useMemo, useState, useEffect } from 'react';
import { AvatarConfig } from '../types';

interface KoCharacterProps {
  isSpeaking: boolean;
  isThinking?: boolean;
  config: AvatarConfig;
  gender?: 'male' | 'female';
}

const KoCharacter: React.FC<KoCharacterProps> = ({ 
  isSpeaking, 
  isThinking = false,
  config,
  gender = 'female'
}) => {
  const theme = config.environment;
  const [isBlinking, setIsBlinking] = useState(false);

  // Blinking logic
  useEffect(() => {
    let blinkInterval: any;
    const triggerBlink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 120);
      blinkInterval = setTimeout(triggerBlink, Math.random() * 4000 + 2500);
    };
    blinkInterval = setTimeout(triggerBlink, 3000);
    return () => clearTimeout(blinkInterval);
  }, []);

  const themeConfig = useMemo(() => {
    switch (theme) {
      case 'black-cosmos': 
        return { bg: 'transparent', skin: '#f8fafc', hair: '#020617', highlight: '#1d4ed8', accent: '#2563eb', blush: 'rgba(29, 78, 216, 0.1)' };
      case 'lovey-dovey':
        return { bg: '#1a0f14', skin: '#fff5f5', hair: '#4a044e', highlight: '#db2777', accent: '#ec4899', blush: 'rgba(244, 114, 182, 0.4)' };
      default: 
        // Deep Water Default
        return { bg: '#000814', skin: '#f0f9ff', hair: '#0c4a6e', highlight: '#1e3a8a', accent: '#1d4ed8', blush: 'rgba(30, 64, 175, 0.2)' };
    }
  }, [theme]);

  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-start overflow-hidden transition-all duration-1000 z-0 pt-24 lg:pt-36" 
         style={{ background: themeConfig.bg }}>
      
      {/* PERSISTENT AMBIENCE */}
      <div className="absolute inset-0 pointer-events-none opacity-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,_#1e3a8a,_transparent,_transparent)]" />
      </div>

      {/* CHARACTER CONTAINER */}
      <div className={`relative z-20 flex flex-col items-center justify-center transition-all duration-1000
        ${isThinking ? 'scale-105' : 'scale-100'} ${isSpeaking ? 'animate-presence-active' : 'animate-presence-calm'}`}>
        
        <div className="relative scale-[1.25] lg:scale-[1.5]">
          
          {/* HAIR SILHOUETTE */}
          <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-80 h-[420px] animate-silky-sway" style={{ transformOrigin: 'top center' }}>
             <svg width="320" height="420" viewBox="0 0 320 420" fill="none">
                {gender === 'female' ? (
                  <>
                    <path d="M160 5C100 5 40 40 30 140C20 280 40 380 70 400C120 430 200 430 250 400C280 380 300 280 290 140C280 40 220 5 160 5Z" fill={themeConfig.hair} />
                    <path d="M45 140Q15 250 45 360L90 410" stroke={themeConfig.hair} strokeWidth="18" strokeLinecap="round" />
                    <path d="M275 140Q305 250 275 360L230 410" stroke={themeConfig.hair} strokeWidth="18" strokeLinecap="round" />
                  </>
                ) : (
                  <>
                    <path d="M160 10C110 10 60 40 50 100C40 180 80 200 110 200C110 200 210 200 210 200C240 200 280 180 270 100C260 40 210 10 160 10Z" fill={themeConfig.hair} />
                    <path d="M110 190Q90 190 85 160" stroke={themeConfig.hair} strokeWidth="12" strokeLinecap="round" />
                    <path d="M210 190Q230 190 235 160" stroke={themeConfig.hair} strokeWidth="12" strokeLinecap="round" />
                  </>
                )}
             </svg>
          </div>

          {/* UNIFORM COLLAR */}
          <div className="absolute top-[165px] left-1/2 -translate-x-1/2 z-0">
             <svg width="220" height="120" viewBox="0 0 220 120">
                <path d="M30 120C30 70 65 55 110 55C155 55 190 70 190 120H30Z" fill="#000a20" stroke="#1e3a8a" strokeWidth="1" />
                {gender === 'female' ? (
                  <path d="M95 55L110 78L125 55H95Z" fill="#ffffff" />
                ) : (
                  <rect x="106" y="55" width="8" height="40" fill="#111" />
                )}
                <circle cx="110" cy="98" r="1.5" fill={themeConfig.accent} className="animate-pulse" />
             </svg>
          </div>

          {/* FACE STRUCTURE */}
          <div className="relative w-40 h-52 rounded-[5rem] shadow-2xl border border-blue-900/20 overflow-hidden flex flex-col items-center pt-16 transition-all"
               style={{ background: themeConfig.skin }}>
            
            {/* BLUSH */}
            <div className={`absolute top-[112px] w-full flex justify-between px-10 transition-all duration-1000 ${isSpeaking ? 'opacity-100 scale-110' : 'opacity-40 scale-100'}`}>
               <div className="w-11 h-4 rounded-full blur-[10px] transition-all duration-300" style={{ background: themeConfig.blush }} />
               <div className="w-11 h-4 rounded-full blur-[10px] transition-all duration-300" style={{ background: themeConfig.blush }} />
            </div>

            {/* EYES */}
            <div className="flex justify-center gap-7 mb-4 relative z-10">
              {[0, 1].map((i) => (
                <div key={i} className="relative w-11 h-14">
                  {gender === 'female' && (
                    <div className="absolute -top-1.5 left-0 right-0 flex justify-center gap-0.5 opacity-80">
                       <div className="w-4 h-1.5 bg-zinc-950 rounded-full rotate-[15deg]" />
                       <div className="w-5 h-1.8 bg-zinc-950 rounded-full" />
                       <div className="w-4 h-1.5 bg-zinc-950 rounded-full -rotate-[15deg]" />
                    </div>
                  )}

                  <div className={`w-full h-full bg-white rounded-full border border-black/5 overflow-hidden transition-all duration-150 ${isBlinking ? 'scale-y-0' : 'scale-y-100'}`}>
                    <div className="absolute inset-0 flex items-center justify-center">
                       <div className="w-9 h-12 rounded-full relative bg-[#00081a]" style={{ boxShadow: `inset 0 0 15px ${themeConfig.accent}44` }}>
                          <div className="absolute top-1.5 right-1.5 w-3 h-3 bg-white rounded-full opacity-80 shadow-md" />
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-7 bg-black rounded-full" />
                       </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* MOUTH */}
            <div className="relative h-10 flex items-center justify-center">
              {isSpeaking ? (
                <div className="flex items-center justify-center gap-0.5">
                   <div className="w-6 h-3 bg-zinc-950/20 border border-zinc-950/50 rounded-full animate-lip-sync" />
                </div>
              ) : (
                <svg width="32" height="10" viewBox="0 0 36 12" fill="none" className="opacity-40">
                  <path d="M11 4C14 6 22 6 25 4" stroke="#121212" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              )}
            </div>
          </div>

          {/* HAIR BANGS */}
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-48 h-28 flex justify-center gap-1 pointer-events-none">
             {[1,2,3].map(h => (
               <div key={h} className={`w-14 rounded-b-[4rem] relative overflow-hidden animate-hair-sway ${gender === 'male' ? 'h-14' : 'h-22'}`} 
                    style={{ 
                      background: themeConfig.hair, 
                      animationDelay: `${h * 0.5}s`,
                      marginTop: gender === 'female' ? (h !== 2 ? '12px' : '0px') : '0px',
                      transform: h === 1 ? 'rotate(-2deg)' : h === 3 ? 'rotate(2deg)' : 'none',
                      zIndex: h === 2 ? 20 : 10
                    }}>
                    <div className="absolute bottom-0 left-0 right-0 h-1/4 opacity-10" 
                         style={{ background: `linear-gradient(to top, ${themeConfig.highlight}, transparent)` }} />
               </div>
             ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes presence-calm {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-4px) rotate(0.1deg); }
        }
        @keyframes presence-active {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-2px) scale(1.002); }
        }
        @keyframes lip-sync {
          0%, 100% { height: 1.2px; width: 20px; border-radius: 1rem; }
          25% { height: 10px; width: 14px; border-radius: 50%; }
          50% { height: 5px; width: 18px; border-radius: 40%; }
          75% { height: 8px; width: 16px; border-radius: 50%; }
        }
        @keyframes silky-sway {
          0%, 100% { transform: rotate(-0.1deg) translateX(-50%); }
          50% { transform: rotate(0.1deg) translateX(-50%); }
        }
        @keyframes hair-sway {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(1.02); }
        }
        .animate-presence-calm { animation: presence-calm 10s ease-in-out infinite; }
        .animate-presence-active { animation: presence-active 5s ease-in-out infinite; }
        .animate-lip-sync { animation: lip-sync 0.2s linear infinite; }
        .animate-silky-sway { transform-origin: top center; animation: silky-sway 8s ease-in-out infinite; }
        .animate-hair-sway { animation: hair-sway 6s ease-in-out infinite; }
      `}</style>
    </div>
  );
};

export default KoCharacter;
