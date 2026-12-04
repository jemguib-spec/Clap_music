# 🎵 Clap Musique

L'appli de musique de [Clap](https://github.com/jemguib-spec/Clap), votre serveur de films, de séries et maintenant de musique.
Une seule appli native, écrite en React Native (TypeScript), pour :

- iPhone et iPad ;
- téléphones et tablettes Android ;
- Android TV / Google TV.

Elle reprend la base de l'appli Clap (connexion, appairage de la télé par code ou QR code, « Qui écoute ? »,
apparence claire / sombre, langue, appareils connectés, double authentification) et parle à l'API musique du serveur.

## Prérequis côté serveur

- Clap **4.25** ou plus récent.
- La musique activée par l'administrateur : *Réglages › Musique* dans la console, puis une bibliothèque de type « Musique ».
  Si elle est désactivée, l'appli l'explique et propose de réessayer.

## Ce que fait l'appli

- **Écouter** : vos derniers morceaux, écouté récemment, vos playlists, ajoutés récemment, les styles, à redécouvrir ; tout en aléatoire d'un geste.
- **Bibliothèque** : albums (tri par artiste, titre, ajout, année), artistes, playlists, styles.
- **Recherche** sans tenir compte des accents ; les styles à parcourir en attendant la frappe.
- **Playlists** : créer, renommer, partager avec les autres profils, supprimer ; ajouter un morceau (⋯) ou un album entier ; monter, descendre, retirer.
- **Playlists automatiques** depuis un style : ordre (mélangé, plus écoutés, derniers ajoutés, par année), nombre de morceaux, années. Elles suivent la bibliothèque.
- **Lecteur** (react-native-track-player) : lecture en arrière-plan, écran verrouillé, notification Android, casque Bluetooth ;
  file d'attente (lire ensuite, ajouter, réordonner, retirer), aléatoire, répétition, **minuterie de sommeil** (15 à 90 min avec baisse douce du son, ou fin du morceau).
- **Diffusion** : Chromecast sur Android (le serveur donne une adresse signée par morceau, le téléphone devient la télécommande), AirPlay sur iPhone.
- **Qualité d'écoute** (Profil) : fichier d'origine, AAC 256 ou 128 kb/s pour les données mobiles. Les formats que l'appareil ne lit pas (ALAC, Opus sur iPhone…) sont convertis par le serveur.
- **Télé** : menu latéral, tout à la télécommande, petit lecteur en bas à droite, grand lecteur avec la pochette.

## Aperçu sans téléphone

```
cd preview && npm ci && node build.mjs
TLS_CERT=cert.pem TLS_KEY=key.pem node serve.mjs     # l'appli n'accepte qu'un serveur HTTPS sur le port 443
BASE=https://localhost/ node shots.mjs captures       # captures téléphone, tablette, télé
```

Paramètres de l'aperçu : `?tv=1`, `?theme=light`, `?tab=library|search|account`, `?open=album:1|playlist:2|style:Jazz|nowPlaying|queue`, `?playing=1`, `?off=1`, `?login=1`.

## Construire

- Android : `npm ci && cd android && ./gradlew assembleRelease` (identifiant `fr.clap.music`).
- iPhone : `cd ios && pod install`, puis Xcode (identifiant `fr.clap.music`, mode arrière-plan « audio » déjà déclaré).
- Apple TV : pas encore (il faudra la variante react-native-tvos).
