package app.elmuslim;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.annotation.NonNull;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@CapacitorPlugin(name = "ElmuslimBilling")
public class ElmuslimBillingPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final List<String> DEFAULT_IDS = Arrays.asList(
        "elmuslim_plus_monthly",
        "elmuslim_plus_yearly"
    );

    private BillingClient billingClient;
    private final Map<String, ProductDetails> productCache = new HashMap<>();
    private PluginCall pendingPurchaseCall;

    private void ensureConnected(Runnable onReady, Runnable onUnavailable) {
        if (billingClient != null && billingClient.isReady()) {
            onReady.run();
            return;
        }
        try {
            if (billingClient == null) {
                billingClient = BillingClient.newBuilder(getContext())
                    .setListener(this)
                    .enablePendingPurchases(
                        PendingPurchasesParams.newBuilder()
                            .enableOneTimeProducts()
                            .enablePrepaidPlans()
                            .build()
                    )
                    .build();
            }
            billingClient.startConnection(new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(@NonNull BillingResult result) {
                    if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        onReady.run();
                    } else {
                        onUnavailable.run();
                    }
                }

                @Override
                public void onBillingServiceDisconnected() {
                    // Will reconnect on next request
                }
            });
        } catch (Throwable t) {
            onUnavailable.run();
        }
    }

    @PluginMethod
    public void getProducts(PluginCall call) {
        ensureConnected(() -> {
            List<QueryProductDetailsParams.Product> prodList = new ArrayList<>();
            for (String id : DEFAULT_IDS) {
                prodList.add(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(id)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                );
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(prodList)
                .build();

            billingClient.queryProductDetailsAsync(params, (billingResult, queryResult) -> {
                List<ProductDetails> detailsList = queryResult != null ? queryResult.getProductDetailsList() : null;
                JSObject ret = new JSObject();
                JSArray arr = new JSArray();
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && detailsList != null) {
                    for (ProductDetails pd : detailsList) {
                        productCache.put(pd.getProductId(), pd);
                        JSObject item = new JSObject();
                        item.put("productId", pd.getProductId());
                        item.put("displayName", pd.getName());
                        item.put("description", pd.getDescription());
                        String displayPrice = "";
                        String currency = "";
                        double priceVal = 0.0;
                        boolean hasTrial = false;
                        List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
                        if (offers != null && !offers.isEmpty()) {
                            ProductDetails.SubscriptionOfferDetails best = offers.get(0);
                            for (ProductDetails.SubscriptionOfferDetails off : offers) {
                                for (ProductDetails.PricingPhase ph : off.getPricingPhases().getPricingPhaseList()) {
                                    if (ph.getPriceAmountMicros() == 0) {
                                        hasTrial = true;
                                        best = off;
                                    }
                                }
                            }
                            List<ProductDetails.PricingPhase> phases = best.getPricingPhases().getPricingPhaseList();
                            for (ProductDetails.PricingPhase ph : phases) {
                                if (ph.getPriceAmountMicros() > 0) {
                                    displayPrice = ph.getFormattedPrice();
                                    currency = ph.getPriceCurrencyCode();
                                    priceVal = ph.getPriceAmountMicros() / 1_000_000.0;
                                    break;
                                }
                            }
                        }
                        item.put("displayPrice", displayPrice);
                        item.put("currencyCode", currency);
                        item.put("price", priceVal);
                        item.put("hasFreeTrial", hasTrial);
                        arr.put(item);
                    }
                    ret.put("available", true);
                } else {
                    ret.put("available", false);
                }
                ret.put("store", "google");
                ret.put("products", arr);
                call.resolve(ret);
            });
        }, () -> {
            JSObject ret = new JSObject();
            ret.put("available", false);
            ret.put("store", "google");
            ret.put("products", new JSArray());
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        final String productId = call.getString("productId", "");
        if (productId == null || productId.isEmpty()) {
            call.reject("Missing productId");
            return;
        }
        ensureConnected(() -> {
            ProductDetails cached = productCache.get(productId);
            if (cached != null) {
                launchBillingFlow(cached, call);
                return;
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(productId)
                        .setProductType(BillingClient.ProductType.SUBS)
                        .build()
                ))
                .build();
            billingClient.queryProductDetailsAsync(params, (res, queryResult) -> {
                List<ProductDetails> list = queryResult != null ? queryResult.getProductDetailsList() : null;
                if (res.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null && !list.isEmpty()) {
                    ProductDetails pd = list.get(0);
                    productCache.put(pd.getProductId(), pd);
                    launchBillingFlow(pd, call);
                } else {
                    call.reject("PRODUCT_NOT_FOUND");
                }
            });
        }, () -> call.reject("BILLING_UNAVAILABLE"));
    }

    private void launchBillingFlow(ProductDetails pd, PluginCall call) {
        Activity act = getActivity();
        if (act == null) {
            call.reject("NO_ACTIVITY");
            return;
        }
        List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
        if (offers == null || offers.isEmpty()) {
            call.reject("NO_OFFER");
            return;
        }
        String offerToken = offers.get(0).getOfferToken();
        for (ProductDetails.SubscriptionOfferDetails off : offers) {
            for (ProductDetails.PricingPhase ph : off.getPricingPhases().getPricingPhaseList()) {
                if (ph.getPriceAmountMicros() == 0) {
                    offerToken = off.getOfferToken();
                    break;
                }
            }
        }
        BillingFlowParams.ProductDetailsParams prodParams = BillingFlowParams.ProductDetailsParams.newBuilder()
            .setProductDetails(pd)
            .setOfferToken(offerToken)
            .build();
        BillingFlowParams flowParams = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(prodParams))
            .build();

        pendingPurchaseCall = call;
        act.runOnUiThread(() -> {
            BillingResult res = billingClient.launchBillingFlow(act, flowParams);
            if (res.getResponseCode() != BillingClient.BillingResponseCode.OK && pendingPurchaseCall != null) {
                PluginCall c = pendingPurchaseCall;
                pendingPurchaseCall = null;
                c.reject("LAUNCH_FAILED_" + res.getResponseCode());
            }
        });
    }

    @Override
    public void onPurchasesUpdated(@NonNull BillingResult result, List<Purchase> purchases) {
        PluginCall call = pendingPurchaseCall;
        pendingPurchaseCall = null;
        if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            Purchase activeP = null;
            for (Purchase p : purchases) {
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    activeP = p;
                    if (!p.isAcknowledged()) {
                        AcknowledgePurchaseParams ack = AcknowledgePurchaseParams.newBuilder()
                            .setPurchaseToken(p.getPurchaseToken())
                            .build();
                        billingClient.acknowledgePurchase(ack, br -> {});
                    }
                }
            }
            if (call != null) {
                JSObject ret = new JSObject();
                if (activeP != null && !activeP.getProducts().isEmpty()) {
                    ret.put("active", true);
                    ret.put("store", "google");
                    ret.put("productId", activeP.getProducts().get(0));
                    ret.put("transactionId", activeP.getOrderId() != null ? activeP.getOrderId() : "");
                } else {
                    ret.put("active", false);
                    ret.put("pending", true);
                    ret.put("store", "google");
                }
                call.resolve(ret);
            }
        } else if (result.getResponseCode() == BillingClient.BillingResponseCode.USER_CANCELED) {
            if (call != null) {
                JSObject ret = new JSObject();
                ret.put("active", false);
                ret.put("cancelled", true);
                ret.put("store", "google");
                call.resolve(ret);
            }
        } else if (call != null) {
            call.reject("BILLING_ERROR_" + result.getResponseCode());
        }
    }

    @PluginMethod
    public void restorePurchases(PluginCall call) {
        getStatus(call);
    }

    @PluginMethod
    public void getStatus(PluginCall call) {
        ensureConnected(() -> {
            QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.SUBS)
                .build();
            billingClient.queryPurchasesAsync(params, (res, list) -> {
                JSObject ret = new JSObject();
                String bestProductId = "";
                if (res.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) {
                    for (Purchase p : list) {
                        if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                            if (!p.isAcknowledged()) {
                                AcknowledgePurchaseParams ack = AcknowledgePurchaseParams.newBuilder()
                                    .setPurchaseToken(p.getPurchaseToken())
                                    .build();
                                billingClient.acknowledgePurchase(ack, br -> {});
                            }
                            for (String pid : p.getProducts()) {
                                if (DEFAULT_IDS.contains(pid)) {
                                    if (bestProductId.isEmpty() || pid.contains("yearly")) {
                                        bestProductId = pid;
                                    }
                                }
                            }
                        }
                    }
                }
                ret.put("active", !bestProductId.isEmpty());
                ret.put("store", "google");
                ret.put("productId", bestProductId);
                call.resolve(ret);
            });
        }, () -> {
            JSObject ret = new JSObject();
            ret.put("active", false);
            ret.put("store", "google");
            ret.put("productId", "");
            call.resolve(ret);
        });
    }

    @PluginMethod
    public void manageSubscriptions(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/subscriptions?package=app.elmuslim"));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            JSObject ret = new JSObject();
            ret.put("opened", true);
            call.resolve(ret);
        } catch (Throwable t) {
            JSObject ret = new JSObject();
            ret.put("opened", false);
            call.resolve(ret);
        }
    }
}
