package com.example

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
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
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
private const val BANNER_GAP_DP = 12
private const val BANNER_TOTAL_HEIGHT_DP = BANNER_HEIGHT_DP + BANNER_GAP_DP

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
    )
    setContent {
      MaterialTheme {
        GameMasterHost(activity = this, onExitApp = { finish() })
      }
    }
  }
}

private class NativeJsBridge(
  private val context: Context,
  private val onShowBanner: () -> Unit,
  private val onHideBanner: () -> Unit,
  private val onShowInterstitial: () -> Unit,
  private val onShowRewarded: () -> Unit,
  private val onExitApp: () -> Unit,
) {
  @JavascriptInterface fun showBanner() = onShowBanner()

  @JavascriptInterface fun hideBanner() = onHideBanner()

  @JavascriptInterface fun showInterstitial() = onShowInterstitial()

  @JavascriptInterface fun showRewarded() = onShowRewarded()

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
          interstitialEvery: 3,
          interstitialMinGapSec: 90,
          firstInterstitialLevel: 3
        },
        showBanner: function() { window._AndroidBridge && window._AndroidBridge.showBanner(); },
        hideBanner: function() { window._AndroidBridge && window._AndroidBridge.hideBanner(); },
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
        showRewarded: function() {
          return new Promise(function(resolve) {
            if (window._gbResolveRewarded) {
              try { window._gbResolveRewarded(false); } catch (e) {}
            }
            var settled = false;
            var finish = function(earned) {
              if (settled) return;
              settled = true;
              window._gbResolveRewarded = null;
              resolve(Boolean(earned));
            };
            window._gbResolveRewarded = finish;
            if (window._AndroidBridge) {
              try {
                window._AndroidBridge.showRewarded();
              } catch (e) {
                finish(false);
              }
            } else {
              finish(false);
            }
          });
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
private fun GameMasterHost(activity: Activity, onExitApp: () -> Unit) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current
  val mainHandler = remember { Handler(Looper.getMainLooper()) }

  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var bannerRequested by remember { mutableStateOf(false) }
  var bannerLoaded by remember { mutableStateOf(false) }
  var bannerLoadInFlight by remember { mutableStateOf(false) }
  var unityInitialized by remember { mutableStateOf(false) }
  var interstitialReady by remember { mutableStateOf(false) }
  var rewardedReady by remember { mutableStateOf(false) }
  var adShowing by remember { mutableStateOf(false) }
  var bannerViewRef by remember { mutableStateOf<BannerView?>(null) }

  fun dispatchBannerHeight(heightDp: Int) {
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('gamebridge:banner', { detail: { height: $heightDp } }));",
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

  fun resolveRewarded(earned: Boolean) {
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "if (window._gbResolveRewarded) { var fn = window._gbResolveRewarded; window._gbResolveRewarded = null; fn($earned); }",
        null,
      )
    }
  }

  val interstitialLoadListener = remember {
    object : IUnityAdsLoadListener {
      override fun onUnityAdsAdLoaded(placementId: String) {
        Log.d(UNITY_TAG, "Interstitial loaded: $placementId")
        interstitialReady = true
      }

      override fun onUnityAdsFailedToLoad(
        placementId: String,
        error: UnityAds.UnityAdsLoadError,
        message: String,
      ) {
        Log.w(UNITY_TAG, "Interstitial failed to load ($placementId): $error - $message")
        interstitialReady = false
      }
    }
  }

  val rewardedLoadListener = remember {
    object : IUnityAdsLoadListener {
      override fun onUnityAdsAdLoaded(placementId: String) {
        Log.d(UNITY_TAG, "Rewarded loaded: $placementId")
        rewardedReady = true
      }

      override fun onUnityAdsFailedToLoad(
        placementId: String,
        error: UnityAds.UnityAdsLoadError,
        message: String,
      ) {
        Log.w(UNITY_TAG, "Rewarded failed to load ($placementId): $error - $message")
        rewardedReady = false
      }
    }
  }

  fun loadInterstitial() {
    if (!unityInitialized) return
    interstitialReady = false
    UnityAds.load(PLACEMENT_INTERSTITIAL, interstitialLoadListener)
  }

  fun loadRewarded() {
    if (!unityInitialized) return
    rewardedReady = false
    UnityAds.load(PLACEMENT_REWARDED, rewardedLoadListener)
  }

  fun loadBannerIfNeeded() {
    if (!unityInitialized || bannerLoaded || bannerLoadInFlight) return
    val bv = bannerViewRef ?: return
    bannerLoadInFlight = true
    bv.load()
  }

  val bannerView = remember(activity) {
    BannerView(activity, PLACEMENT_BANNER, UnityBannerSize(320, BANNER_HEIGHT_DP)).apply {
      listener =
        object : BannerView.Listener() {
          override fun onBannerLoaded(bannerAdView: BannerView?) {
            mainHandler.post {
              bannerLoadInFlight = false
              bannerLoaded = true
              Log.d(UNITY_TAG, "Banner loaded: $PLACEMENT_BANNER")
              dispatchBannerHeight(if (bannerRequested) BANNER_TOTAL_HEIGHT_DP else 0)
            }
          }

          override fun onBannerFailedToLoad(
            bannerAdView: BannerView?,
            errorInfo: BannerErrorInfo?,
          ) {
            mainHandler.post {
              bannerLoadInFlight = false
              bannerLoaded = false
              Log.w(UNITY_TAG, "Banner failed to load: ${errorInfo?.errorMessage}")
              dispatchBannerHeight(0)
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
    bannerViewRef = bannerView
    val initListener =
      object : IUnityAdsInitializationListener {
        override fun onInitializationComplete() {
          mainHandler.post {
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
          Log.e(UNITY_TAG, "Unity Ads init failed: $error - $message")
        }
      }

    if (!UnityAds.isInitialized) {
      UnityAds.initialize(
        activity.applicationContext,
        UNITY_GAME_ID,
        false,
        initListener,
      )
    } else {
      unityInitialized = true
      loadInterstitial()
      loadRewarded()
      loadBannerIfNeeded()
    }

    onDispose {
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

  val jsBridge = remember {
    NativeJsBridge(
      context = context,
      onShowBanner = {
        mainHandler.post {
          bannerRequested = true
          if (bannerLoaded) {
            dispatchBannerHeight(BANNER_TOTAL_HEIGHT_DP)
          } else {
            loadBannerIfNeeded()
          }
        }
      },
      onHideBanner = {
        mainHandler.post {
          bannerRequested = false
          dispatchBannerHeight(0)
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
            resolveRewarded(false)
            return@post
          }
          if (!unityInitialized || !rewardedReady) {
            loadRewarded()
            Toast.makeText(
              context,
              "Ad is loading, please try again in a moment.",
              Toast.LENGTH_SHORT,
            ).show()
            resolveRewarded(false)
            return@post
          }
          adShowing = true
          rewardedReady = false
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
                loadRewarded()
                resolveRewarded(false)
              }

              override fun onUnityAdsShowStart(placementId: String) = Unit

              override fun onUnityAdsShowClick(placementId: String) = Unit

              override fun onUnityAdsShowComplete(
                placementId: String,
                state: UnityAds.UnityAdsShowCompletionState,
              ) {
                val earned = state == UnityAds.UnityAdsShowCompletionState.COMPLETED
                adShowing = false
                loadRewarded()
                resolveRewarded(earned)
              }
            },
          )
        }
      },
      onExitApp = {
        mainHandler.post { onExitApp() }
      },
    )
  }

  DisposableEffect(lifecycleOwner, webViewRef) {
    val observer = LifecycleEventObserver { _, event ->
      val wv = webViewRef ?: return@LifecycleEventObserver
      when (event) {
        Lifecycle.Event.ON_PAUSE -> {
          wv.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:pause'));", null)
          wv.onPause()
        }
        Lifecycle.Event.ON_RESUME -> {
          wv.onResume()
          wv.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:resume'));", null)
        }
        else -> Unit
      }
    }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
  }

  BackHandler(enabled = true) {
    if (adShowing) return@BackHandler
    webViewRef?.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:back'));", null)
  }

  val showBannerContainer = bannerRequested && bannerLoaded

  Box(modifier = Modifier.fillMaxSize().background(Color(0xFF13347D))) {
    AndroidView(
      modifier = Modifier.fillMaxSize().testTag("game_webview"),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams =
            ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT,
            )
          setBackgroundColor(AndroidColor.parseColor("#13347D"))
          setLayerType(View.LAYER_TYPE_HARDWARE, null)
          overScrollMode = View.OVER_SCROLL_NEVER
          isLongClickable = false
          setOnLongClickListener { true }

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
                val drawableRes =
                  when (rawPath) {
                    "img/game-logo.jpg", "img/gm-logo.jpg" ->
                      R.drawable.cubemaster_logo_1797382803812
                    "img/home-hero.jpg", "img/gm-hero.jpg" ->
                      R.drawable.cubemaster_hero_1797382807869
                    "img/cover-gunblaster.jpg" ->
                      R.drawable.img_cover_gunblaster_1797738721542
                    "img/cover-agario.jpg" ->
                      R.drawable.img_cover_agario_1797738723574
                    "img/cover-statewar.jpg" ->
                      R.drawable.img_cover_statewar_1797738723764
                    "img/artifacts-emblem.jpg" ->
                      R.drawable.artifacts_emblem_1797382806767
                    else -> null
                  }
                if (drawableRes != null) {
                  return try {
                    val headers = mapOf("Cache-Control" to "public, max-age=31536000, immutable")
                    WebResourceResponse(
                      "image/jpeg",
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
                dispatchBannerHeight(if (bannerRequested && bannerLoaded) BANNER_TOTAL_HEIGHT_DP else 0)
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
          Modifier.align(Alignment.BottomCenter)
            .fillMaxWidth()
            .navigationBarsPadding()
            .height(BANNER_TOTAL_HEIGHT_DP.dp)
            .background(Color(0xFF0E255C))
            .testTag("unity_banner_container"),
        contentAlignment = Alignment.BottomCenter,
      ) {
        Box(
          modifier =
            Modifier.align(Alignment.TopCenter)
              .fillMaxWidth()
              .height(1.dp)
              .background(Color(0x5500D9FF))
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
