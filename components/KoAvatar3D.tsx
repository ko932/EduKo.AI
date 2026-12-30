import React from 'react';
import TutorAvatar3D, { AvatarExpression } from './three/TutorAvatar3D';
import { AvatarConfig } from '../types';

interface KoAvatar3DProps {
  tutorId?: string;
  isSpeaking?: boolean;
  isThinking?: boolean;
  isListening?: boolean;
  audioLevel?: number;
  expression?: AvatarExpression;
  blinkTrigger?: number;
  avatarConfig?: AvatarConfig;
  compact?: boolean;
  className?: string;
}

const KoAvatar3D: React.FC<KoAvatar3DProps> = (props) => {
  return <TutorAvatar3D {...props} />;
};

export default KoAvatar3D;
