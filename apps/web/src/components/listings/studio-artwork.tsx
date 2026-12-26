'use client';

import React, { useId, useState } from 'react';

const STUDIO_BG: Record<string, [string, string]> = {
  'phones-tablets': ['#EFECE6', '#DFDAD0'],
  'computers-laptops': ['#EAECEF', '#D7DCE3'],
  'cameras-audio': ['#1E222B', '#12151C'],
  'home-appliances': ['#F1ECE4', '#E2D8CA'],
  'furniture-home': ['#E7EBE9', '#D5DDD9'],
  'books-study': ['#ECE8F0', '#DDD6E4'],
  'sports-outdoors': ['#E8ECEA', '#D6DED9'],
  'musical-instruments': ['#F2E8DC', '#E2CEB9'],
  'tools-hardware': ['#E9EAEC', '#D6D8DC'],
  'gaming-consoles': ['#1B1E26', '#11131A'],
};

export function StudioArtwork({
  categorySlug = 'computers-laptops',
  label = '',
}: {
  categorySlug?: string;
  label?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const [bg1, bg2] = STUDIO_BG[categorySlug] ?? ['#EFECE6', '#DFDAD0'];
  const isDark = categorySlug === 'cameras-audio' || categorySlug === 'gaming-consoles';
  const lineCol = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(14,15,18,0.05)';
  const txtCol = isDark ? 'rgba(255,255,255,0.48)' : 'rgba(14,15,18,0.45)';

  return (
    <svg
      viewBox="0 0 400 300"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={label || categorySlug}
      className="h-full w-full"
    >
      <defs>
        <linearGradient id={`${uid}_bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg1} />
          <stop offset="100%" stopColor={bg2} />
        </linearGradient>
        <pattern id={`${uid}_grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={lineCol} strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="400" height="300" fill={`url(#${uid}_bg)`} />
      <rect width="400" height="300" fill={`url(#${uid}_grid)`} />

      {categorySlug === 'cameras-audio' ? (
        <>
          <ellipse cx="200" cy="230" rx="115" ry="12" fill="rgba(0,0,0,0.45)" />
          <rect x="95" y="92" width="210" height="128" rx="16" fill="#2A2E38" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
          <rect x="122" y="78" width="46" height="16" rx="4" fill="#3E4452" />
          <rect x="242" y="80" width="34" height="13" rx="3" fill="#B58A3A" />
          <circle cx="200" cy="156" r="54" fill="#181A20" stroke="#4D5361" strokeWidth="3" />
          <circle cx="200" cy="156" r="36" fill="#0B0C0F" stroke="#4ECDC4" strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="278" cy="116" r="5" fill="#C84323" />
        </>
      ) : categorySlug === 'phones-tablets' ? (
        <>
          <ellipse cx="200" cy="245" rx="74" ry="12" fill="rgba(0,0,0,0.16)" />
          <rect x="148" y="48" width="104" height="190" rx="18" fill="#1D1F24" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <rect x="155" y="55" width="90" height="176" rx="13" fill="#2B2E36" />
          <rect x="184" y="61" width="32" height="7" rx="3.5" fill="#0B0C0E" />
          <line x1="166" y1="196" x2="218" y2="196" stroke="#C84323" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : categorySlug === 'furniture-home' ? (
        <>
          <ellipse cx="200" cy="232" rx="120" ry="11" fill="rgba(0,0,0,0.12)" />
          <path d="M145 78 H255 Q268 78 266 94 L256 154 H144 L134 94 Q132 78 145 78 Z" fill="#3B4248" stroke="#22262A" strokeWidth="1.5" />
          <rect x="136" y="156" width="128" height="22" rx="10" fill="#B58A3A" />
          <line x1="154" y1="178" x2="144" y2="230" stroke="#22262A" strokeWidth="7" strokeLinecap="round" />
          <line x1="246" y1="178" x2="256" y2="230" stroke="#22262A" strokeWidth="7" strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx="200" cy="222" rx="135" ry="12" fill="rgba(0,0,0,0.14)" />
          <rect x="92" y="64" width="216" height="136" rx="10" fill="#1C1F26" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          <rect x="100" y="72" width="200" height="118" rx="6" fill="#2B2F3A" />
          <path d="M68 202 H332 L322 216 Q318 220 310 220 H90 Q82 220 78 216 Z" fill="#C9CDD4" stroke="#8C939F" strokeWidth="1" />
          <rect x="174" y="202" width="52" height="4" rx="2" fill="#8C939F" />
        </>
      )}

      <text
        x="16"
        y="282"
        fontFamily="JetBrains Mono, monospace"
        fontSize="10"
        fontWeight="600"
        letterSpacing="1.2"
        fill={txtCol}
      >
        {(label || categorySlug).toUpperCase().slice(0, 26)}
      </text>
    </svg>
  );
}

export function ListingImageOrArt({
  url,
  alt,
  categorySlug,
}: {
  url?: string | null;
  alt: string;
  categorySlug?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return <StudioArtwork categorySlug={categorySlug} label={alt} />;
  }
  return (
    <img
      src={url}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-full w-full object-cover"
    />
  );
}
