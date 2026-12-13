package com.raeconect.dialer;

import android.telecom.InCallService;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.content.Intent;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.os.Build;

public class RAEInCallService extends InCallService {
  private static final String INCOMING_CHANNEL = "rae_incoming_calls";
  private static final int INCOMING_NOTIFICATION_ID = 7101;
  private static Call activeCall;
  private static RAEInCallService instance;
  @Override public void onCreate() { super.onCreate(); instance = this; }
  public static void setSpeaker(boolean enabled) { if (instance != null) instance.setAudioRoute(enabled ? CallAudioState.ROUTE_SPEAKER : CallAudioState.ROUTE_EARPIECE); }
  public static void applyMute(boolean muted) { if (instance != null) instance.setMuted(muted); }
  public static Call getCurrentCall() { return activeCall; }
  @Override public void onCallAdded(Call call) {
    super.onCallAdded(call); activeCall = call;
    if (call.getState() == Call.STATE_RINGING) showIncomingCallNotification(call);
    call.registerCallback(callback);
    emit(call);
  }
  @Override public void onCallRemoved(Call call) {
    call.unregisterCallback(callback);
    if (activeCall == call) activeCall = null;
    NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
    if (manager != null) manager.cancel(INCOMING_NOTIFICATION_ID);
    DialerPlugin.emitCallState("disconnected", "");
    super.onCallRemoved(call);
  }
  private void showIncomingCallNotification(Call call) {
    try {
      if (Build.VERSION.SDK_INT >= 26) {
        NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
        if (manager == null) return;
        NotificationChannel channel = new NotificationChannel(INCOMING_CHANNEL, "المكالمات الواردة", NotificationManager.IMPORTANCE_HIGH);
        channel.setDescription("تنبيهات المكالمات الواردة من RAE Connect");
        channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
        manager.createNotificationChannel(channel);
      }
      Intent launch = new Intent(this, MainActivity.class);
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
      launch.putExtra("rae_incoming_call", true);
      int flags = PendingIntent.FLAG_UPDATE_CURRENT;
      if (Build.VERSION.SDK_INT >= 23) flags |= PendingIntent.FLAG_IMMUTABLE;
      PendingIntent fullScreen = PendingIntent.getActivity(this, 7101, launch, flags);
      String number = call.getDetails() != null && call.getDetails().getHandle() != null
        ? call.getDetails().getHandle().getSchemeSpecificPart() : "مكالمة واردة";
      Notification.Builder builder = Build.VERSION.SDK_INT >= 26
        ? new Notification.Builder(this, INCOMING_CHANNEL)
        : new Notification.Builder(this);
      Notification notification = builder
        .setSmallIcon(android.R.drawable.sym_call_incoming)
        .setContentTitle("مكالمة واردة")
        .setContentText(number)
        .setCategory(Notification.CATEGORY_CALL)
        .setVisibility(Notification.VISIBILITY_PUBLIC)
        .setOngoing(true)
        .setAutoCancel(false)
        .setFullScreenIntent(fullScreen, true)
        .setContentIntent(fullScreen)
        .build();
      NotificationManager manager = (NotificationManager)getSystemService(NOTIFICATION_SERVICE);
      if (manager != null) manager.notify(INCOMING_NOTIFICATION_ID, notification);
    } catch (SecurityException ignored) {
      // Android 13+ may block notifications until the user grants notification permission.
    }
  }
  private void emit(Call call) {
    String state;
    switch(call.getState()) {
      case Call.STATE_RINGING: state="incoming"; break;
      case Call.STATE_DIALING: case Call.STATE_CONNECTING: state="dialing"; break;
      case Call.STATE_ACTIVE: state="connected"; break;
      case Call.STATE_HOLDING: state="holding"; break;
      case Call.STATE_DISCONNECTED: state="disconnected"; break;
      default: state="unknown";
    }
    String number = call.getDetails()!=null && call.getDetails().getHandle()!=null ? call.getDetails().getHandle().getSchemeSpecificPart() : "";
    DialerPlugin.emitCallState(state, number);
  }
  private final Call.Callback callback = new Call.Callback() {
    @Override public void onStateChanged(Call call, int state) { emit(call); }
  };
}
