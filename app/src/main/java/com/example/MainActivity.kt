package com.example

import android.annotation.SuppressLint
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
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.io.IOException
import kotlinx.coroutines.delay

private const val ASSET_HOST = "appassets.androidplatform.net"
private const val ENTRY_URL = "https://$ASSET_HOST/assets/index.html"

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
      navigationBarStyle = SystemBarStyle.dark(AndroidColor.TRANSPARENT),
    )
    setContent {
      MaterialTheme {
        ColorSortManiaHost(onExitApp = { finish() })
      }
    }
  }
}

private enum class ActiveNativeAd {
  NONE,
  INTERSTITIAL,
  REWARDED,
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
        config: { adsEnabled: true, interstitialEvery: 3, interstitialMinGapSec: 90, firstInterstitialLevel: 3 },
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

@SuppressLint("SetJavaScriptEnabled")
@Composable
private fun ColorSortManiaHost(onExitApp: () -> Unit) {
  val context = LocalContext.current
  val lifecycleOwner = LocalLifecycleOwner.current

  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var bannerVisible by remember { mutableStateOf(false) }
  var activeAd by remember { mutableStateOf(ActiveNativeAd.NONE) }

  val mainHandler = remember { Handler(Looper.getMainLooper()) }

  fun dispatchBannerHeight(heightDp: Int) {
    mainHandler.post {
      webViewRef?.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('gamebridge:banner', { detail: { height: $heightDp } }));",
        null,
      )
    }
  }

  val jsBridge = remember {
    NativeJsBridge(
      context = context,
      onShowBanner = {
        mainHandler.post {
          bannerVisible = false
          dispatchBannerHeight(0)
        }
      },
      onHideBanner = {
        mainHandler.post {
          bannerVisible = false
          dispatchBannerHeight(0)
        }
      },
      onShowInterstitial = {
        mainHandler.post { activeAd = ActiveNativeAd.INTERSTITIAL }
      },
      onShowRewarded = {
        mainHandler.post { activeAd = ActiveNativeAd.REWARDED }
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
    if (activeAd == ActiveNativeAd.INTERSTITIAL || activeAd == ActiveNativeAd.REWARDED) {
      return@BackHandler
    }
    webViewRef?.evaluateJavascript("window.dispatchEvent(new Event('gamebridge:back'));", null)
  }

  Box(modifier = Modifier.fillMaxSize().background(Color(0xFF090D18))) {
    AndroidView(
      modifier = Modifier.fillMaxSize().testTag("game_webview"),
      factory = { ctx ->
        WebView(ctx).apply {
          layoutParams =
            ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT,
            )
          setBackgroundColor(AndroidColor.parseColor("#090D18"))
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
                      R.drawable.gm_launcher_icon_1797738720965
                    "img/home-hero.jpg", "img/gm-hero.jpg" ->
                      R.drawable.img_gm_hero_banner_1797738721718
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
                dispatchBannerHeight(0)
              }
            }

          loadUrl(ENTRY_URL)
          webViewRef = this
        }
      },
    )

    if (activeAd == ActiveNativeAd.INTERSTITIAL) {
      NativeInterstitialOverlay(
        onClose = {
          activeAd = ActiveNativeAd.NONE
          mainHandler.post {
            webViewRef?.evaluateJavascript(
              "if (window._gbResolveInterstitial) { var fn = window._gbResolveInterstitial; window._gbResolveInterstitial = null; fn(); }",
              null,
            )
          }
        }
      )
    } else if (activeAd == ActiveNativeAd.REWARDED) {
      NativeRewardedOverlay(
        onFinish = { earned ->
          activeAd = ActiveNativeAd.NONE
          mainHandler.post {
            webViewRef?.evaluateJavascript(
              "if (window._gbResolveRewarded) { var fn = window._gbResolveRewarded; window._gbResolveRewarded = null; fn($earned); }",
              null,
            )
          }
        }
      )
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

@Composable
private fun NativeInterstitialOverlay(onClose: () -> Unit) {
  var secondsLeft by remember { mutableIntStateOf(2) }
  LaunchedEffect(Unit) {
    while (secondsLeft > 0) {
      delay(1000)
      secondsLeft -= 1
    }
  }

  Box(
    modifier = Modifier.fillMaxSize().background(Color(0xEE040612)).padding(20.dp),
    contentAlignment = Alignment.Center,
  ) {
    Surface(
      modifier = Modifier.fillMaxWidth().widthIn(max = 360.dp),
      shape = RoundedCornerShape(24.dp),
      color = Color(0xFF141B3E),
    ) {
      Column(
        modifier = Modifier.padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        Text(
          text = "AD PREVIEW",
          color = Color(0xFFC4B5FD),
          fontSize = 11.sp,
          fontWeight = FontWeight.Black,
        )
        Text(
          text = "Test Interstitial Ad",
          color = Color.White,
          fontSize = 22.sp,
          fontWeight = FontWeight.Black,
          textAlign = TextAlign.Center,
        )
        Text(
          text = "Your next level starts right after this ad.",
          color = Color.White.copy(alpha = 0.72f),
          fontSize = 14.sp,
          textAlign = TextAlign.Center,
        )
        Spacer(modifier = Modifier.height(4.dp))
        Button(
          onClick = onClose,
          enabled = secondsLeft <= 0,
          modifier = Modifier.fillMaxWidth().height(48.dp).testTag("close_interstitial_button"),
          shape = RoundedCornerShape(999.dp),
          colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF2C3570)),
        ) {
          Text(
            text = if (secondsLeft > 0) "Close in ${secondsLeft}s" else "Close Ad",
            fontWeight = FontWeight.Bold,
          )
        }
      }
    }
  }
}

@Composable
private fun NativeRewardedOverlay(onFinish: (Boolean) -> Unit) {
  var secondsLeft by remember { mutableIntStateOf(3) }
  LaunchedEffect(Unit) {
    while (secondsLeft > 0) {
      delay(1000)
      secondsLeft -= 1
    }
  }
  val earned = secondsLeft <= 0

  Box(
    modifier = Modifier.fillMaxSize().background(Color(0xEE040612)).padding(20.dp),
    contentAlignment = Alignment.Center,
  ) {
    Surface(
      modifier = Modifier.fillMaxWidth().widthIn(max = 360.dp),
      shape = RoundedCornerShape(24.dp),
      color = Color(0xFF141B3E),
    ) {
      Column(
        modifier = Modifier.padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(12.dp),
      ) {
        Text(
          text = "REWARDED AD",
          color = Color(0xFFC4B5FD),
          fontSize = 11.sp,
          fontWeight = FontWeight.Black,
        )
        Text(
          text = "Test Rewarded Ad",
          color = Color.White,
          fontSize = 22.sp,
          fontWeight = FontWeight.Black,
          textAlign = TextAlign.Center,
        )
        Text(
          text =
            if (earned) "Reward Earned!"
            else "Watch until countdown ends to claim your reward.",
          color = if (earned) Color(0xFF2EE59D) else Color.White.copy(alpha = 0.72f),
          fontSize = 14.sp,
          fontWeight = if (earned) FontWeight.Bold else FontWeight.Normal,
          textAlign = TextAlign.Center,
        )
        Text(
          text = if (earned) "Ready" else "$secondsLeft",
          color = if (earned) Color(0xFF2EE59D) else Color(0xFFFFC83D),
          fontSize = 32.sp,
          fontWeight = FontWeight.Black,
        )
        Button(
          onClick = { onFinish(earned) },
          modifier = Modifier.fillMaxWidth().height(48.dp).testTag("claim_rewarded_button"),
          shape = RoundedCornerShape(999.dp),
          colors =
            ButtonDefaults.buttonColors(
              containerColor = if (earned) Color(0xFFFFC83D) else Color(0xFF2C3570),
              contentColor = if (earned) Color(0xFF2A1600) else Color.White,
            ),
        ) {
          Text(
            text = if (earned) "Claim Reward" else "Close Early (No Reward)",
            fontWeight = FontWeight.Bold,
          )
        }
      }
    }
  }
}
