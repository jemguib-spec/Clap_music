import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, type ImageProps, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from './theme';

/** Courbe douce des animations (la même que le site). */
export const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

/** Image qui apparaît en fondu une fois chargée (plus de « flash » d'affiche). */
export function FadeImage(props: ImageProps) {
  const o = useRef(new Animated.Value(0)).current;
  return (
    <Animated.Image
      {...props}
      style={[props.style, { opacity: o }]}
      onLoad={(e) => { Animated.timing(o, { toValue: 1, duration: 260, easing: EASE, useNativeDriver: true }).start(); props.onLoad?.(e); }}
    />
  );
}

/** Entrée d'un écran : glisse depuis la droite en fondu (ou fondu seul pour le lecteur). */
export function ScreenEnter({ children, fade, style }: { children: React.ReactNode; fade?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: fade ? 220 : 320, easing: EASE, useNativeDriver: true }).start();
  }, [t, fade]);
  const transform = fade ? [] : [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [48, 0] }) }];
  return <Animated.View style={[{ flex: 1, opacity: t, transform }, style]}>{children}</Animated.View>;
}

/** Fondu à l'apparition (changement d'onglet, contenu chargé). */
export function FadeIn({ children, style, delay = 0, rise = 12 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; delay?: number; rise?: number }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 360, delay, easing: EASE, useNativeDriver: true }).start();
  }, [t, delay]);
  return (
    <Animated.View style={[style, { opacity: t, transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [rise, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}

/** Bloc gris qui « respire » pendant le chargement. */
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [t]);
  return <Animated.View style={[styles.skeleton, style, { opacity: t.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0.9] }) }]} />;
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: colors.ink800, borderRadius: 10 },
});

/** Image qui avance très lentement (effet « Ken Burns ») : l'accueil et les fiches prennent vie. */
export function KenBurns({ children, style, active = true }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; active?: boolean }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 18000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 18000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [t, active]);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style, {
      transform: [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1.02, 1.1] }) }, { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }],
    }]}>
      {children}
    </Animated.View>
  );
}

/** Petite confirmation qui glisse depuis le bas (« Ajouté à Ma liste »). */
type ToastMsg = { text: string; icon?: string; id: number };
let toastSink: ((m: ToastMsg) => void) | null = null;
let toastSeq = 0;
export function toast(text: string, icon?: string) {
  toastSink?.({ text, icon, id: ++toastSeq });
}
export function useToastSink(sink: (m: ToastMsg) => void) {
  useEffect(() => {
    toastSink = sink;
    return () => { if (toastSink === sink) toastSink = null; };
  }, [sink]);
}
