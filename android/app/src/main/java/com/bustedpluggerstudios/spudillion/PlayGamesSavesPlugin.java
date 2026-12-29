package com.bustedpluggerstudios.spudillion;

import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.Task;
import java.nio.charset.StandardCharsets;

/**
 * Cloud saves through Google Play Games Saved Games.
 *
 * One save slot holds the game save as JSON. Google stores it in the player's own
 * Play Games account; the studio never receives it. Nothing here runs until the
 * Play Games project ID in res/values/strings.xml is filled in.
 */
@CapacitorPlugin(name = "PlayGamesSaves")
public class PlayGamesSavesPlugin extends Plugin {

    private static final String SLOT = "spudillion-main";
    private static final int MAX_CONFLICT_RETRIES = 3;

    /** True once a real Play Games project ID (digits only) is set. */
    static boolean configured(Context c) {
        String id = c.getString(R.string.game_services_project_id);
        return id != null && id.matches("\\d{6,}");
    }

    private interface SnapshotCallback {
        void ok(SnapshotsClient client, Snapshot snapshot);
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        if (!configured(getContext())) {
            r.put("available", false);
            r.put("signedIn", false);
            call.resolve(r);
            return;
        }
        r.put("available", true);
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated().addOnCompleteListener(t -> {
            r.put("signedIn", t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    @PluginMethod
    public void signIn(PluginCall call) {
        if (!configured(getContext())) {
            call.reject("Cloud saves are not set up", "NOT_CONFIGURED");
            return;
        }
        PlayGames.getGamesSignInClient(getActivity()).signIn().addOnCompleteListener(t -> {
            JSObject r = new JSObject();
            r.put("signedIn", t.isSuccessful() && t.getResult() != null && t.getResult().isAuthenticated());
            call.resolve(r);
        });
    }

    /** Reads the cloud save. Resolves { found, data, modified }. */
    @PluginMethod
    public void load(PluginCall call) {
        open(call, MAX_CONFLICT_RETRIES, (client, snapshot) -> {
            try {
                byte[] bytes = snapshot.getSnapshotContents().readFully();
                JSObject r = new JSObject();
                r.put("found", bytes != null && bytes.length > 0);
                r.put("data", bytes == null ? "" : new String(bytes, StandardCharsets.UTF_8));
                r.put("modified", snapshot.getMetadata().getLastModifiedTimestamp());
                client.discardAndClose(snapshot);
                call.resolve(r);
            } catch (Exception e) {
                client.discardAndClose(snapshot);
                call.reject("Could not read the cloud save", "READ_FAILED", e);
            }
        });
    }

    /** Writes the cloud save. Options: data (string), description (string), progress (number). */
    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Missing data", "BAD_ARGS");
            return;
        }
        String description = call.getString("description", "Spudillion save");
        Double progress = call.getDouble("progress", 0.0);
        open(call, MAX_CONFLICT_RETRIES, (client, snapshot) -> {
            snapshot.getSnapshotContents().writeBytes(data.getBytes(StandardCharsets.UTF_8));
            SnapshotMetadataChange change = new SnapshotMetadataChange.Builder()
                .setDescription(description)
                .setProgressValue(progress == null ? 0L : Math.max(0L, progress.longValue()))
                .build();
            client.commitAndClose(snapshot, change).addOnCompleteListener(t -> {
                if (t.isSuccessful()) {
                    JSObject r = new JSObject();
                    r.put("ok", true);
                    call.resolve(r);
                } else {
                    call.reject("Could not write the cloud save", "WRITE_FAILED", t.getException());
                }
            });
        });
    }

    /**
     * Opens the save slot. Conflicts between two phones are settled by keeping the save
     * with more progress (lifetime potatoes picked), so a long game is never replaced by
     * a short one.
     */
    private void open(PluginCall call, int retries, SnapshotCallback cb) {
        if (!configured(getContext())) {
            call.reject("Cloud saves are not set up", "NOT_CONFIGURED");
            return;
        }
        SnapshotsClient client = PlayGames.getSnapshotsClient(getActivity());
        Task<SnapshotsClient.DataOrConflict<Snapshot>> task =
            client.open(SLOT, true, SnapshotsClient.RESOLUTION_POLICY_HIGHEST_PROGRESS);
        handleOpen(call, client, task, retries, cb);
    }

    private void handleOpen(PluginCall call, SnapshotsClient client,
                            Task<SnapshotsClient.DataOrConflict<Snapshot>> task, int retries, SnapshotCallback cb) {
        task.addOnCompleteListener(t -> {
            if (!t.isSuccessful() || t.getResult() == null) {
                call.reject("Could not open the cloud save", "OPEN_FAILED", t.getException());
                return;
            }
            SnapshotsClient.DataOrConflict<Snapshot> result = t.getResult();
            if (!result.isConflict()) {
                cb.ok(client, result.getData());
                return;
            }
            if (retries <= 0) {
                call.reject("Cloud save conflict could not be settled", "CONFLICT");
                return;
            }
            SnapshotsClient.SnapshotConflict conflict = result.getConflict();
            Snapshot a = conflict.getSnapshot();
            Snapshot b = conflict.getConflictingSnapshot();
            Snapshot keep = b.getMetadata().getProgressValue() > a.getMetadata().getProgressValue() ? b : a;
            handleOpen(call, client, client.resolveConflict(conflict.getConflictId(), keep), retries - 1, cb);
        });
    }
}
