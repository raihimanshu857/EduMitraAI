import { useId } from 'react';
import type { ArtVariant, SkillPoint } from './types';

function Book({
  offset,
  angle,
  palette,
  mark = false,
}: {
  offset: number;
  angle: number;
  palette: string;
  mark?: boolean;
}) {
  return (
    <g transform={`translate(322 ${offset}) rotate(${angle})`}>
      <path d="M-160 -28 -25 -95 161 -12 28 64Z" fill="#342552" transform="translate(0 20)" />
      <path d="M-160 -28 28 53 161 -12 161 11 28 79 -160 -5Z" fill={palette} />
      <path d="M-153 -26 28 52 155 -10 155 6 28 70 -153 -9Z" fill="#e5dcff" />
      <path d="M28 52 155 -10 155 6 28 70Z" fill="#b5a6d4" />
      {Array.from({ length: 4 }, (_, i) => (
        <path
          key={i}
          d={`M-151 ${-23 + i * 4} 28 ${56 + i * 3} 154 ${-6 + i * 3}`}
          fill="none"
          stroke="#746786"
          opacity=".42"
          strokeWidth=".8"
        />
      ))}
      <path
        d="M-161 -31 -25 -101 162 -16 28 54Z"
        fill={palette}
        stroke="#e0c8ff"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M-160 -30 28 53 162 -16 162 -10 28 60 -160 -22Z" fill={palette} />
      <path
        d="M-160 -29 28 54 162 -15"
        fill="none"
        stroke="#efddff"
        opacity=".7"
        strokeWidth="1.2"
      />
      <path
        d="M-146 -30 -25 -91 148 -15 28 45Z"
        fill="none"
        stroke="#e8d2ff"
        opacity=".75"
        strokeWidth=".9"
      />
      <path d="M-135 -43 48 39" fill="none" stroke="#392549" opacity=".36" strokeWidth="1.5" />
      {mark && (
        <g>
          <g transform="matrix(1 .44 -1 .5 0 -21)" fill="none" stroke="#f2e1ff">
            <rect x="-21" y="-21" width="42" height="42" rx="4" strokeWidth="1.15" />
            <path d="M0 -15 4 -4 15 0 4 4 0 15 -4 4 -15 0 -4 -4Z" fill="#f4e5ff" />
          </g>
          <path d="M64 34 84 24 84 47 74 46 65 58Z" fill="#4ff5ce" />
          <path d="M64 34 84 24 84 28 64 38Z" fill="#a9ffe8" />
        </g>
      )}
    </g>
  );
}

const nodes = [
  [137, 237],
  [202, 143],
  [378, 100],
  [495, 167],
  [516, 308],
  [388, 373],
  [190, 338],
] as const;

export default function ArtPoster({
  variant,
  skills,
  selected,
}: {
  variant: ArtVariant;
  skills: SkillPoint[];
  selected: number;
}) {
  const id = useId().replace(/:/g, '');
  const fill = (key: string) => `url(#${id}-${key})`;
  return (
    <svg
      className="learning-art__poster"
      viewBox="0 0 640 460"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={id + '-halo'}>
          <stop stopColor="#7d53cf" stopOpacity=".3" />
          <stop offset="1" stopColor="#6957b7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + '-lilac'} x2=".8" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#ead6ff" />
          <stop offset=".47" stopColor="#bb94ed" />
          <stop offset="1" stopColor="#8765ca" />
        </linearGradient>
        <linearGradient id={id + '-grape'} x2="1" y2="1">
          <stop stopColor="#bb93ef" />
          <stop offset="1" stopColor="#7150a5" />
        </linearGradient>
        <linearGradient id={id + '-mint'} x2="1" y2="1">
          <stop stopColor="#bcffe8" />
          <stop offset=".5" stopColor="#55dbcb" />
          <stop offset="1" stopColor="#209fba" />
        </linearGradient>
        <radialGradient id={id + '-orb'} cx="30%" cy="20%" r="90%">
          <stop stopColor="#ebdbff" />
          <stop offset=".4" stopColor="#bc90ef" />
          <stop offset="1" stopColor="#513777" />
        </radialGradient>
      </defs>
      <ellipse cx="322" cy="235" rx="302" ry="211" fill={fill('halo')} />
      <g fill="none" strokeWidth="1">
        <ellipse
          cx="322"
          cy="238"
          rx="239"
          ry="86"
          transform="rotate(-22 322 238)"
          stroke="#af92e0"
          opacity=".42"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="322"
          cy="235"
          rx="222"
          ry="107"
          transform="rotate(20 322 235)"
          stroke="#9c80d6"
          opacity=".48"
        />
        <ellipse
          cx="324"
          cy="238"
          rx="196"
          ry="137"
          transform="rotate(-32 324 238)"
          stroke="#68d7d7"
          opacity=".16"
        />
      </g>
      {nodes.map(([x, y], i) => (
        <g key={x}>
          <circle
            cx={x}
            cy={y}
            r={i % 3 === 0 ? 9 : 5.5}
            fill={i % 3 === 0 ? fill('mint') : fill('orb')}
          />
          {i % 3 === 0 && (
            <circle cx={x} cy={y} r="14" fill="none" stroke="#74e4da" opacity=".27" />
          )}
        </g>
      ))}
      {variant === 'hero' && (
        <g>
          <Book offset={301} angle={-5} palette={fill('grape')} />
          <Book offset={253} angle={4} palette={fill('lilac')} />
          <Book offset={196} angle={-2} palette={fill('lilac')} mark />
        </g>
      )}
      {variant === 'achievement' && (
        <g transform="translate(320 212)">
          <path
            d="M-69 42 -90 143 -53 121 -28 153 5 52M65 42 90 143 53 121 27 153 -5 52"
            fill={fill('grape')}
          />
          <path
            d="M0 -105 77 -59 85 37 0 90 -85 37 -77 -59Z"
            fill={fill('lilac')}
            stroke="#f7dfff"
            strokeWidth="3"
          />
          <path
            d="M0 -85 60 -49 67 27 0 70 -67 27 -60 -49Z"
            fill="none"
            stroke="#fff1ff"
            strokeWidth="2"
          />
          <path
            d="M0 -58 13 -23 49 -15 21 10 26 47 0 29 -30 46 -22 9 -48 -15 -14 -23Z"
            fill={fill('mint')}
          />
        </g>
      )}
      {variant === 'tutor' && (
        <g transform="translate(321 229)">
          <circle r="80" fill={fill('orb')} />
          <ellipse
            rx="118"
            ry="35"
            transform="rotate(-22)"
            fill="none"
            stroke="#8bf4dd"
            strokeWidth="5"
          />
          <path d="m0 -43 11 31 32 12 -31 12 -12 33 -12 -33 -31 -12 31 -12Z" fill="#faf2ff" />
        </g>
      )}
      {variant === 'certificate' && (
        <g transform="translate(322 224) rotate(-8)">
          <rect x="-118" y="-78" width="236" height="167" rx="9" fill="#665082" />
          <rect x="-118" y="-85" width="236" height="167" rx="9" fill={fill('lilac')} />
          <rect
            x="-106"
            y="-73"
            width="212"
            height="143"
            rx="5"
            fill="none"
            stroke="#fff1ff"
            strokeWidth="2"
          />
          <path
            d="M-74 -38H49M-74 -18H76M-74 2H30M-74 35H-25"
            fill="none"
            stroke="#70528e"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d="m47 40 -7 55 21 -13 16 13 4 -51Z" fill="#886ba7" />
          <circle cx="64" cy="35" r="26" fill={fill('mint')} />
          <path d="m52 35 8 8 16 -19" fill="none" stroke="#256c70" strokeWidth="3" />
        </g>
      )}
      {variant === 'skills' && (
        <g>
          {Array.from({ length: Math.min(8, skills.length || 6) }, (_, i) => {
            const angle = (i * 2 * Math.PI) / Math.min(8, skills.length || 6) - Math.PI / 2;
            const x = 320 + Math.cos(angle) * 122,
              y = 226 + Math.sin(angle) * 100;
            return (
              <g key={i}>
                {skills.length > 0 && selected === i && (
                  <circle cx={x} cy={y} r="26" fill="none" stroke="#a4f5e1" strokeWidth="2" />
                )}
                <path d={`M320 226 L${x} ${y}`} stroke="#b39de5" strokeWidth="2" />
                <circle
                  cx={x}
                  cy={y}
                  r={8 + Math.max(0, Math.min(100, skills[i]?.score ?? 50)) * 0.12}
                  fill={i % 2 === 0 ? fill('mint') : fill('orb')}
                />
              </g>
            );
          })}
          <circle cx="320" cy="226" r="34" fill={fill('orb')} />
          <circle cx="320" cy="226" r="44" fill="none" stroke="#c6a1fd" opacity=".58" />
        </g>
      )}
      <g fill="#d4c2fa">
        <path d="m450 90 2 7 6 2 -6 2 -2 7 -2 -7 -6 -2 6 -2Z" />
        <path d="m181 303 1.5 5 5 1.5 -5 1.5 -1.5 5 -1.5 -5 -5 -1.5 5 -1.5Z" />
      </g>
    </svg>
  );
}
