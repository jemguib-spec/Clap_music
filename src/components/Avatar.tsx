import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { url } from '../api';
import type { User } from '../types';
import { ArtSvg, artColor, artOf } from './avatarArt';

/** Mêmes couleurs que le site (une teinte franche par profil) ; une couleur inconnue prend celle par défaut. */
export const AVATAR_COLORS: Record<string, [string, string]> = {
  coral: ['#ff7a5c', '#e8455f'],
  amber: ['#f6b23e', '#e98a2b'],
  lime: ['#8cc46b', '#4f9a62'],
  teal: ['#3cb4a6', '#1f7f86'],
  sky: ['#5b9df5', '#4a6fe0'],
  violet: ['#a68af2', '#7a5be0'],
  pink: ['#f07fb0', '#d24f8e'],
  slate: ['#8f9bb0', '#5d6880'],
};

/** Couleur principale d'un avatar (halo du profil choisi, teinte du fond de « Qui regarde ? »). */
export function avatarHue(user?: User | null): string {
  return artColor(artOf(user?.avatar)?.id) ?? (AVATAR_COLORS[user?.avatar?.color ?? 'coral'] ?? AVATAR_COLORS.coral)[0];
}

/**
 * Pastille d'un profil, comme sur le site : sa photo, sinon son illustration de la galerie (les anciens émojis
 * prennent l'illustration qui leur ressemble), sinon son initiale (droite et grasse) sur sa couleur, avec une lumière douce.
 */
export function Avatar({ user, size = 40 }: { user: User; size?: number }) {
  const [broken, setBroken] = useState(false);
  const photo = user.avatar?.photo && !broken ? url(`/api/avatar/${user.id}?v=${user.avatar.photo}`) : null;
  const [a, b] = AVATAR_COLORS[user.avatar?.color ?? 'coral'] ?? AVATAR_COLORS.coral;
  const art = artOf(user.avatar);
  const radius = size * 0.26;
  return (
    <LinearGradient colors={[a, b]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={[styles.base, { width: size, height: size, borderRadius: radius }]}>
      {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} onError={() => setBroken(true)} />
        : art ? <ArtSvg art={art} size={size} />
          : (
            <>
              <Svg viewBox="0 0 100 100" width={size} height={size} style={StyleSheet.absoluteFill}>
                <Circle cx="22" cy="18" r="42" fill="#fff" opacity={0.12} />
                <Circle cx="88" cy="96" r="30" fill="#000" opacity={0.08} />
              </Svg>
              <Text style={[styles.letter, { fontSize: size * 0.46, textShadowRadius: size * 0.06, textShadowOffset: { width: 0, height: Math.max(1, size * 0.02) } }]}>
                {(user.username || '?').charAt(0).toUpperCase()}
              </Text>
            </>
          )}
      {/* Fin liseré intérieur : détache l'avatar du fond. */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ring, { borderRadius: radius }]} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  letter: { color: '#fff', fontWeight: '700', textShadowColor: 'rgba(0,0,0,0.18)' },
  ring: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.12)' },
});
