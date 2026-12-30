import React from 'react';
import { AvatarLook } from '../types';
import { KoLookMeta, resolveKoLook } from '../constants/koLooks';

interface KoAvatarImageProps {
  look?: AvatarLook | KoLookMeta;
  variant?: 'avatar' | 'portrait' | 'alt';
  alt?: string;
  className?: string;
}

/**
 * Renders a precisely framed crop of the active Ko AI character illustration
 * using an SVG viewport so both single portraits and character sheets display cleanly.
 */
export const KoAvatarImage: React.FC<KoAvatarImageProps> = ({
  look,
  variant = 'avatar',
  alt = 'Ko AI',
  className = 'w-full h-full',
}) => {
  const meta: KoLookMeta =
    look && typeof look === 'object'
      ? look
      : resolveKoLook(typeof look === 'string' ? look : undefined);

  const viewBox =
    variant === 'portrait'
      ? meta.portraitViewBox
      : variant === 'alt'
      ? meta.altPortraitViewBox
      : meta.avatarViewBox;

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid slice"
      className={`block bg-white ${className}`}
      role="img"
      aria-label={alt}
    >
      <image
        href={meta.image}
        width={meta.naturalWidth}
        height={meta.naturalHeight}
        preserveAspectRatio="none"
      />
    </svg>
  );
};

export default KoAvatarImage;
