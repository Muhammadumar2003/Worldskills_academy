import { useEffect, useState } from 'react';
import { Layers, ShieldCheck, Box, Award } from 'lucide-react';

interface CourseCoverArtProps {
  src: string;
  alt: string;
  skillCode: string;
  className?: string;
}

export function CourseCoverArt({ src, alt, skillCode, className = '' }: CourseCoverArtProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const isSvgPreset = src.startsWith('svg:') || imgFailed || !src;

  if (!isSvgPreset) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (src === 'svg:3d-game-art') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#141E46] via-[#1E2B6B] to-[#312E81] text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 320 180" className="h-full w-full" fill="none">
          <defs>
            <pattern id="grid-3d" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="320" height="180" fill="url(#grid-3d)" />
          <polygon
            points="160,32 222,68 222,126 160,162 98,126 98,68"
            fill="rgba(99, 102, 241, 0.22)"
            stroke="#818CF8"
            strokeWidth="2"
          />
          <polyline points="98,68 160,104 222,68" stroke="#A5B4FC" strokeWidth="1.75" />
          <line x1="160" y1="104" x2="160" y2="162" stroke="#A5B4FC" strokeWidth="1.75" />
          <circle cx="160" cy="104" r="4" fill="#FFFFFF" />
          <circle cx="160" cy="32" r="3" fill="#C7D2FE" />
          <circle cx="222" cy="68" r="3" fill="#C7D2FE" />
          <circle cx="98" cy="68" r="3" fill="#C7D2FE" />
        </svg>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-mono text-indigo-200">
          <Box className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{skillCode}</span>
        </div>
      </div>
    );
  }

  if (src === 'svg:cyber-security') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B1026] via-[#0F172A] to-[#1E293B] text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 320 180" className="h-full w-full" fill="none">
          <circle cx="160" cy="90" r="64" stroke="rgba(99, 102, 241, 0.24)" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="160" cy="90" r="44" stroke="rgba(129, 140, 248, 0.45)" strokeWidth="1.5" />
          <path
            d="M160 44 L198 59 V91 C198 115 181 134 160 142 C139 134 122 115 122 91 V59 L160 44 Z"
            fill="rgba(88, 86, 214, 0.25)"
            stroke="#818CF8"
            strokeWidth="2"
          />
          <path d="M147 92 L156 101 L175 80" stroke="#E0E7FF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="36" y1="90" x2="96" y2="90" stroke="rgba(129, 140, 248, 0.3)" strokeWidth="1.25" />
          <line x1="224" y1="90" x2="284" y2="90" stroke="rgba(129, 140, 248, 0.3)" strokeWidth="1.25" />
        </svg>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-mono text-indigo-200">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{skillCode}</span>
        </div>
      </div>
    );
  }

  if (src === 'svg:hospitality') {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#141E46] via-[#1E293B] to-[#334155] text-white ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 320 180" className="h-full w-full" fill="none">
          <rect x="64" y="42" width="192" height="106" rx="8" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
          <path d="M120 120 H200" stroke="#A5B4FC" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M128 120 C128 96 142 82 160 82 C178 82 192 96 192 120" fill="rgba(99, 102, 241, 0.25)" stroke="#818CF8" strokeWidth="2" />
          <circle cx="160" cy="76" r="5" fill="#E0E7FF" />
          <line x1="88" y1="62" x2="132" y2="62" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeLinecap="round" />
          <line x1="188" y1="62" x2="232" y2="62" stroke="rgba(255,255,255,0.22)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-mono text-indigo-200">
          <Award className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{skillCode}</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#0B1026] via-[#141E46] to-[#3730A3] text-white ${className}`}
      role="img"
      aria-label={alt}
    >
      <svg viewBox="0 0 320 180" className="h-full w-full" fill="none">
        <defs>
          <pattern id="grid-default" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="320" height="180" fill="url(#grid-default)" />
        <rect x="116" y="46" width="88" height="88" rx="14" fill="rgba(99, 102, 241, 0.22)" stroke="#818CF8" strokeWidth="2" />
        <path d="M140 90 L154 104 L182 74" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="absolute bottom-3 left-3 flex items-center gap-1.5 text-xs font-mono text-indigo-200">
        <Layers className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{skillCode}</span>
      </div>
    </div>
  );
}
