package com.chairulrazi.gotoread

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var rewardBridge: AndroidRewardBridge
    private lateinit var subscriptionBridge: AndroidSubscriptionBridge

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, false)

        webView = WebView(this)
        setContentView(webView)

        rewardBridge = AndroidRewardBridge(
            activity = this,
            onJsCallback = { js ->
                runOnUiThread {
                    if (::webView.isInitialized) {
                        webView.evaluateJavascript(js, null)
                    }
                }
            }
        )

        subscriptionBridge = AndroidSubscriptionBridge(
            activity = this,
            onJsCallback = { js ->
                runOnUiThread {
                    if (::webView.isInitialized) {
                        webView.evaluateJavascript(js, null)
                    }
                }
            }
        )

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            javaScriptCanOpenWindowsAutomatically = true
            setSupportMultipleWindows(true)
        }

        webView.webViewClient = object : WebViewClient() {

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                applySystemBarInsetsToWeb()
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false

                if (url.startsWith("file:///android_asset/")) {
                    return false
                }

                return openExternalUrl(url)
            }

            @Deprecated("Deprecated in Java")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                val safeUrl = url ?: return false

                if (safeUrl.startsWith("file:///android_asset/")) {
                    return false
                }

                return openExternalUrl(safeUrl)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {}

        webView.addJavascriptInterface(rewardBridge, "AndroidRewardBridge")
        webView.addJavascriptInterface(subscriptionBridge, "AndroidSubscriptionBridge")

        ViewCompat.setOnApplyWindowInsetsListener(webView) { _, insets ->
            applySystemBarInsetsToWeb(insets)
            insets
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (!::webView.isInitialized) {
                    finish()
                    return
                }

                webView.evaluateJavascript(
                    """
                    (function() {
                        try {
                            if (typeof window.handleAndroidBack === 'function') {
                                return !!window.handleAndroidBack();
                            }
                            return false;
                        } catch (e) {
                            return false;
                        }
                    })();
                    """.trimIndent()
                ) { result ->
                    val handledByJs = result == "true"

                    if (!handledByJs) {
                        finish()
                    }
                }
            }
        })

        webView.loadUrl("file:///android_asset/www/index.html")
    }

    private fun applySystemBarInsetsToWeb() {
        val insets = ViewCompat.getRootWindowInsets(webView) ?: return
        applySystemBarInsetsToWeb(insets)
    }

    private fun applySystemBarInsetsToWeb(insets: WindowInsetsCompat) {
        val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
        val bottomPx = systemBars.bottom
        val topPx = systemBars.top

        val js = """
            (function() {
                document.documentElement.style.setProperty('--android-safe-top', '${topPx}px');
                document.documentElement.style.setProperty('--android-safe-bottom', '${bottomPx}px');
            })();
        """.trimIndent()

        if (::webView.isInitialized) {
            webView.evaluateJavascript(js, null)
        }
    }

    private fun openExternalUrl(url: String): Boolean {
        return try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }

    override fun onDestroy() {
        if (::webView.isInitialized) {
            webView.removeJavascriptInterface("AndroidRewardBridge")
            webView.removeJavascriptInterface("AndroidSubscriptionBridge")
            webView.destroy()
        }

        if (::subscriptionBridge.isInitialized) {
            subscriptionBridge.destroy()
        }

        super.onDestroy()
    }
}