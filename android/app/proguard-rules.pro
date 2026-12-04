# Règles R8 de l'appli (la version publiée est réduite et optimisée).
# React Native et ses dépendances Android (OkHttp, Media3…) apportent leurs propres règles ;
# on garde en plus le code natif appelé par nom (modules et vues des bibliothèques React Native).

# Module natif de l'appli (appelé depuis JavaScript).
-keep class fr.clap.app.** { *; }

# Bibliothèques React Native (modules, vues et événements créés ou lus par réflexion).
-keep class com.brentvatne.** { *; }
-keep class com.horcrux.svg.** { *; }
-keep class com.BV.LinearGradient.** { *; }
-keep class com.reactnativecommunity.asyncstorage.** { *; }
-keep class com.reactnativecommunity.cookies.** { *; }
-keep class com.rnfs.** { *; }
-keep class com.eko.** { *; }
-keep class com.th3rdwave.safeareacontext.** { *; }
-keep class org.wonday.orientation.** { *; }

# MMKV (téléchargements en arrière-plan) : appelé depuis son code natif.
-keep class com.tencent.mmkv.** { *; }
