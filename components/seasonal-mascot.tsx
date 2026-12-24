"use client";

import type { MascotAccessory, MascotLook } from "@/lib/seasons";

export type MascotMood = "idle" | "watching" | "hiding" | "happy" | "error";

function renderAccessory(accessory: MascotAccessory | null, accent: string) {
  switch (accessory) {
    case "santa-hat":
      return (
        <g>
          <path d="M40 34 C44 10, 74 8, 84 28 L42 36 Z" fill="#dc2626" />
          <rect x="37" y="31" width="46" height="9" rx="4.5" fill="#ffffff" />
          <circle cx="85" cy="27" r="5.5" fill="#ffffff" />
        </g>
      );
    case "party-hat":
      return (
        <g>
          <polygon points="60,6 44,34 76,34" fill={accent} />
          <line x1="51" y1="22" x2="69" y2="22" stroke="#facc15" strokeWidth="2.5" />
          <circle cx="60" cy="6" r="4.5" fill="#facc15" />
        </g>
      );
    case "heart-antennae":
      return (
        <g>
          <path d="M49 32 Q45 20 42 15" stroke={accent} strokeWidth="2.5" fill="none" />
          <path d="M71 32 Q75 20 78 15" stroke={accent} strokeWidth="2.5" fill="none" />
          <circle cx="42" cy="14" r="4.2" fill={accent} />
          <circle cx="78" cy="14" r="4.2" fill={accent} />
        </g>
      );
    case "bow":
      return (
        <g transform="translate(60, 29)">
          <path d="M0,0 L-12,-7 L-10,7 Z" fill={accent} />
          <path d="M0,0 L12,-7 L10,7 Z" fill={accent} />
          <circle cx="0" cy="0" r="3.5" fill="#fde047" />
        </g>
      );
    case "witch-hat":
      return (
        <g>
          <ellipse cx="60" cy="34" rx="28" ry="5.5" fill="#3b0764" />
          <polygon points="60,6 44,33 76,33" fill="#4c1d95" />
          <rect x="46" y="28" width="28" height="4" fill="#f97316" />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d="M38 35 C38 17, 82 17, 82 35 Z" fill={accent} />
          <rect x="36" y="31" width="48" height="8" rx="4" fill="#e0f2fe" />
          <circle cx="60" cy="16" r="5" fill="#ffffff" />
        </g>
      );
    case "flower":
      return (
        <g transform="translate(78, 31)">
          <circle cx="0" cy="-6" r="4" fill="#f472b6" />
          <circle cx="6" cy="-2" r="4" fill="#f472b6" />
          <circle cx="4" cy="5" r="4" fill="#f472b6" />
          <circle cx="-4" cy="5" r="4" fill="#f472b6" />
          <circle cx="-6" cy="-2" r="4" fill="#f472b6" />
          <circle cx="0" cy="0" r="3.5" fill="#fde047" />
        </g>
      );
    case "sunhat":
      return (
        <g>
          <ellipse cx="60" cy="33" rx="30" ry="5" fill="#fde047" />
          <path d="M44 32 C44 20, 76 20, 76 32 Z" fill="#facc15" />
          <rect x="44" y="28" width="32" height="3.5" fill={accent} />
        </g>
      );
    case "leaf":
      return (
        <g transform="translate(60, 27)">
          <path d="M0,4 C-8,-6 2,-14 10,-8 C12,0 4,6 0,4 Z" fill={accent} />
          <path d="M0,6 L0,0" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}

export function SeasonalMascot({
  look,
  mood,
  lookProgress,
}: {
  look: MascotLook;
  mood: MascotMood;
  lookProgress: number;
}) {
  const isHiding = mood === "hiding";
  const isHappy = mood === "happy";
  const isError = mood === "error";

  // Desplazamiento horizontal/vertical de las pupilas según lo que escribe el usuario
  const clamped = Math.max(0, Math.min(1, lookProgress));
  const pupilX = mood === "watching" ? (clamped - 0.5) * 6 : 0;
  const pupilY = mood === "watching" ? 2.5 : isError ? -1 : 0;

  return (
    <div
      aria-hidden="true"
      className="relative mx-auto -mt-2 mb-2 flex h-24 w-28 items-center justify-center select-none"
    >
      <svg
        viewBox="0 0 120 105"
        className={`h-full w-full drop-shadow-sm transition-transform duration-300 ${
          isHappy ? "-translate-y-1.5 scale-105" : isError ? "rotate-[-4deg]" : ""
        }`}
      >
        {/* Sombra suave bajo el personaje */}
        <ellipse cx="60" cy="98" rx="30" ry="4.5" fill="rgba(15, 23, 42, 0.12)" />

        {/* Cuerpo según forma */}
        {look.shape === "snowman" ? (
          <g>
            <circle cx="60" cy="76" r="22" fill={look.body} stroke={look.shade} strokeWidth="2" />
            <circle cx="60" cy="52" r="22" fill={look.body} stroke={look.shade} strokeWidth="2" />
            {/* Bufanda */}
            <rect x="42" y="69" width="36" height="7" rx="3.5" fill={look.accent} />
            <rect x="65" y="72" width="7" height="13" rx="3" fill={look.accent} />
          </g>
        ) : look.shape === "pumpkin" ? (
          <g>
            <ellipse cx="47" cy="63" rx="16" ry="26" fill={look.shade} />
            <ellipse cx="73" cy="63" rx="16" ry="26" fill={look.shade} />
            <ellipse cx="60" cy="63" rx="22" ry="28" fill={look.body} />
          </g>
        ) : (
          <g>
            <path
              d="M32 68 C32 42, 42 30, 60 30 C78 30, 88 42, 88 68 C88 86, 76 92, 60 92 C44 92, 32 86, 32 68 Z"
              fill={look.body}
              stroke={look.shade}
              strokeWidth="2"
            />
          </g>
        )}

        {/* Accesorio de temporada */}
        {renderAccessory(look.accessory, look.accent)}

        {/* Mejillas */}
        <ellipse cx="42" cy="60" rx="4.5" ry="2.8" fill={look.cheek} opacity="0.7" />
        <ellipse cx="78" cy="60" rx="4.5" ry="2.8" fill={look.cheek} opacity="0.7" />

        {/* Ojos */}
        {isHappy ? (
          <g stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M44 54 Q49 48 54 54" />
            <path d="M66 54 Q71 48 76 54" />
          </g>
        ) : (
          <g>
            <circle cx="49" cy="53" r="5.2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="71" cy="53" r="5.2" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
            <circle
              cx={49 + pupilX}
              cy={53 + pupilY}
              r="2.7"
              fill="#0f172a"
              className="transition-all duration-150"
            />
            <circle
              cx={71 + pupilX}
              cy={53 + pupilY}
              r="2.7"
              fill="#0f172a"
              className="transition-all duration-150"
            />
            <circle cx={48 + pupilX} cy={51.7 + pupilY} r="0.9" fill="#ffffff" />
            <circle cx={70 + pupilX} cy={51.7 + pupilY} r="0.9" fill="#ffffff" />
          </g>
        )}

        {/* Nariz de zanahoria si es muñeco de nieve */}
        {look.shape === "snowman" && (
          <polygon points="60,55 60,60 72,58" fill="#f97316" />
        )}

        {/* Boca */}
        {isHappy ? (
          <path
            d="M52 62 Q60 71 68 62"
            stroke="#1e293b"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
        ) : isError ? (
          <path
            d="M53 66 Q60 60 67 66"
            stroke="#1e293b"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <path
            d="M54 63 Q60 67 66 63"
            stroke="#1e293b"
            strokeWidth="2.3"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Manitas que suben a tapar los ojos al escribir contraseña */}
        <g
          className="transition-transform duration-300 ease-out"
          style={{
            transform: isHiding ? "translateY(-22px)" : "translateY(0px)",
          }}
        >
          <ellipse
            cx="44"
            cy="75"
            rx="8.5"
            ry="7"
            transform="rotate(-14 44 75)"
            fill={look.hands}
            stroke={look.shade}
            strokeWidth="1.5"
          />
          <ellipse
            cx="76"
            cy="75"
            rx="8.5"
            ry="7"
            transform="rotate(14 76 75)"
            fill={look.hands}
            stroke={look.shade}
            strokeWidth="1.5"
          />
        </g>
      </svg>
    </div>
  );
}
