import { useEffect, useState } from 'react';

// Avatar modular por capas. Cada capa busca su render en /avatar/:
//   body-00.png … body-20.png      (cuerpo, según progreso de peso)
//   gear-1.png  … gear-6.png       (equipo, según XP de trabajo)
//   spirit-01.png … spirit-10.png  (espíritu, según XP de oración)
//   acc-<key>.png                  (accesorios de misiones del día)
//
// Los renders son opcionales y personales: el repo no incluye ninguno. Para
// usarlos, dejá los PNG en frontend/public/avatar/ y regenerá el índice con
// `npm run avatar:manifest` (ver ASSET_MAP.md). Sin renders, se dibuja un
// héroe SVG neutro que igual evoluciona con el progreso.

const pad2 = (n) => String(n).padStart(2, '0');

// Se pide una sola vez por sesión; si el archivo no existe, placeholder.
let manifestPromise = null;
function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('/avatar/manifest.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);
  }
  return manifestPromise;
}

// Tier disponible más alto que no se pase del pedido (body-02 → body-01 → …).
function pickTier(available, wanted) {
  const tiers = (available || []).filter((tier) => Number.isInteger(tier) && tier <= wanted);
  return tiers.length ? Math.max(...tiers) : null;
}

// Colores de ropa por tier de equipo: harapos → lino → cuero → cuero
// reforzado → acero → oro celestial.
const GEAR_COLORS = ['#7a6a55', '#a89a80', '#8a6844', '#6e552f', '#8f9dad', '#e3bd4f'];
const GEAR_DARK = ['#5d5142', '#8a7d66', '#6d5236', '#54401f', '#6f7d8d', '#c19a2b'];

function PlaceholderHero({ body, spirit, gear }) {
  const belly = 40 - body * 0.7; // 40 (tier 0) → 26 (tier 20)
  const shoulder = 29 + body * 0.55; // hombros más anchos al progresar
  const cloth = GEAR_COLORS[Math.max(0, gear - 1)];
  const dark = GEAR_DARK[Math.max(0, gear - 1)];
  const auraOpacity = spirit >= 3 ? 0.12 + spirit * 0.05 : 0;
  const skin = '#e0b48f';
  const cx = 110;

  return (
    <svg className="avatar-layer" viewBox="0 0 220 290" role="img" aria-label="Avatar del héroe">
      <defs>
        <radialGradient id="aura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffd75e" stopOpacity="0.9" />
          <stop offset="70%" stopColor="#ffd75e" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#ffd75e" stopOpacity="0" />
        </radialGradient>
      </defs>

      {auraOpacity > 0 && <circle cx={cx} cy="150" r="120" fill="url(#aura)" opacity={auraOpacity} />}

      {/* alas: nacientes (7-8) y celestiales (9-10) */}
      {spirit >= 7 && (
        <g fill="#fff" opacity={spirit >= 9 ? 0.95 : 0.7} stroke="#e8d9a0" strokeWidth="1">
          <path d={spirit >= 9
            ? `M${cx - 38} 100 C 30 60, 8 120, 30 190 C 45 160, 60 135, ${cx - 34} 130 Z`
            : `M${cx - 36} 105 C 60 85, 48 125, 58 165 C 70 140, 80 125, ${cx - 32} 125 Z`} />
          <path d={spirit >= 9
            ? `M${cx + 38} 100 C 190 60, 212 120, 190 190 C 175 160, 160 135, ${cx + 34} 130 Z`
            : `M${cx + 36} 105 C 160 85, 172 125, 162 165 C 150 140, 140 125, ${cx + 32} 125 Z`} />
        </g>
      )}

      {/* aureola */}
      {spirit >= 4 && (
        <ellipse cx={cx} cy="24" rx="22" ry="6" fill="none" stroke="#ffd75e" strokeWidth={spirit >= 10 ? 4 : 2.5} opacity="0.9" />
      )}

      {/* sombra en el piso */}
      <ellipse cx={cx} cy="252" rx="42" ry="6" fill="#000" opacity="0.08" />

      {/* brazos (detrás del torso) */}
      <line x1={cx - shoulder} y1="94" x2={cx - belly - 6} y2="150" stroke={cloth} strokeWidth="12" strokeLinecap="round" />
      <line x1={cx + shoulder} y1="94" x2={cx + belly + 6} y2="150" stroke={cloth} strokeWidth="12" strokeLinecap="round" />
      <circle cx={cx - belly - 6} cy="153" r="6.5" fill={skin} />
      <circle cx={cx + belly + 6} cy="153" r="6.5" fill={skin} />

      {/* cuello */}
      <rect x={cx - 7} y="70" width="14" height="12" rx="5" fill={skin} />

      {/* cabeza */}
      <circle cx={cx} cy="54" r="19" fill={skin} />
      <circle cx={cx - 19} cy="56" r="4" fill={skin} />
      <circle cx={cx + 19} cy="56" r="4" fill={skin} />

      {/* pelo y barba: más prolijos a medida que sube el tier */}
      <path
        d={`M${cx - 19} 54 A 19 19 0 0 1 ${cx + 19} 54 L ${cx + 19} ${body < 6 ? 47 : 45} Q ${cx} ${body < 6 ? 30 : 32} ${cx - 19} ${body < 6 ? 47 : 45} Z`}
        fill="#4a3b2c"
      />
      {/* mechón rebelde en tiers bajos */}
      {body < 6 && (
        <path d={`M${cx + 10} ${body < 6 ? 39 : 41} q 7 -5 11 1`} fill="none" stroke="#4a3b2c" strokeWidth="3" strokeLinecap="round" />
      )}
      {body < 6 && (
        <path d={`M${cx - 13} 60 Q ${cx} 80 ${cx + 13} 60 Q ${cx} 70 ${cx - 13} 60`} fill="#6b5744" opacity="0.85" />
      )}

      {/* ojos y boca */}
      <circle cx={cx - 6} cy="55" r="2" fill="#3b2f26" />
      <circle cx={cx + 6} cy="55" r="2" fill="#3b2f26" />
      <path
        d={`M${cx - 5} 64 Q ${cx} ${body < 8 ? 67 : 69} ${cx + 5} 64`}
        fill="none"
        stroke="#8a5a45"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* torso: la panza se reduce con cada tier de cuerpo */}
      <rect x={cx - shoulder} y="80" width={shoulder * 2} height="26" rx="13" fill={cloth} />
      <ellipse cx={cx} cy="132" rx={belly} ry="45" fill={cloth} />
      <ellipse cx={cx} cy="140" rx={belly * 0.62} ry="30" fill={dark} opacity="0.22" />
      {/* cinturón desde tier 2 de equipo */}
      {gear >= 2 && <rect x={cx - belly + 4} y="160" width={belly * 2 - 8} height="9" rx="4" fill={dark} />}

      {/* piernas */}
      <rect x={cx - 21} y="174" width="16" height="62" rx="8" fill={dark} />
      <rect x={cx + 5} y="174" width="16" height="62" rx="8" fill={dark} />
      <ellipse cx={cx - 13} cy="242" rx="14" ry="7" fill="#3b342b" />
      <ellipse cx={cx + 13} cy="242" rx="14" ry="7" fill="#3b342b" />

      {/* espada desde tier 4, escudo desde tier 5 */}
      {gear >= 4 && (
        <g>
          <line x1={cx + belly + 10} y1="148" x2={cx + belly + 34} y2="70" stroke={gear >= 6 ? '#ffe9a0' : '#c7cdd6'} strokeWidth="6" strokeLinecap="round" />
          <line x1={cx + belly + 4} y1="132" x2={cx + belly + 22} y2="140" stroke={dark} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {gear >= 5 && (
        <path
          d={`M${cx - belly - 28} 118 h30 v26 q0 16 -15 22 q-15 -6 -15 -22 Z`}
          fill={gear >= 6 ? '#f4d675' : '#aab4c2'} stroke={dark} strokeWidth="2"
        />
      )}
    </svg>
  );
}

export default function Avatar({ body = 0, spirit = 0, gear = 1, accessories = [] }) {
  // undefined = cargando, null = sin manifest (placeholder), objeto = capas
  const [manifest, setManifest] = useState(undefined);

  useEffect(() => {
    let alive = true;
    loadManifest().then((loaded) => {
      if (alive) setManifest(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  const bodyTier = manifest ? pickTier(manifest.bodies, body) : null;
  const hasRealBody = bodyTier != null;
  const has = (list, value) => Array.isArray(list) && list.includes(value);

  return (
    <div className={`avatar-box ${spirit >= 3 ? 'glowing' : ''}`}>
      {!hasRealBody && <PlaceholderHero body={body} spirit={spirit} gear={gear} />}
      {hasRealBody && (
        <img
          className="avatar-layer"
          src={`/avatar/body-${pad2(bodyTier)}.png`}
          alt="Cuerpo del héroe"
          decoding="async"
        />
      )}
      {hasRealBody && has(manifest.gear, gear) && (
        <img className="avatar-layer" src={`/avatar/gear-${gear}.png`} alt="" decoding="async" />
      )}
      {hasRealBody && spirit > 0 && has(manifest.spirit, spirit) && (
        <img className="avatar-layer" src={`/avatar/spirit-${pad2(spirit)}.png`} alt="" decoding="async" />
      )}
      {hasRealBody &&
        accessories
          .filter((key) => has(manifest.accessories, key))
          .map((key) => (
            <img key={key} className="avatar-layer" src={`/avatar/acc-${key}.png`} alt="" decoding="async" />
          ))}
    </div>
  );
}
