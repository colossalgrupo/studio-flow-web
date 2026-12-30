import { useId } from "react";
import { cn } from "@/lib/utils";
import s from "./mascote.module.css";

const TINTA = "#0d3b22";
const PELE = "#1f9e4b";

/**
 * Folhinha, a mascote da Studio Schedulle: uma das folhas do logo com rosto,
 * no mesmo traço plano das ilustrações do onboarding do app.
 */
export function Mascote({
  className,
  comCenario = true,
  triste = false,
}: {
  className?: string;
  comCenario?: boolean;
  /** Para quando algo dá errado: sem pulo, sobrancelhas caídas e uma gota de preocupação. */
  triste?: boolean;
}) {
  const gradiente = useId();
  return (
    <svg
      viewBox={comCenario ? "0 0 280 230" : "66 24 148 196"}
      className={cn(s.svg, className)}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradiente} x1="0.75" y1="0" x2="0.25" y2="1">
          <stop offset="0" stopColor="#4fe37c" />
          <stop offset="0.6" stopColor="#1fae4f" />
          <stop offset="1" stopColor="#0f8a3c" />
        </linearGradient>
      </defs>

      {comCenario && triste && (
        <g>
          <ellipse cx="140" cy="118" rx="126" ry="92" fill="#e5a445" opacity="0.14" />

          {/* aviso */}
          <g className={s.flutua}>
            <path d="M48 62 76 112H20Z" fill="#e5a445" stroke={TINTA} strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M48 80v14" stroke={TINTA} strokeWidth="5" strokeLinecap="round" />
            <circle cx="48" cy="103" r="3" fill={TINTA} />
          </g>

          {/* tomada solta */}
          <g className={s.flutua} style={{ animationDelay: "-1.6s" }} stroke={TINTA} strokeWidth="2.5" strokeLinecap="round">
            <path d="M280 150c-12 0-14 14-26 14" fill="none" strokeWidth="5" />
            <rect x="232" y="151" width="24" height="26" rx="7" fill="#eafaf0" />
            <path d="M232 158h-10M232 170h-10" strokeWidth="4" />
          </g>
        </g>
      )}

      {comCenario && !triste && (
        <g>
          <ellipse cx="140" cy="118" rx="126" ry="92" fill="#8fd6a8" opacity="0.18" />

          {/* calendário com os dias sendo marcados */}
          <g className={s.flutua}>
            <g transform="translate(16 62) rotate(-7)">
              <rect width="62" height="62" rx="9" fill="#eafaf0" stroke={TINTA} strokeWidth="2.5" />
              <path d="M0 18V9a9 9 0 0 1 9-9h44a9 9 0 0 1 9 9v9Z" fill="#0a7a33" stroke={TINTA} strokeWidth="2.5" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect
                  key={i}
                  className={s.dia}
                  style={{ animationDelay: `${i * 0.3}s` }}
                  x={8 + (i % 3) * 17}
                  y={25 + Math.floor(i / 3) * 16}
                  width="12"
                  height="11"
                  rx="2.5"
                />
              ))}
            </g>
          </g>

          {/* relógio */}
          <g className={s.flutua} style={{ animationDelay: "-1.1s" }}>
            <circle cx="236" cy="70" r="27" fill="#eafaf0" stroke="#0a7a33" strokeWidth="6" />
            <circle cx="236" cy="70" r="30" fill="none" stroke={TINTA} strokeWidth="2" />
            <path className={s.ponteiroHora} d="M236 70h11" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />
            <path className={s.ponteiroMinuto} d="M236 70V52" stroke={TINTA} strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="236" cy="70" r="3" fill="#e5a445" />
          </g>

          {/* selo de confirmado */}
          <g className={s.flutua} style={{ animationDelay: "-2s" }}>
            <circle cx="232" cy="162" r="18" fill="#e5a445" stroke={TINTA} strokeWidth="2.5" />
            <path
              className={s.check}
              d="m223 162 6 6 12-13"
              fill="none"
              stroke="#fff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength="1"
            />
          </g>
        </g>
      )}

      <ellipse className={s.sombra} cx="140" cy="209" rx="44" ry="7" fill="#0a7a33" opacity="0.22" />

      <g className={triste ? s.balanco : s.pulo}>
        {/* pernas e tênis */}
        <path d="M124 170v30M156 170v30" stroke={TINTA} strokeWidth="9" strokeLinecap="round" />
        <path d="M128 197c-12-2-22 2-22 8 0 4 3 5 8 5h15c5 0 4-11-1-13ZM152 197c12-2 22 2 22 8 0 4-3 5-8 5h-15c-5 0-4-11 1-13Z" fill="#e5a445" stroke={TINTA} strokeWidth="2.5" strokeLinejoin="round" />

        {/* braço com o pente */}
        <path d="M99 128c-14 2-22 10-22 22" fill="none" stroke={TINTA} strokeWidth="7" strokeLinecap="round" />
        <g transform="rotate(-18 76 150)">
          <rect x="64" y="134" width="9" height="34" rx="3" fill="#e5a445" stroke={TINTA} strokeWidth="2" />
          <path d="M64 139h-8M64 145h-8M64 151h-8M64 157h-8M64 163h-8" stroke={TINTA} strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <circle cx="77" cy="151" r="7" fill={PELE} stroke={TINTA} strokeWidth="2.5" />

        {/* braço acenando */}
        {triste ? (
          <g>
            <path d="M181 128c14 2 22 10 22 22" fill="none" stroke={TINTA} strokeWidth="7" strokeLinecap="round" />
            <circle cx="203" cy="151" r="8" fill={PELE} stroke={TINTA} strokeWidth="2.5" />
          </g>
        ) : (
          <g className={s.aceno}>
            <path d="M180 124c16-1 24-12 24-28" fill="none" stroke={TINTA} strokeWidth="7" strokeLinecap="round" />
            <circle cx="204" cy="94" r="9" fill={PELE} stroke={TINTA} strokeWidth="2.5" />
          </g>
        )}

        {/* corpo: folha */}
        <path
          d="M168 36c24 32 32 70 20 101-9 24-27 39-50 39-31 0-52-23-50-54 3-46 40-77 80-86Z"
          fill={`url(#${gradiente})`}
          stroke={TINTA}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M166 45c-3 19-10 33-22 45M157 66l-17-2M157 66l15 13" fill="none" stroke="#0a6b2e" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />

        {/* brotinho */}
        <g className={triste ? undefined : s.broto} transform={triste ? "rotate(55 168 37)" : undefined}>
          <path d="M168 37c-1-13 9-22 24-20-1 14-10 22-24 20Z" fill="#8fe3a9" stroke={TINTA} strokeWidth="2.5" strokeLinejoin="round" />
        </g>

        {/* rosto */}
        <g className={s.olhos}>
          <ellipse cx="121" cy="117" rx="7" ry="9" fill={TINTA} />
          <ellipse cx="157" cy="117" rx="7" ry="9" fill={TINTA} />
          <circle cx="124" cy="113" r="2.6" fill="#fff" />
          <circle cx="160" cy="113" r="2.6" fill="#fff" />
        </g>
        <ellipse cx="107" cy="133" rx="8" ry="5" fill="#f08a6b" opacity="0.6" />
        <ellipse cx="171" cy="133" rx="8" ry="5" fill="#f08a6b" opacity="0.6" />
        {triste ? (
          <>
            <path d="M111 104l17-7M167 104l-17-7" stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />
            <path d="M127 143c6-10 18-10 24 0" fill="none" stroke={TINTA} strokeWidth="4" strokeLinecap="round" />
            <path className={s.gota} d="M185 80c6 9 8 12 8 16a8 8 0 0 1-16 0c0-4 2-7 8-16Z" fill="#bfe6ff" stroke={TINTA} strokeWidth="2.5" />
          </>
        ) : (
          <>
            <path d="M128 134c2 15 20 15 22 0Z" fill={TINTA} stroke={TINTA} strokeWidth="3" strokeLinejoin="round" />
            <path d="M133 142c4-3 8-3 12 0-3 4-9 4-12 0Z" fill="#f08a6b" />
          </>
        )}
      </g>
    </svg>
  );
}
