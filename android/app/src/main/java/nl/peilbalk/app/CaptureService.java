package nl.peilbalk.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioPlaybackCaptureConfiguration;
import android.media.AudioRecord;
import android.media.projection.MediaProjection;
import android.media.projection.MediaProjectionManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Process;
import android.util.Base64;
import androidx.core.app.NotificationCompat;

/** Voorgronddienst die het geluid van andere apps opneemt en als 16-bit stereo PCM naar de webview stuurt. */
public class CaptureService extends Service {
    static final int SR = 48000;
    static volatile boolean running = false;
    private MediaProjection mp;
    private AudioRecord ar;
    private Thread th;

    @Override
    public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel("pb", "Intern geluid", NotificationManager.IMPORTANCE_LOW));
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        Notification n = new NotificationCompat.Builder(this, "pb")
            .setContentTitle("Peilbalk luistert mee")
            .setContentText("Het geluid van andere apps wordt geanalyseerd")
            .setSmallIcon(R.drawable.ic_stat_pb)
            .setContentIntent(open)
            .setOngoing(true)
            .build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
        else startForeground(1, n);
        if (intent == null) { stopSelf(); return START_NOT_STICKY; }
        try {
            int code = intent.getIntExtra("code", 0);
            Intent data = intent.getParcelableExtra("data");
            MediaProjectionManager m = (MediaProjectionManager) getSystemService(Context.MEDIA_PROJECTION_SERVICE);
            mp = m.getMediaProjection(code, data);
            mp.registerCallback(new MediaProjection.Callback() {
                @Override
                public void onStop() { stopSelf(); }
            }, new Handler(Looper.getMainLooper()));
            startCapture();
        } catch (Exception e) {
            if (SystemAudioPlugin.inst != null) SystemAudioPlugin.inst.emitState("error", e.getMessage());
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void startCapture() {
        if (Build.VERSION.SDK_INT < 29) return;
        AudioPlaybackCaptureConfiguration cfg = new AudioPlaybackCaptureConfiguration.Builder(mp)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)
            .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN)
            .build();
        AudioFormat fmt = new AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
            .setSampleRate(SR)
            .setChannelMask(AudioFormat.CHANNEL_IN_STEREO)
            .build();
        int min = AudioRecord.getMinBufferSize(SR, AudioFormat.CHANNEL_IN_STEREO, AudioFormat.ENCODING_PCM_16BIT);
        try {
            ar = new AudioRecord.Builder().setAudioFormat(fmt).setBufferSizeInBytes(Math.max(min * 4, SR)).setAudioPlaybackCaptureConfig(cfg).build();
        } catch (SecurityException e) {
            if (SystemAudioPlugin.inst != null) SystemAudioPlugin.inst.emitState("error", "Geen toestemming voor audio-opname");
            stopSelf();
            return;
        }
        ar.startRecording();
        running = true;
        if (SystemAudioPlugin.inst != null) SystemAudioPlugin.inst.emitState("running", null);
        th = new Thread(() -> {
            Process.setThreadPriority(Process.THREAD_PRIORITY_URGENT_AUDIO);
            final int frames = SR / 40; // 25 ms
            short[] buf = new short[frames * 2];
            byte[] bytes = new byte[frames * 4];
            AudioRecord rec = ar;
            while (running && rec != null) {
                int n;
                try { n = rec.read(buf, 0, buf.length); } catch (Exception e) { break; }
                if (n <= 0) { if (!running) break; continue; }
                for (int i = 0; i < n; i++) { bytes[i * 2] = (byte) buf[i]; bytes[i * 2 + 1] = (byte) (buf[i] >> 8); }
                SystemAudioPlugin p = SystemAudioPlugin.inst;
                if (p != null) p.emitPcm(Base64.encodeToString(bytes, 0, n * 2, Base64.NO_WRAP));
            }
        }, "pb-capture");
        th.start();
    }

    @Override
    public void onDestroy() {
        running = false;
        // eerst stoppen (dat maakt een wachtende read() los), dan op de leesdraad wachten, pas daarna vrijgeven
        AudioRecord rec = ar;
        if (rec != null) { try { rec.stop(); } catch (Exception ignored) {} }
        try { if (th != null) th.join(1500); } catch (InterruptedException ignored) {}
        if (rec != null && (th == null || !th.isAlive())) { rec.release(); }
        ar = null;
        if (mp != null) { try { mp.stop(); } catch (Exception ignored) {} mp = null; }
        if (SystemAudioPlugin.inst != null) SystemAudioPlugin.inst.emitState("stopped", null);
        stopForeground(true);
        super.onDestroy();
    }
}
