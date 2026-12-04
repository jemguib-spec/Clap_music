import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { isLight } from './theme';
import { MARK } from './markData';

/** Couleurs du logo : plus soutenues sur fond clair pour rester lisibles. */
export const brandColors = (light = isLight()) =>
  light ? { a: '#f2603d', b: '#d82a5f', dot: '#e2553a' } : { a: '#ff7a59', b: '#e8366b', dot: '#ff6a4d' };

let gid = 0;

/**
 * Logo Claquette-C. Sous 40 px (ou `small`), version simplifiée sans rayures.
 * Le bras est un calque à part qui pivote sur son coin extérieur : `angle` (-20° au repos, 0° fermé)
 * peut être une valeur animée, avec le pilote natif.
 */
export function ClapMark({ size = 28, small, angle, closed, light, style }: {
  size?: number; small?: boolean; angle?: Animated.Value; closed?: boolean; light?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const id = useRef(`cm${++gid}`).current;
  const m = (small ?? size < 40) ? MARK.small : MARK.big;
  const c = brandColors(light);
  // Rotation autour du pivot : on se place sur le pivot, on tourne, on revient.
  const dx = ((m.pivot[0] - 50) / 100) * size;
  const dy = ((m.pivot[1] - 50) / 100) * size;
  const rotate = angle ? angle.interpolate({ inputRange: [-360, 360], outputRange: ['-360deg', '360deg'] }) : `${closed ? 0 : MARK.open}deg`;
  return (
    <View style={[{ width: size, height: size }, style]} accessibilityLabel="Clap" accessible>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={m.grad[0]} y1={m.grad[1]} x2={m.grad[2]} y2={m.grad[3]}>
            <Stop offset="0" stopColor={c.a} />
            <Stop offset="1" stopColor={c.b} />
          </LinearGradient>
        </Defs>
        <Path d={m.base} fill={`url(#${id})`} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: dx }, { translateY: dy }, { rotate }, { translateX: -dx }, { translateY: -dy }] }]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Path d={m.arm} fill={c.a} />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Nom « clap. » avec le point de couleur. */
export function Wordmark({ style, light, dotStyle }: { style?: StyleProp<TextStyle>; light?: boolean; dotStyle?: StyleProp<TextStyle> }) {
  return (
    <Text style={[styles.word, style]} accessibilityLabel="Clap">
      clap<Text style={[{ color: brandColors(light).dot }, dotStyle]}>.</Text>
    </Text>
  );
}

// L'animation ne joue qu'une fois par lancement de l'appli (pas à chaque chargement de profil).
let played = false;
export const splashPlayed = () => played;

const ease = (a: number, b: number, c: number, d: number) => Easing.bezier(a, b, c, d);
const step = (v: Animated.Value, toValue: number, duration: number, easing: (t: number) => number) =>
  Animated.timing(v, { toValue, duration, easing, useNativeDriver: true });

/**
 * Démarrage : le logo de l'icône (bras levé) prend son élan, retombe d'un coup sec, rebondit un peu,
 * puis « clap. » apparaît sous le logo. Environ 1 s. Moins d'animations demandées : fondu simple, bras déjà fermé.
 * `onDone` est appelé quand l'animation est finie (tout de suite si elle a déjà joué).
 */
export function ClapSplash({ size = 96, onDone }: { size?: number; onDone?: () => void }) {
  const [first] = useState(() => !played);
  const angle = useRef(new Animated.Value(first ? MARK.open : 0)).current;
  const squash = useRef(new Animated.Value(0)).current;
  const sparks = useRef(new Animated.Value(0)).current;
  const word = useRef(new Animated.Value(first ? 0 : 1)).current;
  const dot = useRef(new Animated.Value(first ? 0 : 1)).current;
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!first) { done.current?.(); return; }
    played = true;
    let alive = true;
    let anim: Animated.CompositeAnimation | null = null;
    void Promise.resolve().then(() => AccessibilityInfo.isReduceMotionEnabled()).catch(() => false).then((reduce) => {
      if (!alive) return;
      if (reduce) {
        angle.setValue(0);
        dot.setValue(1);
        anim = step(word, 1, 250, Easing.out(Easing.quad));
      } else {
        const impact = Animated.parallel([
          Animated.sequence([step(squash, 1, 50, ease(0, 0, 0.3, 1)), step(squash, 0, 140, ease(0.3, 0, 0.3, 1))]),
          Animated.sequence([step(sparks, 1, 40, Easing.out(Easing.quad)), step(sparks, 0, 180, Easing.linear)]),
          Animated.sequence([Animated.delay(20), step(word, 1, 260, ease(0.2, 0.8, 0.3, 1))]),
          Animated.sequence([Animated.delay(120), Animated.spring(dot, { toValue: 1, friction: 4, tension: 160, useNativeDriver: true })]),
        ]);
        anim = Animated.sequence([
          Animated.delay(120),
          step(angle, -38, 220, ease(0.3, 0, 0.25, 1)),
          step(angle, 0, 160, ease(0.6, 0, 1, 0.6)),
          Animated.parallel([
            impact,
            Animated.sequence([
              step(angle, -7, 80, ease(0, 0, 0.3, 1)),
              step(angle, 0, 80, ease(0.6, 0, 1, 1)),
              step(angle, -1.6, 50, ease(0, 0, 0.4, 1)),
              step(angle, 0, 50, ease(0.6, 0, 1, 1)),
            ]),
          ]),
          Animated.delay(120),
        ]);
      }
      anim.start(() => { if (alive) done.current?.(); });
    });
    return () => { alive = false; anim?.stop(); };
  }, [first, angle, squash, sparks, word, dot]);

  const c = brandColors();
  const scaleY = squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] });
  const scaleX = squash.interpolate({ inputRange: [0, 1], outputRange: [1, 0.955] });
  const shift = squash.interpolate({ inputRange: [0, 1], outputRange: [0, size * 0.02] });
  return (
    <View style={styles.splash}>
      <Animated.View style={{ width: size, height: size, transform: [{ translateY: shift }, { scaleX }, { scaleY }] }}>
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: sparks, transform: [{ scale: sparks.interpolate({ inputRange: [0, 1], outputRange: [1.3, 1] }) }] }]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Path d={MARK.sparks} stroke={c.a} strokeWidth={MARK.sparkWidth} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
        <ClapMark size={size} angle={angle} />
      </Animated.View>
      {/* Le nom est posé sous le logo sans le décaler : le logo reste au centre, comme sur l'écran de lancement d'Android. */}
      <Animated.View style={[styles.under, { top: size + 14, opacity: word, transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
        <Text style={[styles.word, { fontSize: Math.round(size * 0.34), color: isLight() ? '#23242c' : '#e9eaf0' }]} accessibilityLabel="Clap">
          clap
          <Animated.Text style={{ color: c.dot, opacity: dot }}>.</Animated.Text>
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  word: { fontWeight: '900', letterSpacing: -1 },
  splash: { alignItems: 'center' },
  under: { position: 'absolute', left: -200, right: -200, alignItems: 'center' },
});
