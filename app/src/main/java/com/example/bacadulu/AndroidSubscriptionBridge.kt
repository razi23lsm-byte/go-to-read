package com.chairulrazi.gotoread

import android.app.Activity
import android.webkit.JavascriptInterface
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import org.json.JSONObject

class AndroidSubscriptionBridge(
    private val activity: Activity,
    private val onJsCallback: (String) -> Unit
) : PurchasesUpdatedListener {

    private var isBillingReady = false

    // Product ID utama di Play Console
    private val subscriptionProductId = "premium_monthly"

    // Base plan yang valid di dalam product itu
    private val validBasePlanIds = setOf(
        "monthly-plan",
        "premium-yearly"
    )

    private val billingClient: BillingClient = BillingClient.newBuilder(activity)
        .setListener(this)
        .enablePendingPurchases(
            PendingPurchasesParams.newBuilder()
                .enableOneTimeProducts()
                .build()
        )
        .build()

    init {
        startBillingConnection()
    }

    private fun startBillingConnection() {
        if (billingClient.isReady) {
            isBillingReady = true
            notifyBillingReady(true)
            return
        }

        billingClient.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(result: BillingResult) {
                val ok = result.responseCode == BillingClient.BillingResponseCode.OK
                isBillingReady = ok
                notifyBillingReady(ok)

                if (ok) {
                    restorePurchases()
                }
            }

            override fun onBillingServiceDisconnected() {
                isBillingReady = false
                notifyBillingReady(false)
            }
        })
    }

    private fun notifyBillingReady(ready: Boolean) {
        onJsCallback(
            "window.onBillingBridgeReady && window.onBillingBridgeReady($ready);"
        )
    }

    @JavascriptInterface
    fun launchSubscription(planId: String) {
        if (planId !in validBasePlanIds) {
            fail("Base plan tidak valid.")
            return
        }

        if (!billingClient.isReady || !isBillingReady) {
            startBillingConnection()
            fail("Billing belum siap. Coba lagi sebentar.")
            return
        }

        val product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(subscriptionProductId)
            .setProductType(BillingClient.ProductType.SUBS)
            .build()

        val params = QueryProductDetailsParams.newBuilder()
            .setProductList(listOf(product))
            .build()

        billingClient.queryProductDetailsAsync(params) { result, productDetailsList ->
            if (result.responseCode != BillingClient.BillingResponseCode.OK) {
                fail("Gagal memuat produk: ${safeText(result.debugMessage)}")
                return@queryProductDetailsAsync
            }

            if (productDetailsList.isEmpty()) {
                fail("Produk tidak ditemukan di Play Console.")
                return@queryProductDetailsAsync
            }

            val productDetails = productDetailsList.first()
            val offerToken = pickOfferToken(productDetails, planId)

            if (offerToken.isBlank()) {
                fail("Base plan belum aktif atau tidak ditemukan.")
                return@queryProductDetailsAsync
            }

            val flowParams = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(
                    listOf(
                        BillingFlowParams.ProductDetailsParams.newBuilder()
                            .setProductDetails(productDetails)
                            .setOfferToken(offerToken)
                            .build()
                    )
                )
                .build()

            val launchResult = billingClient.launchBillingFlow(activity, flowParams)
            if (launchResult.responseCode != BillingClient.BillingResponseCode.OK) {
                fail("Gagal membuka pembayaran: ${safeText(launchResult.debugMessage)}")
            }
        }
    }

    @JavascriptInterface
    fun restorePurchases() {
        if (!billingClient.isReady || !isBillingReady) {
            startBillingConnection()
            return
        }

        billingClient.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS)
                .build()
        ) { result, purchases ->
            if (result.responseCode != BillingClient.BillingResponseCode.OK) {
                fail("Gagal mengecek status langganan.")
                return@queryPurchasesAsync
            }

            val activePurchase = purchases.firstOrNull { purchase ->
                purchase.purchaseState == Purchase.PurchaseState.PURCHASED &&
                    purchase.products.any { it == subscriptionProductId }
            }

            if (activePurchase == null) {
                sendStatus(false, "")
                return@queryPurchasesAsync
            }

            if (!activePurchase.isAcknowledged) {
                acknowledgePurchase(activePurchase)
            } else {
                sendStatus(true, activePurchase.products.firstOrNull().orEmpty())
            }
        }
    }

    override fun onPurchasesUpdated(
        result: BillingResult,
        purchases: MutableList<Purchase>?
    ) {
        when (result.responseCode) {
            BillingClient.BillingResponseCode.OK -> {
                val purchase = purchases.orEmpty().firstOrNull()
                if (purchase == null) {
                    fail("Pembelian tidak ditemukan.")
                    return
                }

                if (!purchase.isAcknowledged) {
                    acknowledgePurchase(purchase)
                } else {
                    sendStatus(true, purchase.products.firstOrNull().orEmpty())
                }
            }

            BillingClient.BillingResponseCode.USER_CANCELED -> {
                fail("Pembelian dibatalkan.")
            }

            else -> {
                fail("Gagal: ${safeText(result.debugMessage)}")
            }
        }
    }

    private fun acknowledgePurchase(purchase: Purchase) {
        val params = AcknowledgePurchaseParams.newBuilder()
            .setPurchaseToken(purchase.purchaseToken)
            .build()

        billingClient.acknowledgePurchase(params) { result ->
            if (result.responseCode == BillingClient.BillingResponseCode.OK) {
                sendStatus(true, purchase.products.firstOrNull().orEmpty())
            } else {
                fail("Gagal konfirmasi pembelian.")
            }
        }
    }

    private fun sendStatus(isPremium: Boolean, productId: String) {
        val payload = JSONObject().apply {
            put("isPremium", isPremium)
            put("productId", productId)
        }.toString()

        onJsCallback(
            "window.SubscriptionGuard && " +
                "window.SubscriptionGuard.onSubscriptionStatusResult && " +
                "window.SubscriptionGuard.onSubscriptionStatusResult($payload);"
        )
    }

    private fun pickOfferToken(productDetails: ProductDetails, planId: String): String {
        val offerDetails = productDetails.subscriptionOfferDetails.orEmpty()

        val matchedOffer = offerDetails.firstOrNull { detail ->
            detail.basePlanId == planId
        }

        return matchedOffer?.offerToken.orEmpty()
    }

    private fun fail(message: String) {
        val safeMessage = JSONObject.quote(message)
        onJsCallback(
            "window.SubscriptionGuard && " +
                "window.SubscriptionGuard.onSubscriptionError && " +
                "window.SubscriptionGuard.onSubscriptionError($safeMessage);"
        )
    }

    private fun safeText(value: String?): String {
        return value ?: "Terjadi kesalahan."
    }

    fun destroy() {
        if (billingClient.isReady) {
            billingClient.endConnection()
        }
    }
}