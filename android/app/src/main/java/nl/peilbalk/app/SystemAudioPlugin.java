package nl.peilbalk.app;

import android.Manifest;
import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.media.projection.MediaProjectionConfig;
import android.media.projection.MediaProjectionManager;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;

/** Intern geluid (andere apps) opnemen via MediaProjection + AudioPlaybackCapture, bestanden opslaan en gedeelde bestanden ontvangen. */
@CapacitorPlugin(
    name = "SystemAudio",
    permissions = {
        @Permission(alias = "mic", strings = { Manifest.permission.RECORD_AUDIO }),
        @Permission(alias = "notif", strings = { "android.permission.POST_NOTIFICATIONS" })
    }
)
public class SystemAudioPlugin extends Plugin {
    static SystemAudioPlugin inst;
    private JSObject pendingShare;

    @Override
    public void load() {
        inst = this;
        readShare(getActivity().getIntent());
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (readShare(intent) && pendingShare != null) notifyListeners("shared", pendingShare);
    }

    @PluginMethod
    public void info(PluginCall call) {
        JSObject r = new JSObject();
        r.put("supported", Build.VERSION.SDK_INT >= 29);
        r.put("sdk", Build.VERSION.SDK_INT);
        r.put("running", CaptureService.running);
        try {
            PackageInfo p = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            r.put("versionName", p.versionName);
            r.put("versionCode", Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode);
        } catch (Exception ignored) {}
        call.resolve(r);
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (Build.VERSION.SDK_INT < 29) { call.reject("Android 10 of nieuwer nodig", "UNSUPPORTED"); return; }
        if (getPermissionState("mic") != PermissionState.GRANTED) { requestPermissionForAlias("mic", call, "micCb"); return; }
        askNotif(call);
    }

    @PermissionCallback
    private void micCb(PluginCall call) {
        if (getPermissionState("mic") == PermissionState.GRANTED) askNotif(call);
        else call.reject("Geen toestemming voor audio-opname", "DENIED");
    }

    private void askNotif(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notif") != PermissionState.GRANTED) {
            requestPermissionForAlias("notif", call, "notifCb");
            return;
        }
        askProjection(call);
    }

    @PermissionCallback
    private void notifCb(PluginCall call) { askProjection(call); }

    private void askProjection(PluginCall call) {
        MediaProjectionManager m = (MediaProjectionManager) getContext().getSystemService(Context.MEDIA_PROJECTION_SERVICE);
        Intent i = Build.VERSION.SDK_INT >= 34
            ? m.createScreenCaptureIntent(MediaProjectionConfig.createConfigForDefaultDisplay())
            : m.createScreenCaptureIntent();
        startActivityForResult(call, i, "projCb");
    }

    @ActivityCallback
    private void projCb(PluginCall call, ActivityResult res) {
        if (call == null) return;
        if (res.getResultCode() != Activity.RESULT_OK || res.getData() == null) { call.reject("Opname geweigerd", "DENIED"); return; }
        Intent i = new Intent(getContext(), CaptureService.class);
        i.putExtra("code", res.getResultCode());
        i.putExtra("data", res.getData());
        ContextCompat.startForegroundService(getContext(), i);
        JSObject r = new JSObject();
        r.put("sampleRate", CaptureService.SR);
        r.put("channels", 2);
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), CaptureService.class));
        call.resolve();
    }

    void emitPcm(String b64) {
        JSObject o = new JSObject();
        o.put("d", b64);
        notifyListeners("pcm", o);
    }

    void emitState(String s, String msg) {
        JSObject o = new JSObject();
        o.put("state", s);
        if (msg != null) o.put("message", msg);
        notifyListeners("state", o);
    }

    /** Kopieert een bestand uit de app-cache naar Downloads/Peilbalk (Android 10+). */
    @PluginMethod
    public void saveDownload(PluginCall call) {
        String uri = call.getString("uri"), name = call.getString("name"), mime = call.getString("mime", "application/octet-stream");
        if (uri == null || name == null) { call.reject("uri en name nodig"); return; }
        if (Build.VERSION.SDK_INT < 29) { call.reject("Niet beschikbaar", "UNSUPPORTED"); return; }
        try {
            File src = new File(Uri.parse(uri).getPath());
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Download/Peilbalk");
            ContentResolver cr = getContext().getContentResolver();
            Uri dst = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
            if (dst == null) throw new Exception("Geen plek in Downloads");
            try (InputStream in = new FileInputStream(src); OutputStream out = cr.openOutputStream(dst)) {
                byte[] b = new byte[1 << 16];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            }
            JSObject r = new JSObject();
            r.put("uri", dst.toString());
            r.put("folder", "Download/Peilbalk");
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Zet een video in de galerij (DCIM/Peilbalk) of een audiobestand in Muziek/Peilbalk (Android 10+). */
    @PluginMethod
    public void saveMedia(PluginCall call) {
        String uri = call.getString("uri"), name = call.getString("name"), mime = call.getString("mime", "video/mp4");
        if (uri == null || name == null) { call.reject("uri en name nodig"); return; }
        if (Build.VERSION.SDK_INT < 29) { call.reject("Niet beschikbaar", "UNSUPPORTED"); return; }
        try {
            boolean audio = mime.startsWith("audio/") || name.toLowerCase().endsWith(".wav");
            if (!audio && !mime.startsWith("video/")) mime = name.toLowerCase().endsWith(".webm") ? "video/webm" : "video/mp4";
            File src = new File(Uri.parse(uri).getPath());
            ContentValues v = new ContentValues();
            v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
            v.put(MediaStore.MediaColumns.MIME_TYPE, audio ? (name.toLowerCase().endsWith(".wav") ? "audio/wav" : mime) : mime);
            v.put(MediaStore.MediaColumns.RELATIVE_PATH, audio ? "Music/Peilbalk" : "DCIM/Peilbalk");
            v.put(MediaStore.MediaColumns.IS_PENDING, 1);
            ContentResolver cr = getContext().getContentResolver();
            Uri col = audio ? MediaStore.Audio.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY) : MediaStore.Video.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
            Uri dst = cr.insert(col, v);
            if (dst == null) throw new Exception("Kon geen plek in de galerij maken");
            try (InputStream in = new FileInputStream(src); OutputStream out = cr.openOutputStream(dst)) {
                byte[] b = new byte[1 << 16];
                int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            }
            ContentValues done = new ContentValues();
            done.put(MediaStore.MediaColumns.IS_PENDING, 0);
            cr.update(dst, done, null, null);
            src.delete();
            JSObject r = new JSObject();
            r.put("uri", dst.toString());
            r.put("folder", audio ? "Music/Peilbalk" : "DCIM/Peilbalk");
            call.resolve(r);
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }

    /** Geeft een bestand terug dat via Delen of Openen met naar Peilbalk is gestuurd. */
    @PluginMethod
    public void takeShared(PluginCall call) {
        JSObject r = pendingShare != null ? pendingShare : new JSObject();
        pendingShare = null;
        call.resolve(r);
    }

    private boolean readShare(Intent intent) {
        if (intent == null) return false;
        Uri u = null;
        if (Intent.ACTION_SEND.equals(intent.getAction())) u = intent.getParcelableExtra(Intent.EXTRA_STREAM);
        else if (Intent.ACTION_VIEW.equals(intent.getAction())) u = intent.getData();
        if (u == null) return false;
        try {
            String name = "Gedeeld bestand";
            try (Cursor c = getContext().getContentResolver().query(u, null, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    int i = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (i >= 0) name = c.getString(i);
                }
            } catch (Exception ignored) {}
            File dir = new File(getContext().getCacheDir(), "shared");
            dir.mkdirs();
            File out = new File(dir, "in_" + System.currentTimeMillis() + "_" + name.replaceAll("[^A-Za-z0-9._ -]", "_"));
            try (InputStream in = getContext().getContentResolver().openInputStream(u); OutputStream o = new FileOutputStream(out)) {
                byte[] b = new byte[1 << 16];
                int n;
                while ((n = in.read(b)) > 0) o.write(b, 0, n);
            }
            JSObject r = new JSObject();
            r.put("path", out.getAbsolutePath());
            r.put("name", name);
            pendingShare = r;
            intent.setAction(null);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
