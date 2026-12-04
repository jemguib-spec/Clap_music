package fr.clap.app

import android.app.PictureInPictureParams
import android.app.UiModeManager
import android.content.pm.PackageManager
import android.content.res.Configuration
import android.os.Build
import android.os.Bundle
import android.util.Rational
import androidx.annotation.RequiresApi
import android.view.KeyEvent
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import java.lang.ref.WeakReference
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.modules.core.DeviceEventManagerModule
import androidx.lifecycle.Lifecycle
import com.reactnative.googlecast.api.RNGCCastContext

class MainActivity : ReactActivity() {

  /** Dernière vue qui a eu le focus de la télécommande (pour le lui rendre s'il se perd). */
  private var lastFocused: WeakReference<View>? = null

  override fun getMainComponentName(): String = "ClapApp"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    // null : l'état de React Native n'est pas restauré par Android (recommandé par React Native).
    super.onCreate(null)
    // Télé : l'écran ne se met pas en veille pendant un film.
    val ui = getSystemService(UI_MODE_SERVICE) as UiModeManager
    if (ui.currentModeType == Configuration.UI_MODE_TYPE_TELEVISION) {
      window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
      window.decorView.viewTreeObserver.addOnGlobalFocusChangeListener { _, now -> if (now != null) lastFocused = WeakReference(now) }
    } else {
      // Téléphone : Google Cast démarre ici pour trouver les Chromecast du réseau (sans effet sans les services Google).
      RNGCCastContext.getSharedInstance(this)
    }
  }

  // ---------- Image dans l'image (téléphone) ----------
  /** Format de la vidéo en cours quand le lecteur autorise l'image dans l'image ; null sinon. */
  private var pipAspect: Rational? = null

  private val pipSupported: Boolean
    get() = packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)

  /** Le lecteur autorise (largeur et hauteur de la vidéo) ou retire (0, 0) le passage en petite fenêtre en quittant l'appli. */
  fun setPictureInPicture(width: Int, height: Int) {
    // Android refuse un format plus étiré que 2,39:1 dans un sens ou dans l'autre.
    pipAspect = if (width > 0 && height > 0) {
      val ratio = (width.toDouble() / height).coerceIn(1 / 2.39, 2.39)
      Rational((ratio * 1000).toInt(), 1000)
    } else null
    if (Build.VERSION.SDK_INT >= 26 && pipSupported) setPictureInPictureParams(pipParams())
  }

  @RequiresApi(26)
  private fun pipParams(): PictureInPictureParams {
    val builder = PictureInPictureParams.Builder()
    pipAspect?.let { builder.setAspectRatio(it) }
    // Android 12 et plus : le système passe lui-même en petite fenêtre, avec une animation fluide.
    if (Build.VERSION.SDK_INT >= 31) builder.setAutoEnterEnabled(pipAspect != null).setSeamlessResizeEnabled(true)
    return builder.build()
  }

  override fun onUserLeaveHint() {
    super.onUserLeaveHint()
    if (Build.VERSION.SDK_INT in 26..30 && pipAspect != null && pipSupported) enterPictureInPictureMode(pipParams())
  }

  override fun onPictureInPictureModeChanged(isInPictureInPictureMode: Boolean, newConfig: Configuration) {
    super.onPictureInPictureModeChanged(isInPictureInPictureMode, newConfig)
    // Petite fenêtre fermée (croix ou glissée hors de l'écran) : l'activité est déjà arrêtée à ce moment-là.
    val state = when {
      isInPictureInPictureMode -> "active"
      lifecycle.currentState == Lifecycle.State.CREATED -> "closed"
      else -> "expanded"
    }
    reactInstanceManager.currentReactContext
      ?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      ?.emit("clapPictureInPicture", state)
  }

  /**
   * Télé : si plus aucune vue n'a le focus (un écran ou un calque vient de disparaître, l'économiseur
   * d'écran par exemple), Android ne transmet plus les touches à l'interface et la télécommande semble
   * ne plus marcher. On rend alors le focus à la dernière vue sélectionnée, ou à la première venue.
   */
  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    val focus = currentFocus
    val lost = focus == null || !focus.isShown || focus is com.facebook.react.ReactRootView
    if (event.action == KeyEvent.ACTION_DOWN && lost && event.keyCode != KeyEvent.KEYCODE_BACK) {
      val last = lastFocused?.get()
      val restored = last != null && last.isAttachedToWindow && last.isShown && last.requestFocus()
      if (!restored) (findViewById<View>(android.R.id.content) as? ViewGroup)?.requestFocus(View.FOCUS_DOWN)
      if (currentFocus != null && currentFocus !== focus) return true
    }
    return super.dispatchKeyEvent(event)
  }
}
