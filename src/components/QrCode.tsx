import React, { useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { qrMatrix } from '../qr';

/** QR code dessiné en SVG (un seul tracé : léger même sur une petite télé). */
export function QrCode({ text, size }: { text: string; size: number }) {
  const { path, n } = useMemo(() => {
    const m = qrMatrix(text);
    let d = '';
    m.forEach((row, y) => row.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    return { path: d, n: m.length };
  }, [text]);
  const pad = 2;
  return (
    <Svg width={size} height={size} viewBox={`${-pad} ${-pad} ${n + pad * 2} ${n + pad * 2}`}>
      <Rect x={-pad} y={-pad} width={n + pad * 2} height={n + pad * 2} fill="#fff" />
      <Path d={path} fill="#000" />
    </Svg>
  );
}
