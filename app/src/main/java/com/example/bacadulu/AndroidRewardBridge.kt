package com.chairulrazi.gotoread

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.util.Log
import android.webkit.JavascriptInterface
import com.google.android.gms.ads.AdError
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.rewarded.RewardItem
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback

class AndroidRewardBridge(
    private val activity: Activity,
    private val onJsCallback: (String) -> Unit
) {
    private var rewardedAd: RewardedAd? = null
    private var isLoading = false
    private var isShowing = false
    private var pendingShowRequest = false
    private var rewardEarnedForCurrentAd = false

    private val mainHandler = Handler(Looper.getMainLooper())

    // Public portfolio build uses Google's sample rewarded ad unit ID.
    private val rewardedAdUnitId = "ca-app-pub-3940256099942544/5224354917"

    init {
        MobileAds.initialize(activity) {
            loadRewardedAd()
        }
    }

    private fun loadRewardedAd() {
        if (isLoading || rewardedAd != null) return

        isLoading = true

        val adRequest = AdRequest.Builder().build()

        RewardedAd.load(
            activity,
            rewardedAdUnitId,
            adRequest,
            object : RewardedAdLoadCallback() {
                override fun onAdLoaded(ad: RewardedAd) {
                    rewardedAd = ad
                    isLoading = false

                    Log.d("AndroidRewardBridge", "Rewarded ad loaded")

                    if (pendingShowRequest && !isShowing) {
                        pendingShowRequest = false
                        showLoadedRewardedAd(ad)
                    }
                }

                override fun onAdFailedToLoad(loadAdError: com.google.android.gms.ads.LoadAdError) {
                    rewardedAd = null
                    isLoading = false

                    Log.e(
                        "AndroidRewardBridge",
                        "Failed to load rewarded ad: ${loadAdError.message}"
                    )

                    if (pendingShowRequest) {
                        pendingShowRequest = false
                        onJsCallback(
                            "window.onSpinRewardFailed && " +
                                "window.onSpinRewardFailed('Iklan gagal dimuat. ${safeJsText(loadAdError.message)}');"
                        )
                    }
                }
            }
        )
    }

    @JavascriptInterface
    fun showRewardedAdForSpin() {
        activity.runOnUiThread {
            if (isShowing) {
    onJsCallback(
        "window.onSpinRewardShown && window.onSpinRewardShown();"
    )
    return@runOnUiThread
}

            val readyAd = rewardedAd

            if (readyAd != null) {
                showLoadedRewardedAd(readyAd)
                return@runOnUiThread
            }

            pendingShowRequest = true
            loadRewardedAd()

            mainHandler.postDelayed({
                if (pendingShowRequest && !isShowing) {
                    pendingShowRequest = false

                    onJsCallback(
                        "window.onSpinRewardFailed && " +
                            "window.onSpinRewardFailed('Iklan belum tersedia. Sistem backup akan aktif.');"
                    )
                }
            }, 7000)
        }
    }

    private fun showLoadedRewardedAd(ad: RewardedAd) {
        isShowing = true
        rewardEarnedForCurrentAd = false
        rewardedAd = null

        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
          override fun onAdDismissedFullScreenContent() {
    isShowing = false

    if (rewardEarnedForCurrentAd) {
        onJsCallback("window.onSpinRewardEarned && window.onSpinRewardEarned();")
    } else {
        onJsCallback("window.onSpinRewardClosed && window.onSpinRewardClosed();")
    }

    loadRewardedAd()
}

            override fun onAdFailedToShowFullScreenContent(adError: AdError) {
                isShowing = false
                rewardEarnedForCurrentAd = false

                onJsCallback(
                    "window.onSpinRewardFailed && " +
                        "window.onSpinRewardFailed('Gagal menampilkan iklan. ${safeJsText(adError.message)}');"
                )

                loadRewardedAd()
            }

           override fun onAdShowedFullScreenContent() {
    Log.d("AndroidRewardBridge", "Rewarded ad showed")

    onJsCallback(
        "window.onSpinRewardShown && window.onSpinRewardShown();"
    )
}
        }

       ad.show(activity) { _: RewardItem ->
    rewardEarnedForCurrentAd = true
}
    }

    private fun safeJsText(value: String?): String {
        return (value ?: "")
            .replace("\\", "\\\\")
            .replace("'", "\\'")
            .replace("\n", " ")
            .replace("\r", " ")
    }
}
