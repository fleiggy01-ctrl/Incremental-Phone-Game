package com.bustedpluggerstudios.spudillion;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.games.PlayGamesSdk;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(PlayGamesSavesPlugin.class);
        registerPlugin(InAppReviewPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Cloud saves: only start Play Games once its project ID is filled in (strings.xml).
        if (PlayGamesSavesPlugin.configured(this)) PlayGamesSdk.initialize(this);
    }
}
