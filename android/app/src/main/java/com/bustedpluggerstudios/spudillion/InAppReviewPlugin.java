package com.bustedpluggerstudios.spudillion;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

/**
 * Google Play's in-app review popup. Google decides whether it actually appears (it limits how
 * often a player sees it), and the game never learns the rating or whether one was left.
 */
@CapacitorPlugin(name = "InAppReview")
public class InAppReviewPlugin extends Plugin {

    @PluginMethod
    public void request(PluginCall call) {
        ReviewManager manager = ReviewManagerFactory.create(getContext());
        manager.requestReviewFlow().addOnCompleteListener(t -> {
            if (!t.isSuccessful() || getActivity() == null) {
                call.resolve(new JSObject().put("shown", false));
                return;
            }
            ReviewInfo info = t.getResult();
            manager.launchReviewFlow(getActivity(), info).addOnCompleteListener(f -> {
                call.resolve(new JSObject().put("shown", f.isSuccessful()));
            });
        });
    }
}
