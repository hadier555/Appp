package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Color as AndroidColor
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Message
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.displayCutoutPadding
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.unity3d.ads.IUnityAdsInitializationListener
import com.unity3d.ads.IUnityAdsLoadListener
import com.unity3d.ads.IUnityAdsShowListener
import com.unity3d.ads.UnityAds
import com.unity3d.ads.UnityAdsShowOptions
import com.unity3d.services.banners.BannerErrorInfo
import com.unity3d.services.banners.BannerView
import com.unity3d.services.banners.UnityBannerSize
import java.io.IOException

private const val ASSET_HOST = "appassets.androidplatform.net"
private const val ENTRY_URL = "https://$ASSET_HOST/assets/index.html"

private const val UNITY_TAG = "UnityAdsGM"
private const val UNITY_GAME_ID = "800544990"
private const val PLACEMENT_BANNER = "Banner"
private const val PLACEMENT_INTERSTITIAL = "Inter_ad"
private const val PLACEMENT_REWARDED = "Rewarded_ads"
private const val BANNER_HEIGHT_DP = 50
private const val BANNER_GAP_DP = 6
private const val BANNER_TOTAL_HEIGHT_DP = BANNER_HEIGHT_DP + BANNER_GAP_DP
private const val BANNER_REFRESH_MS = 40_000L
private const val BANNER_LOAD_TIMEOUT_MS = 15_000L
private const val BOTTOM_NAV_OFFSET_DP = 72

private fun Activity.hideSystemBarsImmersive() {
  WindowCompat.setDecorFitsSystemWindows(window, false)
  if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
    val lp = window.attributes
    lp.layoutInDisplayCutoutMode =
      WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
    window.attributes = lp
  }
  val controller = WindowCompat.getInsetsController(window, window.decorView)
  controller.systemBarsBehavior =
    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
  controller.hide(WindowInsetsCompat.Type.systemBars())
}

class MainActivity : ComponentActivity() {
  private var pendingTargetScreen: String? = null
  private var pendingTargetModeId: String? = null
  private var onNotifTargetListener: ((String, String) -> Unit)? = null
  private var onNotifPrefsChangedListener: (() -> Unit)? = null

  private val notifPermissionLauncher =
    registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
      if (granted) {
        GameNotificationManager.ensureChannels(this)
        val wantsTest = GameNotificationManager.consumePendingTestAfterPermission(this)
        if (wantsTest) {
          GameNotificationManager.postNextReminder(this, isTest = true)
        } else {
          GameNotificationManager.postWelcomeNotificationIfNeeded(this)
        }
        if (GameNotificationManager.isEnabled(this)) {
          GameNotificationManager.ensureScheduled(this)
        }
      } else {
        GameNotificationManager.setPendingTestAfterPermission(this, false)
      }
      onNotifPrefsChangedListener?.invoke()
    }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    GameNotificationManager.ensureChannels(this)
    if (GameNotificationManager.hasPermission(this)) {
      GameNotificationManager.onAppOpenedOrResumed(this)
    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      // Prompt once at launch so real Android reminders can be delivered
      window.decorView.postDelayed({
        if (!isFinishing && !isDestroyed && !GameNotificationManager.hasPermission(this)) {
          requestNotifPermission()
        }
      }, 1400L)
    }
    captureLaunchIntent(intent)

    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
    )
    hideSystemBarsImmersive()
    setContent {
      MaterialTheme {
        GameMasterHost(activity = this, onExitApp = { finish() })
      }
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    captureLaunchIntent(intent)
  }

  private fun captureLaunchIntent(intent: Intent?) {
    val screen = intent?.getStringExtra(GameNotificationManager.EXTRA_OPEN_SCREEN)?.takeIf { it.isNotBlank() }
    val modeId = intent?.getStringExtra(GameNotificationManager.EXTRA_OPEN_MODE_ID).orEmpty()
    if (screen != null) {
      pendingTargetScreen = screen
      pendingTargetModeId = modeId
      intent?.removeExtra(GameNotificationManager.EXTRA_OPEN_SCREEN)
      intent?.removeExtra(GameNotificationManager.EXTRA_OPEN_MODE_ID)
      onNotifTargetListener?.invoke(screen, modeId)
    }
  }

  fun setNotificationCallbacks(
    onTarget: ((String, String) -> Unit)?,
    onPrefsChanged: (() -> Unit)?,
  ) {
    onNotifTargetListener = onTarget
    onNotifPrefsChangedListener = onPrefsChanged
  }

  fun consumePendingTarget(): Pair<String, String>? {
    val s = pendingTargetScreen ?: return null
    val m = pendingTargetModeId.orEmpty()
    pendingTargetScreen = null
    pendingTargetModeId = null
    return s to m
  }

  fun requestNotifPermission() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      val permGranted =
        androidx.core.content.ContextCompat.checkSelfPermission(
          this,
          Manifest.permission.POST_NOTIFICATIONS,
        ) == android.content.pm.PackageManager.PERMISSION_GRANTED
      if (!permGranted) {
        notifPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
      } else if (!GameNotificationManager.hasPermission(this)) {
        // Permission granted but system app toggle is off -> jump straight to settings
        GameNotificationManager.openAppNotificationSettings(this)
      } else {
        GameNotificationManager.onAppOpenedOrResumed(this)
        onNotifPrefsChangedListener?.invoke()
      }
    } else if (!GameNotificationManager.hasPermission(this)) {
      GameNotificationManager.openAppNotificationSettings(this)
    } else {
      GameNotificationManager.onAppOpenedOrResumed(this)
      onNotifPrefsChangedListener?.invoke()
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      hideSystemBarsImmersive()
    }
  }
}

private class NativeJsBridge(
  private val context: Context,
  private val onShowBanner: () -> Unit,
  private val onHideBanner: () -> Unit,
  private val onSetBannerPlacement: (String) -> Unit,
  private val onShowInterstitial: () -> Unit,
  private val onShowRewarded: () -> Unit,
  private val onPreloadRewarded: () -> Unit,
  private val onRequestNotifPermission: () -> Unit,
  private val onNotifPrefsChanged: () -> Unit,
  private val onOpenTaniMasters: (String) -> Unit,
  private val onExitApp: () -> Unit,
) {
  @JavascriptInterface fun showBanner() = onShowBanner()

  @JavascriptInterface fun hideBanner() = onHideBanner()

  @JavascriptInterface fun setBannerPlacement(mode: String) = onSetBannerPlacement(mode)

  @JavascriptInterface fun showInterstitial() = onShowInterstitial()

  @JavascriptInterface fun showRewarded() = onShowRewarded()

  @JavascriptInterface fun preloadRewarded() = onPreloadRewarded()

  @JavascriptInterface fun getNotificationPrefs(): String = GameNotificationManager.getPrefsJson(context)

  @JavascriptInterface
  fun setNotificationEnabled(enabled: Boolean) {
    GameNotificationManager.setEnabled(context, enabled)
    if (enabled) {
      if (!GameNotificationManager.hasPermission(context)) {
        onRequestNotifPermission()
      } else {
        GameNotificationManager.postWelcomeNotificationIfNeeded(context)
      }
    }
    onNotifPrefsChanged()
  }

  @JavascriptInterface
  fun setNotificationIntervalHours(hours: Int) {
    GameNotificationManager.setIntervalHours(context, hours)
    onNotifPrefsChanged()
  }

  @JavascriptInterface fun requestNotificationPermission() = onRequestNotifPermission()

  @JavascriptInterface
  fun openNotificationSettings() {
    GameNotificationManager.openAppNotificationSettings(context)
  }

  @JavascriptInterface
  fun sendTestNotification(): Boolean {
    if (!GameNotificationManager.hasPermission(context)) {
      GameNotificationManager.setPendingTestAfterPermission(context, true)
      onRequestNotifPermission()
      return false
    }
    val ok = GameNotificationManager.postNextReminder(context, isTest = true)
    if (ok) onNotifPrefsChanged()
    return ok
  }

  @JavascriptInterface
  fun consumeNativeNotifications(): String = GameNotificationManager.consumePendingHistoryJson(context)

  @JavascriptInterface
  fun openTaniMasters(mode: String) = onOpenTaniMasters(mode)

  @JavascriptInterface fun exitApp() = onExitApp()

  @JavascriptInterface
  fun vibrate(ms: Int) {
    val duration = ms.coerceIn(10, 30).toLong()
    try {
      val vibrator =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
          val vm = context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
          vm?.defaultVibrator
        } else {
          @Suppress("DEPRECATION")
          context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        } ?: return

      if (!vibrator.hasVibrator()) return
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        vibrator.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE))
      } else {
        @Suppress("DEPRECATION") vibrator.vibrate(duration)
      }
    } catch (_: Exception) {
      // Ignore vibration failures safely
    }
  }
}

private fun mimeTypeFor(path: String): String {
  return when {
    path.endsWith(".html") -> "text/html"
    path.endsWith(".js") || path.endsWith(".mjs") -> "application/javascript"
    path.endsWith(".css") -> "text/css"
    path.endsWith(".svg") -> "image/svg+xml"
    path.endsWith(".png") -> "image/png"
    path.endsWith(".jpg") || path.endsWith(".jpeg") -> "image/jpeg"
    path.endsWith(".webp") -> "image/webp"
    path.endsWith(".json") -> "application/json"
    else -> "application/octet-stream"
  }
}

private fun bridgeInjectionScript(): String {
  return """
    (function() {
      if (window.GameBridge && window.GameBridge.isNative) return;
      window.GameBridge = {
        isNative: true,
        config: {
          adsEnabled: true,
          network: 'unity',
          gameId: '$UNITY_GAME_ID',
          placements: {
            banner: '$PLACEMENT_BANNER',
            interstitial: '$PLACEMENT_INTERSTITIAL',
            rewarded: '$PLACEMENT_REWARDED'
          },
          interstitialEvery: 5,
          interstitialMinGapSec: 20,
          firstInterstitialLevel: 1
        },
        showBanner: function() { window._AndroidBridge && window._AndroidBridge.showBanner(); },
        hideBanner: function() { window._AndroidBridge && window._AndroidBridge.hideBanner(); },
        setBannerPlacement: function(mode) { window._AndroidBridge && window._AndroidBridge.setBannerPlacement(String(mode || 'hidden')); },
        preloadRewarded: function() { window._AndroidBridge && window._AndroidBridge.preloadRewarded(); },
        showInterstitial: function() {
          return new Promise(function(resolve) {
            if (window._gbResolveInterstitial) {
              try { window._gbResolveInterstitial(); } catch (e) {}
            }
            var settled = false;
            var finish = function() {
              if (settled) return;
              settled = true;
              window._gbResolveInterstitial = null;
              resolve();
            };
            window._gbResolveInterstitial = finish;
            if (window._AndroidBridge) {
              try {
                window._AndroidBridge.showInterstitial();
              } catch (e) {
                finish();
              }
            } else {
              finish();
            }
          });
        },
        showRewardedDetailed: function() {
          return new Promise(function(resolve) {
            if (window._gbResolveRewardedDetailed) {
              try { window._gbResolveRewardedDetailed({ earned: false, status: 'busy' }); } catch (e) {}
            }
            var settled = false;
            var finish = function(result) {
              if (settled) return;
              settled = true;
              window._gbResolveRewardedDetailed = null;
              window._gbResolveRewarded = null;
              resolve(result && typeof result === 'object' ? result : { earned: false, status: 'failed' });
            };
            window._gbResolveRewardedDetailed = finish;
            window._gbResolveRewarded = function(earned) {
              finish({ earned: Boolean(earned), status: earned ? 'completed' : 'skipped' });
            };
            if (window._AndroidBridge) {
              try {
                window._AndroidBridge.showRewarded();
              } catch (e) {
                finish({ earned: false, status: 'failed' });
              }
            } else {
              finish({ earned: false, status: 'unavailable' });
            }
          });
        },
        showRewarded: function() {
          return this.showRewardedDetailed().then(function(res) { return Boolean(res && res.earned); });
        },
        getNotificationPrefs: function() {
          try {
            var raw = window._AndroidBridge && window._AndroidBridge.getNotificationPrefs();
            return raw ? JSON.parse(raw) : { supported: false, hasPermission: false, enabled: false, intervalHours: 3 };
          } catch (e) {
            return { supported: false, hasPermission: false, enabled: false, intervalHours: 3 };
          }
        },
        setNotificationEnabled: function(enabled) {
          window._AndroidBridge && window._AndroidBridge.setNotificationEnabled(Boolean(enabled));
        },
        setNotificationIntervalHours: function(hours) {
          window._AndroidBridge && window._AndroidBridge.setNotificationIntervalHours(Number(hours) || 3);
        },
        requestNotificationPermission: function() {
          window._AndroidBridge && window._AndroidBridge.requestNotificationPermission();
        },
        openNotificationSettings: function() {
          window._AndroidBridge && window._AndroidBridge.openNotificationSettings();
        },
        sendTestNotification: function() {
          return Boolean(window._AndroidBridge && window._AndroidBridge.sendTestNotification());
        },
        consumeNativeNotifications: function() {
          try {
            var raw = window._AndroidBridge && window._AndroidBridge.consumeNativeNotifications();
            return raw ? JSON.parse(raw) : [];
          } catch (e) {
            return [];
          }
        },
        openTaniMasters: function(mode) {
          window._AndroidBridge && window._AndroidBridge.openTaniMasters(String(mode || 'home'));
        },
        exitApp: function() { window._AndroidBridge && window._AndroidBridge.exitApp(); }
      };
      window.NativeHaptics = {
        vibrate: function(ms) { window._AndroidBridge && window._AndroidBridge.vibrate(ms); }
      };
    })();
  """.trimIndent()
}

@Suppress("DEPRECATION")
@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun GameMasterHost(activity: MainActivity, onExitApp: () -> Unit) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current
  val mainHandler = remember { Handler(Looper.getMainLooper()) }

  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var bannerPlacement by remember { mutableStateOf("hidden") }
  var bannerLoaded by remember { mutableStateOf(false) }
  var bannerLoadInFlight by remember { mutableStateOf(false) }
  var unityInitialized by remember { mutableStateOf(false) }
  var interstitialReady by remember { mutableStateOf(false) }
  var rewardedReady by remember { mutableStateOf(false) }
  var adShowing by remember { mutableStateOf(false) }
  var isAppResumed by remember { mutableStateOf(true) }
  var bannerViewRef by remember { mutableStateOf<BannerView?>(null) }
  var initRetryAttempt by remember { mutableStateOf(0) }
  var bannerRetryAttempt by remember { mutableStateOf(0) }
  var interstitialRetryAttempt by remember { mutableStateOf(0) }
  var rewardedRetryAttempt by remember { mutableStateOf(0) }
  var disposed by remember { mutableStateOf(false) }
  val bannerTimeoutRunnable = remember { mutableStateOf<Runnable?>(null) }
  val bannerRetryRunnable = remember { mutableStateOf<Runnable?>(null) }
  val interRetryRunnable = remember { mutableStateOf<Runnable?>(null) }
  val rewRetryRunnable = remember { mutableStateOf<Runnable?>(null) }
  val initRetryRunnable = remember { mutableStateOf<Runnable?>(null) }

  fun backoffMs(attempt: Int): Long {
    val clamped = attempt.coerceIn(0, 4)
    return when (clamped) {
      0 -> 3_000L
      1 -> 6_000L
      2 -> 12_000L
      3 -> 22_000L
      else -> 35_000L
    }
  }

  fun dispatchAdStatus() {
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('gamebridge:adstatus', { detail: { rewardedReady: $rewardedReady, bannerLoaded: $bannerLoaded, initialized: $unityInitialized } }));",
        null,
      )
    }
  }

  fun dispatchBannerMetrics() {
    val active = bannerPlacement != "hidden" && bannerLoaded
    val topDp =
      if (active && (bannerPlacement == "top" || bannerPlacement == "game_top")) {
        BANNER_TOTAL_HEIGHT_DP
      } else {
        0
      }
    val botDp = if (active && bannerPlacement == "bottom") BANNER_TOTAL_HEIGHT_DP else 0
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('gamebridge:banner', { detail: { height: $botDp, top: $topDp, bottom: $botDp, placement: '$bannerPlacement' } }));",
        null,
      )
    }
  }

  fun resolveInterstitial() {
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "if (window._gbResolveInterstitial) { var fn = window._gbResolveInterstitial; window._gbResolveInterstitial = null; fn(); }",
        null,
      )
    }
  }

  fun resolveRewarded(earned: Boolean, status: String) {
    mainHandler.post {
      val safeStatus = status.replace("'", "")
      webViewRef?.evaluateJavascript(
        "if (window._gbResolveRewardedDetailed) { var fn = window._gbResolveRewardedDetailed; window._gbResolveRewardedDetailed = null; window._gbResolveRewarded = null; fn({ earned: $earned, status: '$safeStatus' }); } else if (window._gbResolveRewarded) { var fn2 = window._gbResolveRewarded; window._gbResolveRewarded = null; fn2($earned); }",
        null,
      )
    }
  }

  fun cancelRunnable(holder: androidx.compose.runtime.MutableState<Runnable?>) {
    holder.value?.let { mainHandler.removeCallbacks(it) }
    holder.value = null
  }

  fun scheduleInterstitialRetry() {
    if (disposed || !unityInitialized || interstitialReady) return
    cancelRunnable(interRetryRunnable)
    val delay = backoffMs(interstitialRetryAttempt)
    interstitialRetryAttempt = (interstitialRetryAttempt + 1).coerceAtMost(5)
    val r = Runnable {
      interRetryRunnable.value = null
      if (!disposed && unityInitialized && !interstitialReady) {
        UnityAds.load(PLACEMENT_INTERSTITIAL, object : IUnityAdsLoadListener {
          override fun onUnityAdsAdLoaded(placementId: String) {
            mainHandler.post {
              Log.d(UNITY_TAG, "Interstitial loaded (retry): $placementId")
              interstitialRetryAttempt = 0
              interstitialReady = true
            }
          }

          override fun onUnityAdsFailedToLoad(
            placementId: String,
            error: UnityAds.UnityAdsLoadError,
            message: String,
          ) {
            mainHandler.post {
              Log.w(UNITY_TAG, "Interstitial retry failed ($placementId): $error - $message")
              interstitialReady = false
              scheduleInterstitialRetry()
            }
          }
        })
      }
    }
    interRetryRunnable.value = r
    mainHandler.postDelayed(r, delay)
  }

  fun scheduleRewardedRetry() {
    if (disposed || !unityInitialized || rewardedReady) return
    cancelRunnable(rewRetryRunnable)
    val delay = backoffMs(rewardedRetryAttempt)
    rewardedRetryAttempt = (rewardedRetryAttempt + 1).coerceAtMost(5)
    val r = Runnable {
      rewRetryRunnable.value = null
      if (!disposed && unityInitialized && !rewardedReady) {
        UnityAds.load(PLACEMENT_REWARDED, object : IUnityAdsLoadListener {
          override fun onUnityAdsAdLoaded(placementId: String) {
            mainHandler.post {
              Log.d(UNITY_TAG, "Rewarded loaded (retry): $placementId")
              rewardedRetryAttempt = 0
              rewardedReady = true
              dispatchAdStatus()
            }
          }

          override fun onUnityAdsFailedToLoad(
            placementId: String,
            error: UnityAds.UnityAdsLoadError,
            message: String,
          ) {
            mainHandler.post {
              Log.w(UNITY_TAG, "Rewarded retry failed ($placementId): $error - $message")
              rewardedReady = false
              dispatchAdStatus()
              scheduleRewardedRetry()
            }
          }
        })
      }
    }
    rewRetryRunnable.value = r
    mainHandler.postDelayed(r, delay)
  }

  val interstitialLoadListener = remember {
    object : IUnityAdsLoadListener {
      override fun onUnityAdsAdLoaded(placementId: String) {
        mainHandler.post {
          Log.d(UNITY_TAG, "Interstitial loaded: $placementId")
          interstitialRetryAttempt = 0
          cancelRunnable(interRetryRunnable)
          interstitialReady = true
        }
      }

      override fun onUnityAdsFailedToLoad(
        placementId: String,
        error: UnityAds.UnityAdsLoadError,
        message: String,
      ) {
        mainHandler.post {
          Log.w(UNITY_TAG, "Interstitial failed to load ($placementId): $error - $message")
          interstitialReady = false
          scheduleInterstitialRetry()
        }
      }
    }
  }

  val rewardedLoadListener = remember {
    object : IUnityAdsLoadListener {
      override fun onUnityAdsAdLoaded(placementId: String) {
        mainHandler.post {
          Log.d(UNITY_TAG, "Rewarded loaded: $placementId")
          rewardedRetryAttempt = 0
          cancelRunnable(rewRetryRunnable)
          rewardedReady = true
          dispatchAdStatus()
        }
      }

      override fun onUnityAdsFailedToLoad(
        placementId: String,
        error: UnityAds.UnityAdsLoadError,
        message: String,
      ) {
        mainHandler.post {
          Log.w(UNITY_TAG, "Rewarded failed to load ($placementId): $error - $message")
          rewardedReady = false
          dispatchAdStatus()
          scheduleRewardedRetry()
        }
      }
    }
  }

  fun loadInterstitial() {
    if (disposed || !unityInitialized) return
    cancelRunnable(interRetryRunnable)
    interstitialReady = false
    UnityAds.load(PLACEMENT_INTERSTITIAL, interstitialLoadListener)
  }

  fun loadRewarded() {
    if (disposed || !unityInitialized) return
    cancelRunnable(rewRetryRunnable)
    rewardedReady = false
    UnityAds.load(PLACEMENT_REWARDED, rewardedLoadListener)
  }

  fun loadBannerIfNeeded(forceRefresh: Boolean = false) {
    if (disposed || !unityInitialized || bannerLoadInFlight) return
    if (!forceRefresh && bannerLoaded) return
    val bv = bannerViewRef ?: return
    cancelRunnable(bannerRetryRunnable)
    cancelRunnable(bannerTimeoutRunnable)
    bannerLoadInFlight = true
    val timeoutTask = Runnable {
      bannerTimeoutRunnable.value = null
      if (!disposed && bannerLoadInFlight) {
        Log.w(UNITY_TAG, "Banner load timed out after ${BANNER_LOAD_TIMEOUT_MS}ms; resetting flag")
        bannerLoadInFlight = false
        if (!bannerLoaded && bannerPlacement != "hidden") {
          val retryDelay = backoffMs(bannerRetryAttempt)
          bannerRetryAttempt = (bannerRetryAttempt + 1).coerceAtMost(5)
          val retryTask = Runnable {
            bannerRetryRunnable.value = null
            if (!disposed && bannerPlacement != "hidden" && !bannerLoaded) {
              loadBannerIfNeeded()
            }
          }
          bannerRetryRunnable.value = retryTask
          mainHandler.postDelayed(retryTask, retryDelay)
        }
      }
    }
    bannerTimeoutRunnable.value = timeoutTask
    mainHandler.postDelayed(timeoutTask, BANNER_LOAD_TIMEOUT_MS)
    Log.d(UNITY_TAG, if (forceRefresh) "Refreshing Unity Banner (40s cycle)..." else "Loading Unity Banner...")
    try {
      bv.load()
    } catch (e: Exception) {
      Log.w(UNITY_TAG, "Banner load exception: ${e.message}")
      cancelRunnable(bannerTimeoutRunnable)
      bannerLoadInFlight = false
    }
  }

  val bannerView = remember(activity) {
    BannerView(activity, PLACEMENT_BANNER, UnityBannerSize(320, BANNER_HEIGHT_DP)).apply {
      listener =
        object : BannerView.Listener() {
          override fun onBannerLoaded(bannerAdView: BannerView?) {
            mainHandler.post {
              cancelRunnable(bannerTimeoutRunnable)
              cancelRunnable(bannerRetryRunnable)
              bannerRetryAttempt = 0
              bannerLoadInFlight = false
              bannerLoaded = true
              Log.d(UNITY_TAG, "Banner loaded: $PLACEMENT_BANNER")
              dispatchBannerMetrics()
              dispatchAdStatus()
            }
          }

          override fun onBannerFailedToLoad(
            bannerAdView: BannerView?,
            errorInfo: BannerErrorInfo?,
          ) {
            mainHandler.post {
              cancelRunnable(bannerTimeoutRunnable)
              bannerLoadInFlight = false
              Log.w(UNITY_TAG, "Banner failed to load: ${errorInfo?.errorMessage}")
              dispatchBannerMetrics()
              dispatchAdStatus()
              if (!disposed && !bannerLoaded && isAppResumed) {
                cancelRunnable(bannerRetryRunnable)
                val retryDelay = backoffMs(bannerRetryAttempt)
                bannerRetryAttempt = (bannerRetryAttempt + 1).coerceAtMost(5)
                val retryTask = Runnable {
                  bannerRetryRunnable.value = null
                  if (!disposed && isAppResumed && !bannerLoaded) {
                    loadBannerIfNeeded()
                  }
                }
                bannerRetryRunnable.value = retryTask
                mainHandler.postDelayed(retryTask, retryDelay)
              }
            }
          }

          override fun onBannerClick(bannerAdView: BannerView?) {
            Log.d(UNITY_TAG, "Banner clicked")
          }

          override fun onBannerLeftApplication(bannerAdView: BannerView?) {
            Log.d(UNITY_TAG, "Banner left application")
          }
        }
    }
  }

  DisposableEffect(bannerView) {
    disposed = false
    bannerViewRef = bannerView
    lateinit var initListener: IUnityAdsInitializationListener
    fun initializeUnitySdk() {
      if (disposed || UnityAds.isInitialized) {
        if (UnityAds.isInitialized) {
          unityInitialized = true
          loadInterstitial()
          loadRewarded()
          loadBannerIfNeeded()
        }
        return
      }
      UnityAds.initialize(
        activity.applicationContext,
        UNITY_GAME_ID,
        false,
        initListener,
      )
    }

    initListener =
      object : IUnityAdsInitializationListener {
        override fun onInitializationComplete() {
          mainHandler.post {
            if (disposed) return@post
            initRetryAttempt = 0
            cancelRunnable(initRetryRunnable)
            Log.d(UNITY_TAG, "Unity Ads initialized (Game ID: $UNITY_GAME_ID, test=false)")
            unityInitialized = true
            loadInterstitial()
            loadRewarded()
            loadBannerIfNeeded()
          }
        }

        override fun onInitializationFailed(
          error: UnityAds.UnityAdsInitializationError,
          message: String,
        ) {
          mainHandler.post {
            Log.e(UNITY_TAG, "Unity Ads init failed: $error - $message")
            if (!disposed) {
              cancelRunnable(initRetryRunnable)
              val delay = backoffMs(initRetryAttempt)
              initRetryAttempt = (initRetryAttempt + 1).coerceAtMost(5)
              val retryTask = Runnable {
                initRetryRunnable.value = null
                initializeUnitySdk()
              }
              initRetryRunnable.value = retryTask
              mainHandler.postDelayed(retryTask, delay)
            }
          }
        }
      }

    initializeUnitySdk()

    onDispose {
      disposed = true
      cancelRunnable(bannerTimeoutRunnable)
      cancelRunnable(bannerRetryRunnable)
      cancelRunnable(interRetryRunnable)
      cancelRunnable(rewRetryRunnable)
      cancelRunnable(initRetryRunnable)
      bannerViewRef = null
      bannerLoaded = false
      bannerLoadInFlight = false
      try {
        bannerView.destroy()
      } catch (_: Exception) {
        // Ignore teardown issues
      }
    }
  }

  // Auto-refresh Unity Banner every 40 seconds while visible and app is active
  DisposableEffect(bannerPlacement, unityInitialized, isAppResumed, adShowing) {
    val shouldRefresh = bannerPlacement != "hidden" && unityInitialized && isAppResumed && !adShowing
    val refreshRunnable =
      object : Runnable {
        override fun run() {
          if (bannerPlacement != "hidden" && unityInitialized && isAppResumed && !adShowing) {
            loadBannerIfNeeded(forceRefresh = true)
            mainHandler.postDelayed(this, BANNER_REFRESH_MS)
          }
        }
      }
    if (shouldRefresh) {
      mainHandler.postDelayed(refreshRunnable, BANNER_REFRESH_MS)
    }
    onDispose {
      mainHandler.removeCallbacks(refreshRunnable)
    }
  }

  val jsBridge = remember {
    NativeJsBridge(
      context = context,
      onShowBanner = {
        mainHandler.post {
          if (bannerPlacement == "hidden") bannerPlacement = "bottom"
          if (bannerLoaded) dispatchBannerMetrics() else loadBannerIfNeeded()
        }
      },
      onHideBanner = {
        mainHandler.post {
          bannerPlacement = "hidden"
          dispatchBannerMetrics()
        }
      },
      onSetBannerPlacement = { mode ->
        mainHandler.post {
          val normalized =
            when (mode) {
              "top" -> "top"
              "game_top" -> "game_top"
              "bottom" -> "bottom"
              else -> "hidden"
            }
          bannerPlacement = normalized
          if (normalized != "hidden" && !bannerLoaded) {
            loadBannerIfNeeded()
          }
          dispatchBannerMetrics()
        }
      },
      onShowInterstitial = {
        mainHandler.post {
          if (adShowing) {
            resolveInterstitial()
            return@post
          }
          if (!unityInitialized || !interstitialReady) {
            loadInterstitial()
            resolveInterstitial()
            return@post
          }
          adShowing = true
          interstitialReady = false
          UnityAds.show(
            activity,
            PLACEMENT_INTERSTITIAL,
            UnityAdsShowOptions(),
            object : IUnityAdsShowListener {
              override fun onUnityAdsShowFailure(
                placementId: String,
                error: UnityAds.UnityAdsShowError,
                message: String,
              ) {
                Log.w(UNITY_TAG, "Interstitial show failed: $error - $message")
                adShowing = false
                activity.hideSystemBarsImmersive()
                loadInterstitial()
                resolveInterstitial()
              }

              override fun onUnityAdsShowStart(placementId: String) = Unit

              override fun onUnityAdsShowClick(placementId: String) = Unit

              override fun onUnityAdsShowComplete(
                placementId: String,
                state: UnityAds.UnityAdsShowCompletionState,
              ) {
                adShowing = false
                activity.hideSystemBarsImmersive()
                loadInterstitial()
                resolveInterstitial()
              }
            },
          )
        }
      },
      onShowRewarded = {
        mainHandler.post {
          if (adShowing) {
            resolveRewarded(false, "busy")
            return@post
          }
          if (!unityInitialized || !rewardedReady) {
            loadRewarded()
            resolveRewarded(false, "unavailable")
            return@post
          }
          adShowing = true
          rewardedReady = false
          dispatchAdStatus()
          UnityAds.show(
            activity,
            PLACEMENT_REWARDED,
            UnityAdsShowOptions(),
            object : IUnityAdsShowListener {
              override fun onUnityAdsShowFailure(
                placementId: String,
                error: UnityAds.UnityAdsShowError,
                message: String,
              ) {
                Log.w(UNITY_TAG, "Rewarded show failed: $error - $message")
                adShowing = false
                activity.hideSystemBarsImmersive()
                loadRewarded()
                resolveRewarded(false, "failed")
              }

              override fun onUnityAdsShowStart(placementId: String) = Unit

              override fun onUnityAdsShowClick(placementId: String) = Unit

              override fun onUnityAdsShowComplete(
                placementId: String,
                state: UnityAds.UnityAdsShowCompletionState,
              ) {
                val earned = state == UnityAds.UnityAdsShowCompletionState.COMPLETED
                adShowing = false
                activity.hideSystemBarsImmersive()
                loadRewarded()
                resolveRewarded(earned, if (earned) "completed" else "skipped")
              }
            },
          )
        }
      },
      onPreloadRewarded = {
        mainHandler.post {
          if (!rewardedReady) loadRewarded()
          dispatchAdStatus()
        }
      },
      onRequestNotifPermission = {
        mainHandler.post { activity.requestNotifPermission() }
      },
      onNotifPrefsChanged = {
        mainHandler.post {
          webViewRef?.evaluateJavascript(
            "window.dispatchEvent(new Event('gamebridge:notifprefs'));",
            null,
          )
        }
      },
      onOpenTaniMasters = { mode ->
        mainHandler.post {
          val intent = Intent(activity, com.example.tanimasters.TaniMastersActivity::class.java)
          when (mode) {
            "barah_tani", "barahtani" ->
              intent.putExtra(
                com.example.tanimasters.TaniMastersActivity.EXTRA_START_GAME,
                com.example.tanimasters.TaniMastersActivity.START_BARAH_TANI,
              )
            "teen_tani", "teentani" ->
              intent.putExtra(
                com.example.tanimasters.TaniMastersActivity.EXTRA_START_GAME,
                com.example.tanimasters.TaniMastersActivity.START_TEEN_TANI,
              )
          }
          activity.startActivity(intent)
        }
      },
      onExitApp = {
        mainHandler.post { onExitApp() }
      },
    )
  }

  DisposableEffect(lifecycleOwner, webViewRef) {
    activity.setNotificationCallbacks(
      onTarget = { screen, modeId ->
        val safeScreen = screen.replace("'", "")
        val safeMode = modeId.replace("'", "")
        mainHandler.post {
          webViewRef?.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('gamebridge:openTarget', { detail: { screen: '$safeScreen', modeId: '$safeMode' } }));",
            null,
          )
        }
      },
      onPrefsChanged = {
        mainHandler.post {
          webViewRef?.evaluateJavascript(
            "window.dispatchEvent(new Event('gamebridge:notifprefs'));",
            null,
          )
        }
      },
    )
    val observer = LifecycleEventObserver { _, event ->
      val wv = webViewRef ?: return@LifecycleEventObserver
      when (event) {
        Lifecycle.Event.ON_PAUSE -> {
          isAppResumed = false
          wv.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:pause'));", null)
          wv.onPause()
        }
        Lifecycle.Event.ON_RESUME -> {
          isAppResumed = true
          activity.hideSystemBarsImmersive()
          GameNotificationManager.onAppOpenedOrResumed(activity)
          wv.onResume()
          wv.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:resume'));", null)
          wv.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:notifprefs'));", null)
          if (unityInitialized) {
            if (!interstitialReady) loadInterstitial()
            if (!rewardedReady) loadRewarded()
            if (!bannerLoaded) loadBannerIfNeeded()
          }
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose {
      activity.setNotificationCallbacks(null, null)
      lifecycleOwner.lifecycle.removeObserver(observer)
    }
  }

  BackHandler(enabled = true) {
    if (adShowing) return@BackHandler
    webViewRef?.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:back'));", null)
  }

  val showBannerContainer = bannerPlacement != "hidden" && bannerLoaded
  val isBannerTop = bannerPlacement == "top" || bannerPlacement == "game_top"

  Box(
    modifier = Modifier.fillMaxSize().background(Color(0xFF0A49CF)).displayCutoutPadding()
  ) {
    AndroidView(
      modifier = Modifier.fillMaxSize().testTag("game_webview"),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams =
            ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT,
            )
          setBackgroundColor(AndroidColor.parseColor("#0A49CF"))
          overScrollMode = View.OVER_SCROLL_NEVER
          isLongClickable = false
          setOnLongClickListener { true }
          isVerticalScrollBarEnabled = false
          isHorizontalScrollBarEnabled = false
          isScrollbarFadingEnabled = true
          setLayerType(View.LAYER_TYPE_HARDWARE, null)

          settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            setSupportMultipleWindows(true)
            cacheMode = WebSettings.LOAD_DEFAULT
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
              offscreenPreRaster = true
            }
          }

          addJavascriptInterface(jsBridge, "_AndroidBridge")

          webChromeClient =
            object : WebChromeClient() {
              override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?,
              ): Boolean {
                val transport = resultMsg?.obj as? WebView.WebViewTransport ?: return false
                val tempWebView = WebView(ctx)
                tempWebView.webViewClient =
                  object : WebViewClient() {
                    override fun shouldOverrideUrlLoading(
                      view: WebView?,
                      request: WebResourceRequest?,
                    ): Boolean {
                      val uri = request?.url ?: return true
                      openExternalUrl(ctx, uri)
                      return true
                    }
                  }
                transport.webView = tempWebView
                resultMsg.sendToTarget()
                return true
              }
            }

          webViewClient =
            object : WebViewClient() {
              override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?,
              ): WebResourceResponse? {
                val uri = request?.url ?: return null
                if (uri.host != ASSET_HOST) return null
                val rawPath = uri.path?.removePrefix("/assets/")?.trimStart('/') ?: return null
                if (rawPath.contains("..")) return null
                val (drawableRes, mime) =
                  when (rawPath) {
                    "img/game-logo.jpg", "img/gm-logo.jpg", "img/game-logo.png" ->
                      R.drawable.img_gm_app_logo to "image/png"
                    "img/home-hero.jpg", "img/gm-hero.jpg" ->
                      R.drawable.img_gm_blue_hero_1797765039592 to "image/jpeg"
                    "img/default-avatar.jpg" ->
                      R.drawable.img_gm_blue_avatar_1797765042018 to "image/jpeg"
                    "img/cover-gunblaster.jpg" ->
                      R.drawable.cover_gunblaster_bright_1797902034950 to "image/jpeg"
                    "img/cover-agario.jpg" ->
                      R.drawable.cover_agario_bright_1797902035563 to "image/jpeg"
                    "img/cover-statewar.jpg" ->
                      R.drawable.cover_statewar_bright_1797902050342 to "image/jpeg"
                    "img/cover-ludo.jpg" ->
                      R.drawable.cover_ludo_bright_1797902033690 to "image/jpeg"
                    "img/cover-candy.jpg" ->
                      R.drawable.img_cover_candy_1797813374980 to "image/jpeg"
                    "img/cover-blocks.jpg" ->
                      R.drawable.cover_blocks_bright_1797902051178 to "image/jpeg"
                    "img/cover-timerush.jpg" ->
                      R.drawable.img_cover_timerush_1797813376441 to "image/jpeg"
                    "img/cover-arrows.jpg" ->
                      R.drawable.img_cover_arrows_bright_1797857960730 to "image/jpeg"
                    "img/cover-classic.jpg" ->
                      R.drawable.img_cover_classic_1797813419853 to "image/jpeg"
                    "img/cover-water.jpg" ->
                      R.drawable.img_cover_water_1797813419410 to "image/jpeg"
                    "img/cover-mystery.jpg" ->
                      R.drawable.img_cover_mystery_bright_1797857960385 to "image/jpeg"
                    "img/cover-screw.jpg" ->
                      R.drawable.img_cover_screw_bright_1797857961027 to "image/jpeg"
                    "img/cover-flow.jpg" ->
                      R.drawable.img_cover_flow_bright_1797857961466 to "image/jpeg"
                    "img/cover-cube2048.jpg" ->
                      R.drawable.img_cover_cube2048_1797813423271 to "image/jpeg"
                    "img/cover-barahtani.jpg" ->
                      R.drawable.img_barah_tani_card to "image/jpeg"
                    "img/cover-teentani.jpg" ->
                      R.drawable.img_teen_tani_card to "image/jpeg"
                    "img/artifacts-emblem.jpg" ->
                      R.drawable.artifacts_emblem_1797382806767 to "image/jpeg"
                    else -> null to "image/jpeg"
                  }
                if (drawableRes != null) {
                  return try {
                    val headers = mapOf("Cache-Control" to "public, max-age=31536000, immutable")
                    WebResourceResponse(
                      mime,
                      "UTF-8",
                      200,
                      "OK",
                      headers,
                      ctx.resources.openRawResource(drawableRes),
                    )
                  } catch (_: Exception) {
                    null
                  }
                }
                return try {
                  val stream = ctx.assets.open(rawPath)
                  WebResourceResponse(mimeTypeFor(rawPath), "UTF-8", stream)
                } catch (_: IOException) {
                  WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", emptyMap(), null)
                }
              }

              override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?,
              ): Boolean {
                val uri = request?.url ?: return false
                if (uri.host == ASSET_HOST) return false
                openExternalUrl(ctx, uri)
                return true
              }

              override fun onPageStarted(
                view: WebView?,
                url: String?,
                favicon: android.graphics.Bitmap?,
              ) {
                super.onPageStarted(view, url, favicon)
                view?.evaluateJavascript(bridgeInjectionScript(), null)
              }

              override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                view?.evaluateJavascript(bridgeInjectionScript(), null)
                dispatchBannerMetrics()
                dispatchAdStatus()
                activity.consumePendingTarget()?.let { (screen, modeId) ->
                  val safeScreen = screen.replace("'", "")
                  val safeMode = modeId.replace("'", "")
                  view?.postDelayed({
                    view.evaluateJavascript(
                      "window.dispatchEvent(new CustomEvent('gamebridge:openTarget', { detail: { screen: '$safeScreen', modeId: '$safeMode' } }));",
                      null,
                    )
                  }, 1350L)
                }
              }
            }

          loadUrl(ENTRY_URL)
          webViewRef = this
        }
      },
    )

    if (showBannerContainer) {
      Box(
        modifier =
          Modifier.align(if (isBannerTop) Alignment.TopCenter else Alignment.BottomCenter)
            .fillMaxWidth()
            .then(
              when {
                isBannerTop -> Modifier.statusBarsPadding()
                else -> Modifier.navigationBarsPadding().padding(bottom = BOTTOM_NAV_OFFSET_DP.dp)
              }
            )
            .height(BANNER_TOTAL_HEIGHT_DP.dp)
            .background(Color(0xFF0B3EA8))
            .testTag("unity_banner_container"),
        contentAlignment = if (isBannerTop) Alignment.TopCenter else Alignment.BottomCenter,
      ) {
        Box(
          modifier =
            Modifier.align(if (isBannerTop) Alignment.BottomCenter else Alignment.TopCenter)
              .fillMaxWidth()
              .height(1.dp)
              .background(Color(0xAA31F0FF))
        )
        AndroidView(
          modifier = Modifier.fillMaxWidth().height(BANNER_HEIGHT_DP.dp),
          factory = { ctx ->
            FrameLayout(ctx).apply {
              (bannerView.parent as? ViewGroup)?.removeView(bannerView)
              addView(
                bannerView,
                FrameLayout.LayoutParams(
                  FrameLayout.LayoutParams.WRAP_CONTENT,
                  FrameLayout.LayoutParams.WRAP_CONTENT,
                  android.view.Gravity.CENTER,
                ),
              )
            }
          },
          update = { container ->
            if (bannerView.parent !== container) {
              (bannerView.parent as? ViewGroup)?.removeView(bannerView)
              container.removeAllViews()
              container.addView(
                bannerView,
                FrameLayout.LayoutParams(
                  FrameLayout.LayoutParams.WRAP_CONTENT,
                  FrameLayout.LayoutParams.WRAP_CONTENT,
                  android.view.Gravity.CENTER,
                ),
              )
            }
          },
        )
      }
    }
  }
}

private fun openExternalUrl(context: Context, uri: Uri) {
  try {
    val intent = Intent(Intent.ACTION_VIEW, uri).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
    context.startActivity(intent)
  } catch (_: Exception) {
    // Ignore if no browser installed
  }
}
