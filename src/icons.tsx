import React from 'react';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';

/** Icônes au trait (dessin 24 × 24), dans l'esprit de celles du site. */
export type IconName =
  | 'edit' | 'backspace' | 'home' | 'film' | 'tv' | 'search' | 'download' | 'user' | 'play' | 'pause' | 'plus' | 'check' | 'back' | 'close'
  | 'replay10' | 'forward10' | 'subtitles' | 'audio' | 'next' | 'trash' | 'refresh' | 'server' | 'logout' | 'globe'
  | 'chevronDown' | 'chevronRight' | 'lock' | 'offline' | 'star' | 'users' | 'calendar' | 'bell' | 'inbox' | 'send' | 'bookmark'
  | 'bookmarkCheck' | 'clapper' | 'disc' | 'monitor' | 'languages' | 'eye' | 'settings' | 'sun' | 'moon' | 'palette' | 'grid' | 'shuffle' | 'info' | 'list' | 'thumbUp' | 'thumbDown' | 'heart' | 'phone' | 'key' | 'more' | 'clock' | 'share' | 'chart' | 'shield' | 'mic'
  | 'music' | 'prev' | 'repeat' | 'repeatOne' | 'sparkles' | 'cast' | 'queue' | 'arrowUp' | 'arrowDown';

export function Icon({ name, size = 24, color = '#fff', strokeWidth = 2 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  const fill = { fill: color, stroke: color, strokeWidth: 1, strokeLinejoin: 'round' as const };
  let body: React.ReactNode;
  switch (name) {
    case 'music': body = <><Path d="M9 18V5l11-2v13" {...p} /><Circle cx={6} cy={18} r={3} {...p} /><Circle cx={17} cy={16} r={3} {...p} /></>; break;
    case 'prev': body = <><Polygon points="19,5 9,12 19,19" {...fill} /><Path d="M5 5v14" {...p} /></>; break;
    case 'repeat': body = <><Path d="M17 2l4 4-4 4" {...p} /><Path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4" {...p} /><Path d="M21 13v2a3 3 0 0 1-3 3H3" {...p} /></>; break;
    case 'repeatOne': body = <><Path d="M17 2l4 4-4 4" {...p} /><Path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4" {...p} /><Path d="M21 13v2a3 3 0 0 1-3 3H3M11 10h1v5" {...p} /></>; break;
    case 'sparkles': body = <><Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" {...p} /><Path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" {...p} /></>; break;
    case 'cast': body = <><Path d="M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6" {...p} /><Path d="M2 12a9 9 0 0 1 8 8M2 16a5 5 0 0 1 4 4M2 20h.01" {...p} /></>; break;
    case 'queue': body = <><Path d="M3 6h13M3 12h13M3 18h8" {...p} /><Path d="M16 15v6l5-3z" {...fill} /></>; break;
    case 'arrowUp': body = <Path d="M12 19V5M5 12l7-7 7 7" {...p} />; break;
    case 'arrowDown': body = <Path d="M12 5v14M19 12l-7 7-7-7" {...p} />; break;
    case 'home': body = <><Path d="M3 10.5 12 3l9 7.5" {...p} /><Path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" {...p} /></>; break;
    case 'film': body = <><Rect x={3} y={3} width={18} height={18} rx={2} {...p} /><Path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4M3 12h18" {...p} /></>; break;
    case 'more': body = <><Circle cx={5} cy={12} r={1.8} {...fill} /><Circle cx={12} cy={12} r={1.8} {...fill} /><Circle cx={19} cy={12} r={1.8} {...fill} /></>; break;
    case 'share': body = <><Circle cx={18} cy={5} r={3} {...p} /><Circle cx={6} cy={12} r={3} {...p} /><Circle cx={18} cy={19} r={3} {...p} /><Path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" {...p} /></>; break;
    case 'chart': body = <><Path d="M4 20h16M7 16v-5M12 16V6M17 16v-8" {...p} /></>; break;
    case 'shield': body = <><Path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" {...p} /><Path d="M9 12l2 2 4-4" {...p} /></>; break;
    case 'clock': body = <><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v5l3 2" {...p} /></>; break;
    case 'phone': body = <><Rect x={6} y={2} width={12} height={20} rx={2.5} {...p} /><Path d="M11 18h2" {...p} /></>; break;
    case 'key': body = <><Circle cx={8} cy={15} r={4} {...p} /><Path d="m10.8 12.2 9.2-9.2M16 7l3 3M14 9l2 2" {...p} /></>; break;
    case 'tv': body = <><Rect x={2} y={7} width={20} height={14} rx={2} {...p} /><Path d="m17 2-5 5-5-5" {...p} /></>; break;
    case 'mic': body = <><Rect x={9} y={3} width={6} height={11} rx={3} {...p} /><Path d="M5 11a7 7 0 0 0 14 0M12 18v3" {...p} /></>; break;
    case 'search': body = <><Circle cx={11} cy={11} r={7} {...p} /><Path d="m20 20-3.5-3.5" {...p} /></>; break;
    case 'download': body = <><Path d="M12 3v12M7 10l5 5 5-5" {...p} /><Path d="M5 21h14" {...p} /></>; break;
    case 'user': body = <><Circle cx={12} cy={8} r={4} {...p} /><Path d="M4 21c0-4 4-6 8-6s8 2 8 6" {...p} /></>; break;
    case 'users': body = <><Circle cx={9} cy={8} r={4} {...p} /><Path d="M2 21c0-4 3-6 7-6s7 2 7 6M16 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.7" {...p} /></>; break;
    case 'play': body = <Polygon points="7,4 20,12 7,20" {...fill} />; break;
    case 'pause': body = <><Rect x={6} y={4} width={4} height={16} rx={1} {...fill} /><Rect x={14} y={4} width={4} height={16} rx={1} {...fill} /></>; break;
    case 'plus': body = <Path d="M12 5v14M5 12h14" {...p} />; break;
    case 'sun': body = <><Circle cx={12} cy={12} r={4} {...p} /><Path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...p} /></>; break;
    case 'moon': body = <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" {...p} />; break;
    case 'palette': body = <><Path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" {...p} /><Circle cx={7.5} cy={11} r={1.2} {...fill} /><Circle cx={10} cy={7} r={1.2} {...fill} /><Circle cx={15} cy={7.5} r={1.2} {...fill} /></>; break;
    case 'grid': body = <><Rect x={3} y={3} width={7} height={7} rx={1.5} {...p} /><Rect x={14} y={3} width={7} height={7} rx={1.5} {...p} /><Rect x={3} y={14} width={7} height={7} rx={1.5} {...p} /><Rect x={14} y={14} width={7} height={7} rx={1.5} {...p} /></>; break;
    case 'shuffle': body = <Path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" {...p} />; break;
    case 'list': body = <><Path d="M9 6h11M9 12h11M9 18h11" {...p} /><Path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" {...p} /></>; break;
    case 'info': body = <><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 11v6M12 7.5v.01" {...p} /></>; break;
    case 'thumbUp': body = <><Path d="M7 10v11" {...p} /><Path d="M15 5.9 14 10h5.8a2 2 0 0 1 2 2.3l-1.4 7A2 2 0 0 1 18.4 21H7V10l4-8a3 3 0 0 1 3 3.9Z" {...p} /></>; break;
    case 'thumbDown': body = <><Path d="M17 14V3" {...p} /><Path d="M9 18.1 10 14H4.2a2 2 0 0 1-2-2.3l1.4-7A2 2 0 0 1 5.6 3H17v11l-4 8a3 3 0 0 1-3-3.9Z" {...p} /></>; break;
    case 'heart': body = <Path d="M19.5 12.6 12 20l-7.5-7.4A5 5 0 0 1 12 6a5 5 0 0 1 7.5 6.6Z" {...p} />; break;
    case 'check': body = <Path d="m5 12 5 5 9-10" {...p} />; break;
    case 'back': body = <Path d="m15 5-7 7 7 7" {...p} />; break;
    case 'close': body = <Path d="M6 6l12 12M18 6 6 18" {...p} />; break;
    case 'chevronDown': body = <Path d="m6 9 6 6 6-6" {...p} />; break;
    case 'chevronRight': body = <Path d="m9 6 6 6-6 6" {...p} />; break;
    case 'replay10': body = <><Path d="M3 12a9 9 0 1 0 3-6.7L3 8" {...p} /><Path d="M3 3v5h5" {...p} /><Path d="M10 9.5v6M13.5 9.5h2a.8.8 0 0 1 .8.8v4.4a.8.8 0 0 1-.8.8h-2a.8.8 0 0 1-.8-.8v-4.4a.8.8 0 0 1 .8-.8z" {...p} strokeWidth={strokeWidth * 0.8} /></>; break;
    case 'forward10': body = <><Path d="M21 12a9 9 0 1 1-3-6.7L21 8" {...p} /><Path d="M21 3v5h-5" {...p} /><Path d="M8.5 9.5v6M12 9.5h2a.8.8 0 0 1 .8.8v4.4a.8.8 0 0 1-.8.8h-2a.8.8 0 0 1-.8-.8v-4.4a.8.8 0 0 1 .8-.8z" {...p} strokeWidth={strokeWidth * 0.8} /></>; break;
    case 'subtitles': body = <><Rect x={3} y={5} width={18} height={14} rx={2} {...p} /><Path d="M7 15h4M14 15h3M7 11h2M12 11h5" {...p} /></>; break;
    case 'audio': body = <><Path d="M11 5 6 9H3v6h3l5 4z" {...p} /><Path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" {...p} /></>; break;
    case 'next': body = <><Polygon points="5,5 15,12 5,19" {...fill} /><Path d="M19 5v14" {...p} /></>; break;
    case 'trash': body = <><Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" {...p} /></>; break;
    case 'refresh': body = <><Path d="M20 11a8 8 0 1 0-2.3 5.7" {...p} /><Path d="M20 4v7h-7" {...p} /></>; break;
    case 'server': body = <><Rect x={3} y={4} width={18} height={7} rx={2} {...p} /><Rect x={3} y={13} width={18} height={7} rx={2} {...p} /><Path d="M7 7.5h.01M7 16.5h.01" {...p} /></>; break;
    case 'logout': body = <><Path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" {...p} /><Path d="M10 8l-4 4 4 4M6 12h10" {...p} /></>; break;
    case 'globe': body = <><Circle cx={12} cy={12} r={9} {...p} /><Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" {...p} /></>; break;
    case 'lock': body = <><Rect x={5} y={11} width={14} height={10} rx={2} {...p} /><Path d="M8 11V7a4 4 0 0 1 8 0v4" {...p} /></>; break;
    case 'offline': body = <><Path d="M2 8.8a15 15 0 0 1 4.2-2.6M10.7 5.1A15 15 0 0 1 22 8.8M5 12.5a10 10 0 0 1 3.4-2M15.5 10.6A10 10 0 0 1 19 12.5M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" {...p} /></>; break;
    case 'calendar': body = <><Rect x={3} y={5} width={18} height={16} rx={2} {...p} /><Path d="M3 10h18M8 3v4M16 3v4" {...p} /></>; break;
    case 'bell': body = <><Path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" {...p} /><Path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" {...p} /></>; break;
    case 'inbox': body = <><Path d="M22 12h-6l-2 3h-4l-2-3H2" {...p} /><Path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z" {...p} /></>; break;
    case 'send': body = <><Path d="m22 2-7 20-4-9-9-4z" {...p} /><Path d="M22 2 11 13" {...p} /></>; break;
    case 'bookmark': body = <><Path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" {...p} /><Path d="M12 7v6M9 10h6" {...p} /></>; break;
    case 'bookmarkCheck': body = <><Path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" {...p} /><Path d="m9 10 2 2 4-4" {...p} /></>; break;
    case 'clapper': body = <><Path d="M4 11h16v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" {...p} /><Path d="m4 11-.9-3.6a2 2 0 0 1 1.4-2.4l11.7-3a2 2 0 0 1 2.4 1.4L19 6.5 4 11M7.5 5.5l3 3.5M12.5 4.3l3 3.5" {...p} /></>; break;
    case 'disc': body = <><Circle cx={12} cy={12} r={9} {...p} /><Circle cx={12} cy={12} r={2.5} {...p} /></>; break;
    case 'monitor': body = <><Rect x={2} y={4} width={20} height={13} rx={2} {...p} /><Path d="M8 21h8M12 17v4M10 8.5l4 2-4 2z" {...p} /></>; break;
    case 'languages': body = <><Path d="M4 5h9M8.5 3v2M6 5c.8 3.5 3 6 6 7.5M11 5c-.8 3.5-3 6-6 7.5" {...p} /><Path d="m12 21 4.5-10L21 21M13.5 18h6" {...p} /></>; break;
    case 'eye': body = <><Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" {...p} /><Circle cx={12} cy={12} r={3} {...p} /></>; break;
    case 'settings': body = <><Path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" {...p} /><Circle cx={16} cy={6} r={2} {...p} /><Circle cx={10} cy={12} r={2} {...p} /><Circle cx={18} cy={18} r={2} {...p} /></>; break;
    case 'edit': body = <><Path d="M4 20h4L19 9l-4-4L4 16z" {...p} /><Path d="m13.5 6.5 4 4" {...p} /></>; break;
    case 'backspace': body = <><Path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" {...p} /><Path d="m12 9 6 6M18 9l-6 6" {...p} /></>; break;
    case 'star': body = <Polygon points="12,3 14.8,8.8 21,9.6 16.5,14 17.6,20.2 12,17.2 6.4,20.2 7.5,14 3,9.6 9.2,8.8" {...fill} />; break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
