package com.raeconect.dialer;

import android.telecom.InCallService;
import android.telecom.Call;
import android.telecom.CallAudioState;
import android.content.Intent;

public class RAEInCallService extends InCallService {
  private static Call activeCall;
  private static RAEInCallService instance;
  @Override public void onCreate() { super.onCreate(); instance = this; }
  public static void setSpeaker(boolean enabled) { if (instance != null) instance.setAudioRoute(enabled ? CallAudioState.ROUTE_SPEAKER : CallAudioState.ROUTE_EARPIECE); }
  public static void applyMute(boolean muted) { if (instance != null) instance.setMuted(muted); }
  public static Call getCurrentCall() { return activeCall; }
  @Override public void onCallAdded(Call call) {
    super.onCallAdded(call); activeCall = call;
    if (call.getState() == Call.STATE_RINGING) {
      Intent launch = new Intent(this, MainActivity.class);
      launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
      launch.putExtra("rae_incoming_call", true);
      startActivity(launch);
    }
    call.registerCallback(callback);
    emit(call);
  }
  @Override public void onCallRemoved(Call call) {
    call.unregisterCallback(callback);
    if (activeCall == call) activeCall = null;
    DialerPlugin.emitCallState("disconnected", "");
    super.onCallRemoved(call);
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
