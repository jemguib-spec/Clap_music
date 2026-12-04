import React, { type ReactNode } from 'react';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { tr } from '../i18n';

/**
 * Copie de web/src/components/avatarArt.tsx du serveur, dessinée avec react-native-svg.
 * Galerie d'avatars de Clap : des illustrations originales, dessinées pour Clap en SVG (formes simples,
 * aplats, pas d'effet 3D). Aucune image externe : elles appartiennent au projet et suivent sa licence.
 * Chaque dessin occupe tout le carré (fond compris), comme une vignette de profil.
 */

const Eye = ({ x, y, r = 4.2, c = '#1d1b26' }: { x: number; y: number; r?: number; c?: string }) => (
  <G>
    <Ellipse cx={x} cy={y} rx={r} ry={r * 1.12} fill={c} />
    <Circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.34} fill="#fff" />
  </G>
);
const Cheeks = ({ y = 66, dx = 15, c = '#ff7a8a' }: { y?: number; dx?: number; c?: string }) => (
  <G fill={c} opacity=".45">
    <Ellipse cx={50 - dx} cy={y} rx="4.5" ry="2.8" />
    <Ellipse cx={50 + dx} cy={y} rx="4.5" ry="2.8" />
  </G>
);
const Smile = ({ y = 68, w = 6, c = '#1d1b26' }: { y?: number; w?: number; c?: string }) => (
  <Path d={`M${50 - w} ${y} q${w} ${w * 0.8} ${w * 2} 0`} fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" />
);
/** Épaules (bas de l'image). */
const Body = ({ c }: { c: string }) => <Ellipse cx="50" cy="108" rx="36" ry="24" fill={c} />;
/** Lumière douce en haut à gauche du fond : de la profondeur sans relief 3D. */
const Light = () => <Circle cx="22" cy="18" r="42" fill="#fff" opacity=".09" />;

export interface AvatarArt { id: string; label: string; bg: string; draw: ReactNode }

export const AVATAR_ART: AvatarArt[] = [
  {
    id: 'renard', label: tr('Renard'), bg: '#1f6f78',
    draw: (
      <>
        <Body c="#e86a33" />
        <Path d="M24 30 L34 52 L44 40 Z M76 30 L66 52 L56 40 Z" fill="#e86a33" />
        <Path d="M28 36 L35 50 L40 43 Z M72 36 L65 50 L60 43 Z" fill="#3b1f1a" />
        <Path d="M50 38 C70 38 80 50 78 62 C76 74 62 82 50 82 C38 82 24 74 22 62 C20 50 30 38 50 38 Z" fill="#f07c3e" />
        <Path d="M50 58 C60 58 70 64 72 68 C66 78 58 82 50 82 C42 82 34 78 28 68 C30 64 40 58 50 58 Z" fill="#fff4e6" />
        <Eye x={39} y={57} /><Eye x={61} y={57} />
        <Ellipse cx="50" cy="68" rx="3.6" ry="2.6" fill="#1d1b26" />
        <Smile y={72} w={4} />
      </>
    ),
  },
  {
    id: 'panda', label: tr('Panda'), bg: '#6aa56b',
    draw: (
      <>
        <Body c="#1d1b26" />
        <Circle cx="29" cy="38" r="9" fill="#1d1b26" /><Circle cx="71" cy="38" r="9" fill="#1d1b26" />
        <Circle cx="50" cy="60" r="27" fill="#fbfaf7" />
        <Ellipse cx="39" cy="58" rx="7" ry="8.5" fill="#1d1b26" transform="rotate(-20 39 58)" />
        <Ellipse cx="61" cy="58" rx="7" ry="8.5" fill="#1d1b26" transform="rotate(20 61 58)" />
        <Eye x={40} y={58} r={2.6} c="#fff" /><Eye x={60} y={58} r={2.6} c="#fff" />
        <Ellipse cx="50" cy="68" rx="4" ry="2.8" fill="#1d1b26" />
        <Smile y={72} w={4} />
        <Cheeks y={69} dx={17} />
      </>
    ),
  },
  {
    id: 'chat', label: tr('Chat'), bg: '#f2a65a',
    draw: (
      <>
        <Body c="#7b8794" />
        <Path d="M25 30 L30 54 L46 40 Z M75 30 L70 54 L54 40 Z" fill="#7b8794" />
        <Path d="M28 37 L31 50 L40 42 Z M72 37 L69 50 L60 42 Z" fill="#ffb3c1" />
        <Ellipse cx="50" cy="61" rx="28" ry="25" fill="#8b97a4" />
        <Path d="M50 37 L46 47 L54 47 Z" fill="#6b7682" />
        <Eye x={39} y={59} r={4.4} c="#2a4d3a" /><Eye x={61} y={59} r={4.4} c="#2a4d3a" />
        <Path d="M47 67 L53 67 L50 70 Z" fill="#ff8fa3" />
        <Path d="M50 70 q-3 4 -7 2 M50 70 q3 4 7 2" fill="none" stroke="#1d1b26" strokeWidth="1.8" strokeLinecap="round" />
        <Path d="M20 64 L33 66 M20 70 L33 69 M80 64 L67 66 M80 70 L67 69" stroke="#fff" strokeWidth="1.2" opacity=".8" />
      </>
    ),
  },
  {
    id: 'chien', label: tr('Chien'), bg: '#5b8def',
    draw: (
      <>
        <Body c="#c98b52" />
        <Ellipse cx="50" cy="60" rx="26" ry="26" fill="#e7b682" />
        <Ellipse cx="25" cy="58" rx="9" ry="18" fill="#8a5a33" transform="rotate(18 25 58)" />
        <Ellipse cx="75" cy="58" rx="9" ry="18" fill="#8a5a33" transform="rotate(-18 75 58)" />
        <Ellipse cx="61" cy="54" rx="8" ry="7" fill="#c98b52" />
        <Ellipse cx="50" cy="71" rx="13" ry="10" fill="#fff4e6" />
        <Eye x={40} y={56} /><Eye x={61} y={55} />
        <Ellipse cx="50" cy="66" rx="5" ry="3.6" fill="#1d1b26" />
        <Path d="M46 74 q4 6 8 0 Z" fill="#ff6b81" />
      </>
    ),
  },
  {
    id: 'licorne', label: tr('Licorne'), bg: '#a98bf5',
    draw: (
      <>
        <Body c="#ffffff" />
        <Path d="M50 14 L45 40 L55 40 Z" fill="#ffd166" />
        <Path d="M47 22 L53 24 M46 29 L54 31 M45.5 35 L54.5 37" stroke="#f4a259" strokeWidth="1.5" />
        <Path d="M30 36 L33 50 L42 42 Z M70 36 L67 50 L58 42 Z" fill="#fff" />
        <Ellipse cx="50" cy="61" rx="25" ry="25" fill="#fff" />
        <Path d="M30 40 C20 50 18 70 26 84 C24 66 30 54 38 46 Z" fill="#ff8fab" />
        <Path d="M38 38 C30 44 26 54 28 66 C32 54 40 46 50 42 Z" fill="#7bdff2" />
        <Eye x={42} y={60} /><Eye x={60} y={60} />
        <Cheeks y={68} dx={14} />
        <Smile y={71} w={4} />
      </>
    ),
  },
  {
    id: 'dino', label: tr('Dinosaure'), bg: '#ffb4a2',
    draw: (
      <>
        <Body c="#4caf7a" />
        <Path d="M34 36 L40 26 L44 36 L50 22 L56 36 L60 26 L66 36 Z" fill="#f4d35e" />
        <Path d="M50 34 C70 34 80 48 78 62 C76 76 64 84 50 84 C36 84 22 78 22 62 C22 46 32 34 50 34 Z" fill="#5cc28b" />
        <Ellipse cx="50" cy="72" rx="20" ry="10" fill="#8fe0b0" />
        <Eye x={38} y={54} r={4.6} /><Eye x={62} y={54} r={4.6} />
        <Circle cx="44" cy="68" r="1.4" fill="#2d6a4f" /><Circle cx="56" cy="68" r="1.4" fill="#2d6a4f" />
        <Path d="M40 75 q10 6 20 0" fill="none" stroke="#1d1b26" strokeWidth="2.2" strokeLinecap="round" />
        <Path d="M44 76 L46 79 L48 76.8 M52 76.8 L54 79 L56 76" fill="#fff" />
      </>
    ),
  },
  {
    id: 'astronaute', label: tr('Astronaute'), bg: '#20234a',
    draw: (
      <>
        <G fill="#fff"><Circle cx="16" cy="20" r="1.2" /><Circle cx="82" cy="14" r="1.6" /><Circle cx="88" cy="40" r="1" /><Circle cx="10" cy="50" r="1" /><Circle cx="70" cy="26" r=".9" /></G>
        <Body c="#e9ecf2" />
        <Rect x="38" y="84" width="24" height="10" rx="3" fill="#ef476f" />
        <Circle cx="50" cy="56" r="30" fill="#f4f6fa" />
        <Rect x="27" y="42" width="46" height="32" rx="16" fill="#1b2a5a" />
        <Path d="M34 50 q6 -6 14 -4" stroke="#7bdff2" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".9" />
        <Eye x={42} y={60} r={3.4} c="#fff" /><Eye x={58} y={60} r={3.4} c="#fff" />
        <Circle cx="21" cy="56" r="4" fill="#ff8a6b" /><Circle cx="79" cy="56" r="4" fill="#ff8a6b" />
      </>
    ),
  },
  {
    id: 'alien', label: tr('Extraterrestre'), bg: '#2b2d42',
    draw: (
      <>
        <Path d="M38 34 L32 18 M62 34 L68 18" stroke="#9ef01a" strokeWidth="2.5" strokeLinecap="round" />
        <Circle cx="32" cy="17" r="4" fill="#ffd166" /><Circle cx="68" cy="17" r="4" fill="#ffd166" />
        <Body c="#70e000" />
        <Path d="M50 30 C74 30 82 46 78 62 C74 78 62 86 50 86 C38 86 26 78 22 62 C18 46 26 30 50 30 Z" fill="#9ef01a" />
        <Ellipse cx="38" cy="57" rx="9" ry="11" fill="#1d1b26" transform="rotate(-15 38 57)" />
        <Ellipse cx="62" cy="57" rx="9" ry="11" fill="#1d1b26" transform="rotate(15 62 57)" />
        <Circle cx="41" cy="53" r="2.6" fill="#fff" /><Circle cx="65" cy="53" r="2.6" fill="#fff" />
        <Smile y={74} w={5} />
      </>
    ),
  },
  {
    id: 'grenouille', label: tr('Grenouille'), bg: '#ffd166',
    draw: (
      <>
        <Body c="#2d9c5a" />
        <Circle cx="34" cy="40" r="12" fill="#43b968" /><Circle cx="66" cy="40" r="12" fill="#43b968" />
        <Ellipse cx="50" cy="64" rx="32" ry="22" fill="#43b968" />
        <Circle cx="34" cy="40" r="7" fill="#fff" /><Circle cx="66" cy="40" r="7" fill="#fff" />
        <Eye x={35} y={41} r={3.6} /><Eye x={67} y={41} r={3.6} />
        <Path d="M32 66 q18 14 36 0" fill="none" stroke="#1d1b26" strokeWidth="2.4" strokeLinecap="round" />
        <Cheeks y={62} dx={24} />
      </>
    ),
  },
  {
    id: 'poulpe', label: tr('Poulpe'), bg: '#118ab2',
    draw: (
      <>
        <G fill="#ff7096">
          <Path d="M22 70 q-6 20 6 30 l8 0 q-8 -12 -2 -26 Z" />
          <Path d="M36 74 q-4 18 2 26 l8 0 q-4 -12 0 -24 Z" />
          <Path d="M54 74 q4 12 0 26 l8 0 q6 -8 2 -26 Z" />
          <Path d="M66 70 q6 14 -2 30 l8 0 q12 -10 6 -30 Z" />
        </G>
        <Path d="M50 22 C74 22 82 42 80 58 C78 72 66 78 50 78 C34 78 22 72 20 58 C18 42 26 22 50 22 Z" fill="#ff85a1" />
        <Circle cx="36" cy="34" r="3" fill="#fff" opacity=".35" /><Circle cx="64" cy="30" r="2" fill="#fff" opacity=".35" />
        <Eye x={40} y={54} r={4.4} /><Eye x={60} y={54} r={4.4} />
        <Smile y={64} w={5} />
        <Cheeks y={61} dx={19} c="#d6336c" />
      </>
    ),
  },
  {
    id: 'clap', label: tr('Clap'), bg: '#ef476f',
    draw: (
      <>
        <G transform="rotate(-10 30 36)">
          <Rect x="20" y="28" width="60" height="12" rx="2" fill="#1d1b26" />
          <Path d="M26 28 L32 40 M38 28 L44 40 M50 28 L56 40 M62 28 L68 40" stroke="#fff" strokeWidth="4" />
        </G>
        <Rect x="20" y="44" width="60" height="44" rx="5" fill="#1d1b26" />
        <Path d="M20 50 h60" stroke="#fff" strokeWidth="1.2" opacity=".25" />
        <Eye x={40} y={62} r={4.4} c="#fff" /><Eye x={60} y={62} r={4.4} c="#fff" />
        <Path d="M43 74 q7 6 14 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        <Body c="#1d1b26" />
      </>
    ),
  },
  {
    id: 'popcorn', label: tr('Pop-corn'), bg: '#3a86ff',
    draw: (
      <>
        <G fill="#fff6d6">
          <Circle cx="32" cy="32" r="9" /><Circle cx="46" cy="26" r="10" /><Circle cx="60" cy="27" r="9" /><Circle cx="70" cy="35" r="8" /><Circle cx="40" cy="36" r="8" /><Circle cx="56" cy="36" r="8" />
        </G>
        <G fill="#ffd166" opacity=".7"><Circle cx="44" cy="24" r="3" /><Circle cx="66" cy="33" r="2.5" /></G>
        <Path d="M26 40 L74 40 L68 98 L32 98 Z" fill="#fff" />
        <Path d="M33 40 L38 98 L46 98 L43 40 Z M53 40 L54 98 L62 98 L63 40 Z" fill="#ef233c" />
        <Eye x={42} y={62} r={4} /><Eye x={58} y={62} r={4} />
        <Path d="M44 72 q6 6 12 0" fill="none" stroke="#1d1b26" strokeWidth="2.2" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'etoile', label: tr('Étoile'), bg: '#3c2a6e',
    draw: (
      <>
        <G fill="#fff" opacity=".7"><Circle cx="16" cy="18" r="1.2" /><Circle cx="84" cy="22" r="1.4" /><Circle cx="80" cy="80" r="1" /><Circle cx="14" cy="76" r="1.1" /></G>
        <Path d="M50 14 L60 38 L86 40 L66 57 L72 83 L50 69 L28 83 L34 57 L14 40 L40 38 Z" fill="#ffd166" stroke="#ffd166" strokeWidth="6" strokeLinejoin="round" />
        <Eye x={43} y={50} r={3.8} /><Eye x={57} y={50} r={3.8} />
        <Smile y={59} w={4} />
        <Cheeks y={56} dx={13} c="#f4845f" />
      </>
    ),
  },
  {
    id: 'manette', label: tr('Manette'), bg: '#9ad14b',
    draw: (
      <>
        <Path d="M30 40 h40 c12 0 18 10 18 24 c0 14 -6 22 -14 22 c-8 0 -10 -10 -18 -10 h-12 c-8 0 -10 10 -18 10 c-8 0 -14 -8 -14 -22 c0 -14 6 -24 18 -24 Z" fill="#2b2d42" />
        <Path d="M26 56 h10 M31 51 v10" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
        <Circle cx="70" cy="52" r="3" fill="#ef476f" /><Circle cx="76" cy="58" r="3" fill="#ffd166" /><Circle cx="64" cy="58" r="3" fill="#06d6a0" /><Circle cx="70" cy="64" r="3" fill="#118ab2" />
        <Eye x={44} y={58} r={3.2} c="#fff" /><Eye x={56} y={58} r={3.2} c="#fff" />
        <Path d="M45 66 q5 4 10 0" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'arcenciel', label: tr('Arc-en-ciel'), bg: '#8ecae6',
    draw: (
      <>
        <G fill="none" strokeWidth="7">
          <Path d="M16 70 A34 34 0 0 1 84 70" stroke="#ef476f" />
          <Path d="M23 70 A27 27 0 0 1 77 70" stroke="#ffd166" />
          <Path d="M30 70 A20 20 0 0 1 70 70" stroke="#06d6a0" />
          <Path d="M37 70 A13 13 0 0 1 63 70" stroke="#3a86ff" />
        </G>
        <G fill="#fff"><Circle cx="18" cy="76" r="10" /><Circle cx="30" cy="78" r="9" /><Circle cx="10" cy="82" r="8" /><Circle cx="82" cy="76" r="10" /><Circle cx="70" cy="78" r="9" /><Circle cx="90" cy="82" r="8" /></G>
        <Rect x="0" y="82" width="100" height="18" fill="#fff" />
        <Eye x={16} y={78} r={2.2} /><Eye x={24} y={78} r={2.2} />
        <Path d="M17 83 q3 2.5 6 0" fill="none" stroke="#1d1b26" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'ballon', label: tr('Ballon'), bg: '#2a9d8f',
    draw: (
      <>
        <Ellipse cx="50" cy="94" rx="30" ry="5" fill="#000" opacity=".15" />
        <Circle cx="50" cy="56" r="32" fill="#fbfaf7" />
        <Path d="M50 42 L61 50 L57 63 L43 63 L39 50 Z" fill="#1d1b26" />
        <Path d="M50 24 L50 42 M61 50 L80 44 M57 63 L68 80 M43 63 L32 80 M39 50 L20 44" stroke="#1d1b26" strokeWidth="1.6" />
        <Path d="M44 24 L56 24 L50 30 Z M80 40 L84 54 L76 50 Z M20 40 L16 54 L24 50 Z" fill="#1d1b26" />
        <Eye x={42} y={72} r={3} /><Eye x={58} y={72} r={3} />
        <Path d="M46 79 q4 3 8 0" fill="none" stroke="#1d1b26" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'robot', label: tr('Robot'), bg: '#ff9f1c',
    draw: (
      <>
        <Path d="M50 18 V30" stroke="#5c677d" strokeWidth="2.5" /><Circle cx="50" cy="16" r="4" fill="#ef476f" />
        <Body c="#7d8597" />
        <Rect x="22" y="30" width="56" height="50" rx="12" fill="#c0c7d6" />
        <Rect x="16" y="48" width="7" height="14" rx="3" fill="#7d8597" /><Rect x="77" y="48" width="7" height="14" rx="3" fill="#7d8597" />
        <Rect x="29" y="42" width="42" height="22" rx="10" fill="#1d1b26" />
        <Circle cx="40" cy="53" r="5" fill="#7bdff2" /><Circle cx="60" cy="53" r="5" fill="#7bdff2" />
        <Circle cx="41.5" cy="51.5" r="1.6" fill="#fff" /><Circle cx="61.5" cy="51.5" r="1.6" fill="#fff" />
        <Rect x="40" y="70" width="20" height="4" rx="2" fill="#5c677d" />
      </>
    ),
  },
  {
    id: 'ours', label: tr('Ours'), bg: '#e76f51',
    draw: (
      <>
        <Body c="#6f4e37" />
        <Circle cx="29" cy="38" r="10" fill="#7f5539" /><Circle cx="71" cy="38" r="10" fill="#7f5539" />
        <Circle cx="29" cy="38" r="5" fill="#b08968" /><Circle cx="71" cy="38" r="5" fill="#b08968" />
        <Circle cx="50" cy="60" r="27" fill="#7f5539" />
        <Ellipse cx="50" cy="70" rx="12" ry="9" fill="#ddb892" />
        <Eye x={40} y={56} /><Eye x={60} y={56} />
        <Ellipse cx="50" cy="66" rx="4.4" ry="3.2" fill="#1d1b26" />
        <Smile y={71} w={3.5} />
      </>
    ),
  },
  {
    id: 'lapin', label: tr('Lapin'), bg: '#ffafcc',
    draw: (
      <>
        <Ellipse cx="38" cy="26" rx="7" ry="20" fill="#fff" transform="rotate(-10 38 26)" />
        <Ellipse cx="62" cy="26" rx="7" ry="20" fill="#fff" transform="rotate(10 62 26)" />
        <Ellipse cx="38" cy="26" rx="3.4" ry="14" fill="#ff8fab" transform="rotate(-10 38 26)" />
        <Ellipse cx="62" cy="26" rx="3.4" ry="14" fill="#ff8fab" transform="rotate(10 62 26)" />
        <Body c="#f1f1f1" />
        <Ellipse cx="50" cy="63" rx="25" ry="23" fill="#fff" />
        <Eye x={41} y={60} /><Eye x={59} y={60} />
        <Path d="M47 68 L53 68 L50 71 Z" fill="#ff8fab" />
        <Path d="M50 71 v3 M46 76 q4 2 8 0" fill="none" stroke="#1d1b26" strokeWidth="1.6" strokeLinecap="round" />
        <Cheeks y={70} dx={15} />
      </>
    ),
  },
  {
    id: 'pingouin', label: tr('Pingouin'), bg: '#90e0ef',
    draw: (
      <>
        <Body c="#1d1b26" />
        <Ellipse cx="50" cy="62" rx="28" ry="28" fill="#22223b" />
        <Path d="M50 46 C62 46 70 56 70 66 C70 78 60 86 50 86 C40 86 30 78 30 66 C30 56 38 46 50 46 Z" fill="#fff" />
        <Eye x={42} y={58} /><Eye x={58} y={58} />
        <Path d="M44 66 L56 66 L50 72 Z" fill="#ffb703" />
        <Cheeks y={66} dx={15} />
      </>
    ),
  },
  {
    id: 'fantome', label: tr('Fantôme'), bg: '#5a4fcf',
    draw: (
      <>
        <Path d="M24 60 C24 36 36 24 50 24 C64 24 76 36 76 60 V96 L68 90 L59 96 L50 90 L41 96 L32 90 L24 96 Z" fill="#fbfaf7" />
        <Eye x={41} y={54} r={4.4} /><Eye x={59} y={54} r={4.4} />
        <Ellipse cx="50" cy="67" rx="4" ry="5" fill="#1d1b26" />
        <Cheeks y={62} dx={16} />
      </>
    ),
  },
  {
    id: 'tigre', label: tr('Tigre'), bg: '#2d6a4f',
    draw: (
      <>
        <Body c="#f08c00" />
        <Circle cx="29" cy="38" r="9" fill="#f08c00" /><Circle cx="71" cy="38" r="9" fill="#f08c00" />
        <Circle cx="29" cy="38" r="4.4" fill="#fff4e6" /><Circle cx="71" cy="38" r="4.4" fill="#fff4e6" />
        <Circle cx="50" cy="61" r="27" fill="#f59f00" />
        <Path d="M50 34 L46 44 L54 44 Z M24 56 l9 2 M24 64 l9 0 M76 56 l-9 2 M76 64 l-9 0 M40 36 l3 8 M60 36 l-3 8" stroke="#1d1b26" strokeWidth="2.6" strokeLinecap="round" fill="#1d1b26" />
        <Ellipse cx="50" cy="72" rx="13" ry="10" fill="#fff4e6" />
        <Eye x={40} y={57} r={4} c="#3a2a10" /><Eye x={60} y={57} r={4} c="#3a2a10" />
        <Path d="M46 67 L54 67 L50 71 Z" fill="#e5383b" />
        <Path d="M50 71 q-3 4 -6 2 M50 71 q3 4 6 2" fill="none" stroke="#1d1b26" strokeWidth="1.6" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'hibou', label: tr('Hibou'), bg: '#264653',
    draw: (
      <>
        <Body c="#8d6e63" />
        <Path d="M23 34 L31 52 L40 42 Z M77 34 L69 52 L60 42 Z" fill="#a1887f" />
        <Ellipse cx="50" cy="60" rx="28" ry="26" fill="#a1887f" />
        <Circle cx="39" cy="57" r="11" fill="#f3e5d8" /><Circle cx="61" cy="57" r="11" fill="#f3e5d8" />
        <Eye x={39} y={57} r={5} /><Eye x={61} y={57} r={5} />
        <Path d="M46 66 L54 66 L50 73 Z" fill="#f4a261" />
        <Path d="M38 79 q3 3 6 0 M47 81 q3 3 6 0 M56 79 q3 3 6 0" fill="none" stroke="#6d4c41" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'baleine', label: tr('Baleine'), bg: '#ffd6a5',
    draw: (
      <>
        <Path d="M50 38 V24 M50 32 C48 26 43 23 38 21 M50 32 C52 26 57 23 62 21" fill="none" stroke="#3aa6dd" strokeWidth="3" strokeLinecap="round" />
        <Path d="M12 70 C12 50 30 40 50 40 C70 40 88 50 88 70 C88 88 70 100 50 100 C30 100 12 88 12 70 Z" fill="#4d7cc7" />
        <Path d="M22 78 C34 90 66 90 78 78 C76 92 64 100 50 100 C36 100 24 92 22 78 Z" fill="#dbe8fb" />
        <Eye x={38} y={64} /><Eye x={62} y={64} />
        <Smile y={73} w={6} />
        <Cheeks y={71} dx={19} />
      </>
    ),
  },
  {
    id: 'koala', label: tr('Koala'), bg: '#7fb685',
    draw: (
      <>
        <Body c="#9aa5b1" />
        <Circle cx="25" cy="43" r="14" fill="#9aa5b1" /><Circle cx="75" cy="43" r="14" fill="#9aa5b1" />
        <Circle cx="25" cy="43" r="7.5" fill="#f1c6d3" /><Circle cx="75" cy="43" r="7.5" fill="#f1c6d3" />
        <Circle cx="50" cy="61" r="26" fill="#b0bac5" />
        <Eye x={39} y={56} r={3.8} /><Eye x={61} y={56} r={3.8} />
        <Ellipse cx="50" cy="66" rx="7" ry="9" fill="#3d3d4e" />
        <Cheeks y={70} dx={18} />
        <Smile y={78} w={4} />
      </>
    ),
  },
  {
    id: 'champignon', label: tr('Champignon'), bg: '#3a5a40',
    draw: (
      <>
        <Path d="M34 58 H66 V94 C66 99 60 100 50 100 C40 100 34 99 34 94 Z" fill="#fbf3e4" />
        <Path d="M12 60 C12 36 30 20 50 20 C70 20 88 36 88 60 C88 64 84 66 78 66 H22 C16 66 12 64 12 60 Z" fill="#e63946" />
        <Circle cx="30" cy="45" r="6.5" fill="#fff" /><Circle cx="52" cy="32" r="7.5" fill="#fff" /><Circle cx="71" cy="47" r="5.5" fill="#fff" /><Circle cx="46" cy="53" r="4" fill="#fff" />
        <Eye x={43} y={78} r={3.8} /><Eye x={57} y={78} r={3.8} />
        <Smile y={86} w={4} />
        <Cheeks y={84} dx={13} />
      </>
    ),
  },
];

/** Couleur dominante d'un avatar (halo, teinte du fond de « Qui regarde ? »). */
export function artColor(id?: string | null): string | null {
  return (id && BY_ID.get(id)?.bg) || null;
}

const BY_ID = new Map(AVATAR_ART.map((a) => [a.id, a]));

/** Les anciens avatars à émoji prennent l'illustration qui leur ressemble. */
const FROM_EMOJI: Record<string, string> = {
  '🦊': 'renard', '🐼': 'panda', '🐱': 'chat', '🐶': 'chien', '🦄': 'licorne', '🦖': 'dino', '🚀': 'astronaute', '👾': 'alien',
  '🐸': 'grenouille', '🐙': 'poulpe', '🎬': 'clap', '🍿': 'popcorn', '🌟': 'etoile', '🎮': 'manette', '🌈': 'arcenciel', '⚽': 'ballon',
};

export function artOf(avatar?: { art?: string | null; icon?: string | null }): AvatarArt | null {
  const id = avatar?.art ?? (avatar?.icon ? FROM_EMOJI[avatar.icon] : undefined);
  return (id && BY_ID.get(id)) || null;
}

export function ArtSvg({ art, size }: { art: AvatarArt; size: number }) {
  return (
    <Svg viewBox="0 0 100 100" width={size} height={size}>
      <Rect width="100" height="100" fill={art.bg} />
      <Light />
      {art.draw}
    </Svg>
  );
}
