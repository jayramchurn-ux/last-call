import { useId } from 'react';
import { VIBES } from './data/vibes';
import type { VibeKey } from './types';

/** A round beer mat: the venue's scene in the middle, its name printed around the rim. */
export function Mat({ vibe, name, sub, size, className }: { vibe: VibeKey; name: string; sub?: string; size?: number; className?: string }) {
  const v = VIBES[vibe];
  const id = useId().replace(/:/g, '');
  const top = (name || 'Last Orders').toUpperCase();
  const fs = top.length > 22 ? 11 : top.length > 14 ? 13 : 15;
  return (
    <svg className={className ?? 'mat'} viewBox="0 0 240 240" width={size} height={size} role="img" aria-label={`${name || 'Venue'} beer mat`}>
      <defs>
        <clipPath id={`c${id}`}><circle cx="120" cy="120" r="84" /></clipPath>
        <path id={`t${id}`} d="M28 120a92 92 0 0 1 184 0" />
        <path id={`b${id}`} d="M16 120a104 104 0 0 0 208 0" />
      </defs>
      <circle cx="120" cy="120" r="116" fill={v.accent} />
      <circle cx="120" cy="120" r="108" fill="none" stroke={v.ink} strokeWidth="2" strokeDasharray="2 6" opacity=".5" />
      <circle cx="120" cy="120" r="86" fill={v.bg} />
      <g clipPath={`url(#c${id})`}>
        <g transform="translate(20 20)" dangerouslySetInnerHTML={{ __html: v.scene }} />
      </g>
      <circle cx="120" cy="120" r="86" fill="none" stroke={v.ink} strokeWidth="3" />
      <text fontFamily="'Alfa Slab One', serif" fontSize={fs} fill={v.ink} letterSpacing="1.5">
        <textPath href={`#t${id}`} startOffset="50%" textAnchor="middle">{top}</textPath>
      </text>
      {sub && (
        <text fontFamily="Archivo, sans-serif" fontWeight="800" fontSize="10.5" fill={v.ink} letterSpacing="1">
          <textPath href={`#b${id}`} startOffset="50%" textAnchor="middle">{sub.toUpperCase()}</textPath>
        </text>
      )}
    </svg>
  );
}
