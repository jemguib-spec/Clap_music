// Dégradé linéaire en CSS (react-native-linear-gradient n'existe pas dans le navigateur).
import React from 'react';
import { View } from 'react-native';
export default function LinearGradient({ colors = [], locations, start = { x: 0.5, y: 0 }, end = { x: 0.5, y: 1 }, style, children, ...rest }) {
  const angle = Math.atan2(end.x - start.x, -(end.y - start.y)) * 180 / Math.PI;
  const stops = colors.map((c, i) => `${c} ${((locations ? locations[i] : i / Math.max(1, colors.length - 1)) * 100).toFixed(1)}%`).join(', ');
  return React.createElement(View, { ...rest, style: [style, { backgroundImage: `linear-gradient(${angle}deg, ${stops})` }] }, children);
}
