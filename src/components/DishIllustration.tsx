import React from 'react';
import type { DishArchetype, Recipe } from '../types';

interface Props {
  recipe: Recipe;
  className?: string;
  size?: 'card' | 'hero';
}

function mixHex(hex: string, targetHex: string, ratio: number): string {
  const clean = hex.replace('#', '');
  const tClean = targetHex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r1 = parseInt(clean.slice(0, 2), 16);
  const g1 = parseInt(clean.slice(2, 4), 16);
  const b1 = parseInt(clean.slice(4, 6), 16);
  const r2 = parseInt(tClean.slice(0, 2), 16);
  const g2 = parseInt(tClean.slice(2, 4), 16);
  const b2 = parseInt(tClean.slice(4, 6), 16);
  const r = Math.round(r1 + (r2 - r1) * ratio);
  const g = Math.round(g1 + (g2 - g1) * ratio);
  const b = Math.round(b1 + (b2 - b1) * ratio);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hashSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function renderArtwork(archetype: DishArchetype, primary: string, seed: number) {
  const dark = mixHex(primary, '#1c120c', 0.38);
  const deep = mixHex(primary, '#120b07', 0.56);
  const light = mixHex(primary, '#fff8ed', 0.35);
  const cream = '#fbf6ee';
  const herb = seed % 2 === 0 ? '#3f7a44' : '#568d41';
  const spice = seed % 3 === 0 ? '#d94c26' : '#e6a82e';

  switch (archetype) {
    case 'pasta':
      return (
        <g>
          {/* Ceramic bowl shadow & rim */}
          <ellipse cx="150" cy="128" rx="92" ry="30" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="112" rx="90" ry="38" fill={cream} stroke="#e3d7c7" strokeWidth="2" />
          <ellipse cx="150" cy="110" rx="74" ry="29" fill="#efe6d8" />
          {/* Twirled pasta nest */}
          <ellipse cx="150" cy="108" rx="64" ry="24" fill={primary} />
          <path d="M98 106 C112 88, 188 86, 200 105" fill="none" stroke={light} strokeWidth="5" strokeLinecap="round" />
          <path d="M106 114 C124 94, 178 96, 194 113" fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" opacity="0.55" />
          <path d="M114 99 C138 86, 170 88, 186 102" fill="none" stroke={light} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M116 118 C138 104, 168 104, 184 117" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" />
          {/* Sauce speckles & basil leaves */}
          <circle cx="132" cy="103" r="4" fill={spice} />
          <circle cx="166" cy="109" r="3.5" fill={deep} />
          <circle cx="148" cy="115" r="3" fill={spice} />
          <ellipse cx="148" cy="98" rx="10" ry="5" transform="rotate(-18 148 98)" fill={herb} />
          <ellipse cx="159" cy="102" rx="8" ry="4" transform="rotate(24 159 102)" fill="#2f6336" />
          {/* Fork resting on right */}
          <g transform="translate(226, 62) rotate(16)">
            <rect x="0" y="28" width="5" height="62" rx="2.5" fill="#9a8d82" />
            <path d="M-4 0 V24 C-4 28, 9 28, 9 24 V0 M-1 0 V20 M3 0 V20 M6 0 V20" stroke="#9a8d82" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </g>
        </g>
      );

    case 'soup':
      return (
        <g>
          {/* Steam wisps */}
          <path d="M126 52 C121 42, 132 34, 127 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M150 46 C145 35, 156 26, 151 16" fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M174 52 C169 42, 180 34, 175 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.5" strokeLinecap="round" />
          {/* Deep stoneware bowl */}
          <ellipse cx="150" cy="138" rx="68" ry="18" fill="rgba(28,18,12,0.14)" />
          <path d="M74 96 C74 142, 108 150, 150 150 C192 150, 226 142, 226 96 Z" fill="#2c2420" />
          <ellipse cx="150" cy="96" rx="76" ry="26" fill="#3a302b" stroke="#53463f" strokeWidth="2" />
          {/* Glossy broth */}
          <ellipse cx="150" cy="97" rx="67" ry="21" fill={primary} />
          <ellipse cx="144" cy="94" rx="50" ry="13" fill={light} opacity="0.28" />
          {/* Soft-boiled egg & toppings */}
          <ellipse cx="126" cy="96" rx="14" ry="9" fill="#fffaf0" />
          <ellipse cx="127" cy="96" rx="7" ry="4.5" fill="#f09c24" />
          <circle cx="164" cy="92" r="7" fill={dark} />
          <circle cx="177" cy="98" r="6" fill={dark} />
          <circle cx="151" cy="105" r="3.5" fill={herb} />
          <circle cx="158" cy="102" r="3" fill={herb} />
          <circle cx="142" cy="104" r="2.8" fill="#82b85c" />
          {/* Chopsticks across rim */}
          <line x1="168" y1="68" x2="254" y2="86" stroke="#b58652" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="170" y1="76" x2="256" y2="96" stroke="#9e7140" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );

    case 'curry':
      return (
        <g>
          {/* Cast iron / clay pot */}
          <ellipse cx="150" cy="136" rx="82" ry="22" fill="rgba(28,18,12,0.14)" />
          {/* Pot handles */}
          <rect x="60" y="96" width="22" height="10" rx="5" fill="#2e2622" />
          <rect x="218" y="96" width="22" height="10" rx="5" fill="#2e2622" />
          <path d="M74 96 C74 138, 102 148, 150 148 C198 148, 226 138, 226 96 Z" fill="#3b2f2a" />
          <ellipse cx="150" cy="96" rx="76" ry="27" fill="#52413a" />
          <ellipse cx="150" cy="97" rx="68" ry="22" fill={primary} />
          {/* Simmering sauce swirl & chunks */}
          <path d="M115 96 Q135 86 155 95 T185 95" fill="none" stroke={cream} strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
          <ellipse cx="128" cy="102" rx="11" ry="6.5" fill={dark} />
          <ellipse cx="164" cy="92" rx="12" ry="6" fill={dark} />
          <ellipse cx="152" cy="105" rx="10" ry="5.5" fill={deep} opacity="0.8" />
          <ellipse cx="179" cy="101" rx="8" ry="5" fill={dark} />
          {/* Cilantro garnish */}
          <circle cx="144" cy="96" r="4" fill={herb} />
          <circle cx="150" cy="91" r="3.5" fill="#5b9c54" />
          <circle cx="138" cy="92" r="3" fill={herb} />
          {/* Steam */}
          <path d="M138 56 Q133 44 140 34" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M162 54 Q167 42 160 32" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case 'rice':
      return (
        <g>
          {/* Wide serving pan / platter */}
          <ellipse cx="150" cy="130" rx="98" ry="30" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="112" rx="94" ry="38" fill={cream} stroke="#dfd3c3" strokeWidth="2" />
          <ellipse cx="150" cy="110" rx="80" ry="30" fill={primary} />
          <ellipse cx="150" cy="106" rx="68" ry="23" fill={light} opacity="0.45" />
          {/* Saffron grain texture & morsels */}
          {[
            [110, 108], [124, 98], [138, 114], [154, 96], [168, 112],
            [182, 102], [128, 118], [160, 118], [146, 104], [174, 116],
          ].map(([x, y], idx) => (
            <ellipse
              key={idx}
              cx={x}
              cy={y}
              rx={idx % 3 === 0 ? 7 : 4.5}
              ry={idx % 3 === 0 ? 4 : 2.5}
              transform={`rotate(${(idx * 37) % 180} ${x} ${y})`}
              fill={idx % 4 === 0 ? dark : idx % 3 === 0 ? spice : herb}
              opacity="0.88"
            />
          ))}
          {/* Lemon wedge on rim */}
          <path d="M208 92 A18 18 0 0 1 226 112 L208 110 Z" fill="#f7cf3d" stroke="#fff7d6" strokeWidth="2" />
        </g>
      );

    case 'pizza':
      return (
        <g>
          {/* Wooden peel */}
          <ellipse cx="150" cy="126" rx="90" ry="36" fill="rgba(28,18,12,0.12)" />
          <rect x="224" y="102" width="44" height="14" rx="7" fill="#c69864" />
          <ellipse cx="148" cy="110" rx="86" ry="36" fill="#d9ad76" />
          {/* Blistered crust */}
          <ellipse cx="148" cy="108" rx="78" ry="31" fill="#e5b878" stroke="#c88d4b" strokeWidth="4" />
          {/* Sauce base */}
          <ellipse cx="148" cy="108" rx="66" ry="24" fill={primary} />
          {/* Melted cheese patches */}
          <ellipse cx="122" cy="106" rx="16" ry="7" fill="#fff7e2" opacity="0.92" />
          <ellipse cx="154" cy="100" rx="18" ry="7.5" fill="#fff7e2" opacity="0.92" />
          <ellipse cx="176" cy="110" rx="15" ry="6.5" fill="#fff7e2" opacity="0.92" />
          <ellipse cx="142" cy="116" rx="16" ry="6.5" fill="#fff7e2" opacity="0.92" />
          {/* Slice lines */}
          <line x1="86" y1="108" x2="210" y2="108" stroke="rgba(90,40,20,0.22)" strokeWidth="1.4" />
          <line x1="148" y1="84" x2="148" y2="132" stroke="rgba(90,40,20,0.22)" strokeWidth="1.4" />
          {/* Fresh basil */}
          <ellipse cx="134" cy="105" rx="7" ry="4" transform="rotate(-20 134 105)" fill={herb} />
          <ellipse cx="164" cy="112" rx="7" ry="4" transform="rotate(18 164 112)" fill={herb} />
          <ellipse cx="152" cy="96" rx="6" ry="3.5" transform="rotate(12 152 96)" fill="#2d6634" />
        </g>
      );

    case 'taco':
      return (
        <g>
          <ellipse cx="150" cy="134" rx="92" ry="24" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="118" rx="92" ry="32" fill={cream} stroke="#e3d7c7" strokeWidth="2" />
          {/* Back taco */}
          <path d="M88 112 C94 68, 158 68, 166 112 Z" fill="#e6b85c" stroke="#c8953a" strokeWidth="2" />
          <path d="M98 106 Q128 82 156 106" fill="none" stroke={dark} strokeWidth="9" strokeLinecap="round" />
          <path d="M104 100 Q128 84 152 100" fill="none" stroke={herb} strokeWidth="5" strokeLinecap="round" />
          {/* Front taco */}
          <path d="M126 122 C134 74, 202 74, 210 122 Z" fill="#f0c76e" stroke="#cf9a3e" strokeWidth="2" />
          <path d="M138 114 Q168 88 198 114" fill="none" stroke={primary} strokeWidth="10" strokeLinecap="round" />
          <circle cx="154" cy="102" r="4.5" fill="#d94528" />
          <circle cx="174" cy="99" r="4" fill="#fff7e6" />
          <circle cx="186" cy="106" r="4" fill={herb} />
          {/* Lime wedge */}
          <path d="M74 124 A16 16 0 0 1 102 124 Z" fill="#6ab03b" stroke="#dff2c2" strokeWidth="2" />
        </g>
      );

    case 'sandwich':
      return (
        <g>
          <ellipse cx="150" cy="134" rx="88" ry="22" fill="rgba(28,18,12,0.13)" />
          <ellipse cx="150" cy="122" rx="88" ry="26" fill={cream} stroke="#e2d5c4" strokeWidth="2" />
          {/* Bottom bun */}
          <rect x="92" y="108" width="116" height="18" rx="9" fill="#d8a25e" />
          {/* Patty / filling */}
          <rect x="88" y="96" width="124" height="15" rx="7" fill={dark} />
          {/* Melted cheese triangle */}
          <path d="M94 96 L206 96 L186 107 L154 98 L120 107 Z" fill="#f2b838" />
          {/* Crisp lettuce & tomato */}
          <path d="M90 92 Q105 84 120 92 T150 92 T180 92 T210 92" fill="none" stroke={herb} strokeWidth="6" strokeLinecap="round" />
          <rect x="98" y="83" width="104" height="7" rx="3.5" fill={primary} />
          {/* Domed top bun */}
          <path d="M92 85 C92 54, 208 54, 208 85 Z" fill="#e5af68" stroke="#c88d45" strokeWidth="2" />
          {/* Sesame seeds */}
          <ellipse cx="130" cy="68" rx="3" ry="1.6" fill="#fff5df" />
          <ellipse cx="150" cy="63" rx="3" ry="1.6" fill="#fff5df" />
          <ellipse cx="170" cy="69" rx="3" ry="1.6" fill="#fff5df" />
          <ellipse cx="142" cy="74" rx="3" ry="1.6" fill="#fff5df" />
        </g>
      );

    case 'dumpling':
      return (
        <g>
          {/* Bamboo steamer / slate */}
          <ellipse cx="150" cy="132" rx="86" ry="26" fill="rgba(28,18,12,0.13)" />
          <ellipse cx="150" cy="112" rx="84" ry="34" fill="#d8b07a" stroke="#b6874e" strokeWidth="4" />
          <ellipse cx="150" cy="112" rx="74" ry="27" fill="#c79c63" />
          {/* 3 pleated dumplings */}
          {[
            [118, 108],
            [168, 104],
            [146, 120],
          ].map(([cx, cy], idx) => (
            <g key={idx} transform={`translate(${cx}, ${cy})`}>
              <path d="M-24 6 C-22 -14, 22 -14, 24 6 C14 14, -14 14, -24 6 Z" fill="#f7ebd4" stroke="#dfcaa4" strokeWidth="1.5" />
              <path d="M-16 -2 Q0 -11 16 -2" fill="none" stroke="#d5bc92" strokeWidth="2" strokeDasharray="3 3" />
              <ellipse cx="0" cy="4" rx="12" ry="4" fill={primary} opacity="0.22" />
            </g>
          ))}
          {/* Dipping sauce bowl */}
          <circle cx="222" cy="128" r="18" fill={cream} stroke="#dfd3c3" strokeWidth="2" />
          <circle cx="222" cy="128" r="12" fill={deep} />
        </g>
      );

    case 'salad':
      return (
        <g>
          <ellipse cx="150" cy="130" rx="88" ry="26" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="112" rx="86" ry="35" fill={cream} stroke="#e3d7c7" strokeWidth="2" />
          <ellipse cx="150" cy="110" rx="74" ry="27" fill="#e9f2e1" />
          {/* Fresh leafy greens */}
          <circle cx="122" cy="108" r="20" fill="#5e9e49" />
          <circle cx="152" cy="100" r="22" fill="#4c8c3d" />
          <circle cx="178" cy="109" r="19" fill="#6fb056" />
          <circle cx="144" cy="116" r="18" fill="#7ec062" />
          {/* Vibrant toppings */}
          <circle cx="128" cy="102" r="7" fill={primary} />
          <circle cx="168" cy="105" r="7" fill={primary} />
          <rect x="142" y="102" width="14" height="12" rx="2" fill="#fffaf2" transform="rotate(14 149 108)" />
          <circle cx="158" cy="118" r="5" fill="#3a2b36" />
          <circle cx="118" cy="114" r="5" fill="#3a2b36" />
          <path d="M134 114 Q148 106 160 116" fill="none" stroke="#a64b8a" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    case 'dip':
      return (
        <g>
          <ellipse cx="150" cy="130" rx="84" ry="26" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="112" rx="82" ry="34" fill={cream} stroke="#e1d4c3" strokeWidth="2" />
          <ellipse cx="150" cy="110" rx="68" ry="25" fill={primary} />
          {/* Swirl & olive oil pool */}
          <path d="M114 110 C124 96, 176 96, 184 110 C172 122, 128 122, 122 110 C130 102, 166 102, 168 110" fill="none" stroke={light} strokeWidth="4" strokeLinecap="round" opacity="0.65" />
          <ellipse cx="150" cy="110" rx="18" ry="8" fill="#c7b236" opacity="0.7" />
          <circle cx="146" cy="109" r="3" fill={spice} />
          <circle cx="155" cy="112" r="3" fill={herb} />
          {/* Dippers / pita triangles */}
          <polygon points="200,82 238,76 226,112" fill="#e6c48a" stroke="#caa162" strokeWidth="1.5" />
          <polygon points="214,96 250,96 236,126" fill="#deb87a" stroke="#c39858" strokeWidth="1.5" />
        </g>
      );

    case 'dessert':
      return (
        <g>
          {/* Pedestal cake plate */}
          <ellipse cx="150" cy="144" rx="44" ry="10" fill="rgba(28,18,12,0.12)" />
          <rect x="141" y="122" width="18" height="20" rx="4" fill="#e6dccf" />
          <ellipse cx="150" cy="122" rx="84" ry="22" fill={cream} stroke="#e2d6c7" strokeWidth="2" />
          {/* Pastry / cake mound */}
          <path d="M98 116 C98 76, 202 76, 202 116 Z" fill={primary} />
          <path d="M104 112 C112 88, 188 88, 196 112 Z" fill={light} opacity="0.55" />
          {/* Whipped cream / glaze scallops */}
          <path d="M106 96 Q120 82 134 94 Q150 80 166 94 Q180 82 194 96" fill="#fffaf3" stroke="#efe4d4" strokeWidth="1.5" />
          {/* Berries & mint */}
          <circle cx="140" cy="84" r="7" fill="#c9313d" />
          <circle cx="156" cy="82" r="7.5" fill="#d93b47" />
          <circle cx="149" cy="91" r="6" fill="#3a4c7a" />
          <ellipse cx="166" cy="86" rx="8" ry="4" transform="rotate(-24 166 86)" fill={herb} />
        </g>
      );

    case 'skillet':
      return (
        <g>
          {/* Cast-iron skillet handle + body */}
          <ellipse cx="144" cy="132" rx="78" ry="26" fill="rgba(28,18,12,0.15)" />
          <rect x="210" y="102" width="52" height="12" rx="6" fill="#2c2522" />
          <circle cx="252" cy="108" r="3" fill="#faf6f0" />
          <ellipse cx="144" cy="112" rx="76" ry="34" fill="#2c2522" stroke="#453b36" strokeWidth="3" />
          <ellipse cx="144" cy="112" rx="66" ry="27" fill={primary} />
          {/* Sunny poached eggs */}
          <ellipse cx="122" cy="108" rx="16" ry="10" fill="#fffdf8" />
          <circle cx="122" cy="108" r="6.5" fill="#f5a623" />
          <ellipse cx="164" cy="106" rx="16" ry="10" fill="#fffdf8" />
          <circle cx="164" cy="106" r="6.5" fill="#f5a623" />
          <ellipse cx="144" cy="122" rx="15" ry="9" fill="#fffdf8" />
          <circle cx="144" cy="122" r="6" fill="#f5a623" />
          {/* Feta & parsley */}
          <circle cx="144" cy="102" r="3.5" fill={herb} />
          <circle cx="136" cy="114" r="3" fill={herb} />
          <rect x="150" y="114" width="6" height="5" rx="1" fill="#fffaf0" />
        </g>
      );

    case 'baked':
      return (
        <g>
          {/* Ceramic baking dish */}
          <ellipse cx="150" cy="138" rx="90" ry="20" fill="rgba(28,18,12,0.12)" />
          <rect x="74" y="82" width="152" height="54" rx="16" fill={cream} stroke="#dcd0bf" strokeWidth="3" />
          <rect x="84" y="90" width="132" height="38" rx="10" fill={primary} />
          {/* Golden bubbling crust */}
          <path d="M90 100 Q110 92 130 100 T170 100 T210 100" fill="none" stroke="#f6d88b" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
          <path d="M92 114 Q115 106 140 114 T185 114 T208 114" fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" opacity="0.45" />
          <circle cx="118" cy="106" r="4" fill="#a8431e" opacity="0.65" />
          <circle cx="172" cy="104" r="5" fill="#a8431e" opacity="0.6" />
          <ellipse cx="150" cy="108" rx="9" ry="4.5" transform="rotate(-14 150 108)" fill={herb} />
        </g>
      );

    case 'grill':
    default:
      return (
        <g>
          {/* Stoneware platter */}
          <ellipse cx="150" cy="132" rx="94" ry="26" fill="rgba(28,18,12,0.12)" />
          <ellipse cx="150" cy="114" rx="92" ry="34" fill={cream} stroke="#e2d5c4" strokeWidth="2" />
          {/* Seared cuts / skewers with char marks */}
          <ellipse cx="144" cy="110" rx="54" ry="22" fill={primary} />
          <ellipse cx="144" cy="108" rx="48" ry="18" fill={dark} opacity="0.35" />
          <line x1="112" y1="98" x2="124" y2="122" stroke="#2c170f" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <line x1="130" y1="94" x2="142" y2="124" stroke="#2c170f" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <line x1="148" y1="94" x2="160" y2="124" stroke="#2c170f" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          <line x1="166" y1="98" x2="176" y2="120" stroke="#2c170f" strokeWidth="3.5" strokeLinecap="round" opacity="0.65" />
          {/* Herb sprig & sauce ramekin */}
          <ellipse cx="114" cy="120" rx="10" ry="4.5" transform="rotate(-20 114 120)" fill={herb} />
          <ellipse cx="126" cy="124" rx="8" ry="4" transform="rotate(15 126 124)" fill="#2d6634" />
          <circle cx="206" cy="112" r="15" fill="#fffaf2" stroke="#ded2c2" strokeWidth="1.5" />
          <circle cx="206" cy="112" r="10" fill={spice} />
        </g>
      );
  }
}

export const DishIllustration: React.FC<Props> = ({ recipe, className = '', size = 'card' }) => {
  if (recipe.photo) {
    return (
      <div className={`relative overflow-hidden bg-[var(--bg-soft)] ${className}`}>
        <img
          src={recipe.photo}
          alt={recipe.title}
          loading={size === 'hero' ? 'eager' : 'lazy'}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />
      </div>
    );
  }

  const seed = hashSeed(recipe.title);
  const bgTint = mixHex(recipe.color, '#faf5ec', 0.84);
  const bgTint2 = mixHex(recipe.color, '#f2e6d5', 0.72);
  const gradId = `bg-${recipe.id}-${size}`;

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{ backgroundColor: bgTint }}
    >
      <svg
        viewBox="0 0 300 175"
        preserveAspectRatio="xMidYMid slice"
        className="block h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={bgTint} />
            <stop offset="100%" stopColor={bgTint2} />
          </linearGradient>
        </defs>
        <rect width="300" height="175" fill={`url(#${gradId})`} />
        {/* Soft tablecloth horizon line */}
        <rect y="114" width="300" height="61" fill="rgba(28,18,12,0.035)" />
        {/* Subtle decorative arch behind plate */}
        <circle cx={seed % 2 === 0 ? 52 : 248} cy="36" r="46" fill={recipe.color} opacity="0.09" />
        {renderArtwork(recipe.archetype, recipe.color, seed)}
      </svg>
    </div>
  );
};
