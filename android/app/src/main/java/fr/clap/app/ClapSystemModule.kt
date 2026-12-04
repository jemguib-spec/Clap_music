package fr.clap.app

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.speech.RecognizerIntent
import androidx.tvprovider.media.tv.TvContractCompat
import androidx.tvprovider.media.tv.WatchNextProgram
import android.view.HapticFeedbackConstants
import android.view.ViewTreeObserver
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.ReactApplication
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.IllegalViewOperationException
import com.facebook.react.uimanager.UIManagerHelper
import com.facebook.react.uimanager.ViewManager

/**
 * Petits services natifs : plein écran et image dans l'image du lecteur, retour haptique, couleur des barres système,
 * rechargement de l'interface (changement de thème), recherche vocale et rangée « Continuer à regarder » d'Android TV.
 */
class ClapSystemModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName(): String = "ClapSystem"

  // ---------- Recherche vocale : la fenêtre « Parlez » du système (micro de la télécommande ou du téléphone) ----------
  private var voicePromise: Promise? = null

  init {
    context.addActivityEventListener(object : BaseActivityEventListener() {
      override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode != VOICE_REQUEST) return
        val promise = voicePromise ?: return
        voicePromise = null
        val text = if (resultCode == Activity.RESULT_OK) data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull() else null
        promise.resolve(text)
      }
    })
  }

  private fun voiceIntent(language: String?) = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH)
    putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
    if (!language.isNullOrEmpty()) putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
  }

  override fun getConstants(): Map<String, Any> = mapOf(
    "voiceSearch" to (reactApplicationContext.packageManager.resolveActivity(voiceIntent(null), 0) != null),
  )

  /** Écoute une phrase et rend le texte reconnu (null si annulé ou rien compris). */
  @ReactMethod
  fun listen(prompt: String, language: String, promise: Promise) {
    val activity = currentActivity ?: return promise.resolve(null)
    voicePromise?.resolve(null)
    voicePromise = promise
    val intent = voiceIntent(language).putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
    try {
      activity.startActivityForResult(intent, VOICE_REQUEST)
    } catch (e: Exception) {
      voicePromise = null
      promise.resolve(null)
    }
  }

  // ---------- Android TV : la rangée « Continuer à regarder » de l'écran d'accueil (Watch Next) ----------
  /**
   * Remplace les entrées de Clap dans la rangée par celles de « Reprendre ». Une entrée que la personne a retirée
   * de la rangée n'y est pas remise. Rien sur un téléphone, ni avant Android 8.
   */
  @ReactMethod
  fun setWatchNext(items: ReadableArray) {
    val ctx = reactApplicationContext
    if (Build.VERSION.SDK_INT < 26 || !ctx.packageManager.hasSystemFeature(PackageManager.FEATURE_LEANBACK)) return
    val wanted = (0 until items.size()).mapNotNull { items.getMap(it) }
    Thread {
      try {
        val resolver = ctx.contentResolver
        val existing = HashMap<String, Pair<Long, Boolean>>()
        resolver.query(
          TvContractCompat.WatchNextPrograms.CONTENT_URI,
          arrayOf(COL_ID, COL_PROVIDER_ID, COL_BROWSABLE),
          null, null, null,
        )?.use { c ->
          while (c.moveToNext()) {
            val key = c.getString(1) ?: continue
            existing[key] = Pair(c.getLong(0), c.getInt(2) != 0)
          }
        }
        val keep = HashSet<String>()
        for (m in wanted) {
          val key = m.getString("key") ?: continue
          val uri = m.getString("uri") ?: continue
          keep.add(key)
          val found = existing[key]
          if (found != null && !found.second) continue
          val episode = m.getString("kind") == "episode"
          val builder = WatchNextProgram.Builder()
            .setType(if (episode) TYPE_TV_EPISODE else TYPE_MOVIE)
            .setWatchNextType(if (m.hasKey("upNext") && m.getBoolean("upNext")) TvContractCompat.WatchNextPrograms.WATCH_NEXT_TYPE_NEXT else TvContractCompat.WatchNextPrograms.WATCH_NEXT_TYPE_CONTINUE)
            .setLastEngagementTimeUtcMillis(m.getDouble("at").toLong())
            .setTitle(m.getString("title"))
            .setIntentUri(Uri.parse(uri))
            .setInternalProviderId(key)
            .setPosterArtAspectRatio(ASPECT_RATIO_16_9)
            .setLastPlaybackPositionMillis(m.getDouble("position").toInt())
            .setDurationMillis(m.getDouble("duration").toInt())
          m.getString("image")?.let { builder.setPosterArtUri(Uri.parse(it)) }
          if (episode) {
            m.getString("episodeTitle")?.let { builder.setEpisodeTitle(it) }
            if (m.hasKey("season")) builder.setSeasonNumber(m.getInt("season"))
            if (m.hasKey("episode")) builder.setEpisodeNumber(m.getInt("episode"))
          }
          val values = builder.build().toContentValues()
          if (found != null) resolver.update(TvContractCompat.buildWatchNextProgramUri(found.first), values, null, null)
          else resolver.insert(TvContractCompat.WatchNextPrograms.CONTENT_URI, values)
        }
        for ((key, row) in existing) {
          if (key !in keep) resolver.delete(TvContractCompat.buildWatchNextProgramUri(row.first), null, null)
        }
      } catch (e: Exception) {
        // Lanceur sans rangée « Continuer à regarder » (ou qui la refuse) : rien à faire.
      }
    }.start()
  }

  /**
   * Télé : donne le focus de la télécommande à cette vue (retour sur la carte d'où l'on venait).
   * Si la page qui la contient vient d'être réaffichée, on attend qu'elle soit de nouveau à l'écran.
   */
  @ReactMethod
  fun focusView(tag: Int) {
    UiThreadUtil.runOnUiThread {
      val view = try {
        UIManagerHelper.getUIManagerForReactTag(reactApplicationContext, tag)?.resolveView(tag)
      } catch (e: IllegalViewOperationException) { null } ?: return@runOnUiThread
      if (view.isAttachedToWindow && view.isShown) { view.requestFocus(); return@runOnUiThread }
      view.viewTreeObserver.addOnGlobalLayoutListener(object : ViewTreeObserver.OnGlobalLayoutListener {
        override fun onGlobalLayout() {
          if (!view.isShown) return
          view.viewTreeObserver.removeOnGlobalLayoutListener(this)
          view.requestFocus()
        }
      })
    }
  }

  /** Lecteur du téléphone : autorise (format de la vidéo) ou retire (0, 0) l'image dans l'image en quittant l'appli. */
  @ReactMethod
  fun setPictureInPicture(width: Int, height: Int) {
    val activity = currentActivity as? MainActivity ?: return
    activity.runOnUiThread { activity.setPictureInPicture(width, height) }
  }

  @ReactMethod
  fun setImmersive(on: Boolean) {
    val activity = currentActivity ?: return
    activity.runOnUiThread {
      val window = activity.window
      val controller = WindowCompat.getInsetsController(window, window.decorView)
      if (on) {
        controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
      } else {
        controller.show(WindowInsetsCompat.Type.systemBars())
      }
    }
  }

  // ---------- Sons d'interface (télé) : petits sons courts, joués sans délai par SoundPool ----------
  private var pool: android.media.SoundPool? = null
  private val sounds = HashMap<String, Int>()

  private fun soundPool(): android.media.SoundPool {
    pool?.let { return it }
    val attrs = android.media.AudioAttributes.Builder()
      .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
      .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val p = android.media.SoundPool.Builder().setMaxStreams(3).setAudioAttributes(attrs).build()
    sounds["move"] = p.load(reactApplicationContext, R.raw.clap_move, 1)
    sounds["select"] = p.load(reactApplicationContext, R.raw.clap_select, 1)
    sounds["back"] = p.load(reactApplicationContext, R.raw.clap_back, 1)
    pool = p
    return p
  }

  /** Prépare les sons (le premier chargement prend un instant). */
  @ReactMethod
  fun preloadUiSounds() {
    soundPool()
  }

  /** Joue un son d'interface : « move » (déplacement), « select » (validation), « back » (retour). */
  @ReactMethod
  fun uiSound(kind: String, volume: Double) {
    val p = soundPool()
    val id = sounds[kind] ?: return
    val v = volume.toFloat().coerceIn(0f, 1f)
    p.play(id, v, v, 1, 0, 1f)
  }

  /** Vibration très courte du système (comme les touches du clavier) : « tick », « tap » ou « confirm ». */
  @ReactMethod
  fun haptic(kind: String) {
    val activity = currentActivity ?: return
    activity.runOnUiThread {
      val effect = when (kind) {
        "tick" -> HapticFeedbackConstants.CLOCK_TICK
        "confirm" -> if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.VIRTUAL_KEY
        "long" -> HapticFeedbackConstants.LONG_PRESS
        else -> HapticFeedbackConstants.VIRTUAL_KEY
      }
      activity.window.decorView.performHapticFeedback(effect)
    }
  }

  /** Icônes sombres (thème clair) ou claires (thème sombre) dans les barres d'état et de navigation, et fond de la barre de navigation. */
  @ReactMethod
  fun setSystemBars(light: Boolean, navColor: Double) {
    val activity = currentActivity ?: return
    activity.runOnUiThread {
      val window = activity.window
      val controller = WindowCompat.getInsetsController(window, window.decorView)
      controller.isAppearanceLightStatusBars = light
      controller.isAppearanceLightNavigationBars = light
      @Suppress("DEPRECATION")
      window.navigationBarColor = navColor.toLong().toInt()
    }
  }

  /** Recharge l'interface (le code JavaScript), pour appliquer un autre thème. */
  @ReactMethod
  fun reload() {
    val app = reactApplicationContext.applicationContext as? ReactApplication ?: return
    UiThreadUtil.runOnUiThread { app.reactNativeHost.reactInstanceManager.recreateReactContextInBackground() }
  }
}

private const val VOICE_REQUEST = 4242
// Colonnes et valeurs de la rangée « Continuer à regarder » (TvContract) : noms et nombres fixés par Android.
private const val COL_ID = "_id"
private const val COL_PROVIDER_ID = "internal_provider_id"
private const val COL_BROWSABLE = "browsable"
private const val TYPE_MOVIE = 0
private const val TYPE_TV_EPISODE = 3
private const val ASPECT_RATIO_16_9 = 0

class ClapSystemPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> = listOf(ClapSystemModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
