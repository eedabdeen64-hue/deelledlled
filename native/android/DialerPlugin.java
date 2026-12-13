package com.raeconect.dialer;

import android.Manifest;
import android.app.role.RoleManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.telecom.TelecomManager;
import android.telecom.Call;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "DialerNative", permissions = {
 @Permission(alias="phone", strings={Manifest.permission.READ_PHONE_STATE, Manifest.permission.CALL_PHONE}),
 @Permission(alias="contacts", strings={Manifest.permission.READ_CONTACTS, Manifest.permission.WRITE_CONTACTS}),
 @Permission(alias="calllog", strings={Manifest.permission.READ_CALL_LOG})
})
public class DialerPlugin extends Plugin {
  private static DialerPlugin instance;
  @Override public void load() { instance = this; }
  public static void emitCallState(String state, String number) {
    DialerPlugin p = instance;
    if (p == null) return;
    JSObject data = new JSObject(); data.put("state", state); data.put("number", number == null ? "" : number);
    p.notifyListeners("callState", data, true);
  }
  @PluginMethod public void getCurrentCallState(PluginCall call) {
    Call current = RAEInCallService.getCurrentCall();
    JSObject ret = new JSObject();
    if (current == null) { ret.put("state", "disconnected"); ret.put("number", ""); call.resolve(ret); return; }
    String state;
    switch (current.getState()) {
      case Call.STATE_RINGING: state="incoming"; break;
      case Call.STATE_DIALING: case Call.STATE_CONNECTING: state="dialing"; break;
      case Call.STATE_ACTIVE: state="connected"; break;
      case Call.STATE_HOLDING: state="holding"; break;
      default: state="unknown";
    }
    String number = current.getDetails()!=null && current.getDetails().getHandle()!=null ? current.getDetails().getHandle().getSchemeSpecificPart() : "";
    ret.put("state", state); ret.put("number", number); call.resolve(ret);
  }
  @PluginMethod public void isDefaultDialer(PluginCall call) {
    boolean value = false;
    if (Build.VERSION.SDK_INT >= 29) {
      RoleManager rm = (RoleManager)getContext().getSystemService(Context.ROLE_SERVICE);
      value = rm != null && rm.isRoleHeld(RoleManager.ROLE_DIALER);
    } else {
      TelecomManager tm = (TelecomManager)getContext().getSystemService(Context.TELECOM_SERVICE);
      value = tm != null && getContext().getPackageName().equals(tm.getDefaultDialerPackage());
    }
    JSObject ret = new JSObject(); ret.put("isDefault", value); call.resolve(ret);
  }
  @PluginMethod public void requestDefaultDialer(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 29) {
      RoleManager rm = (RoleManager)getContext().getSystemService(Context.ROLE_SERVICE);
      if (rm != null && rm.isRoleAvailable(RoleManager.ROLE_DIALER)) {
        startActivityForResult(call, rm.createRequestRoleIntent(RoleManager.ROLE_DIALER), "roleResult"); return;
      }
    }
    Intent intent = new Intent(TelecomManager.ACTION_CHANGE_DEFAULT_DIALER);
    intent.putExtra(TelecomManager.EXTRA_CHANGE_DEFAULT_DIALER_PACKAGE_NAME, getContext().getPackageName());
    startActivityForResult(call, intent, "roleResult");
  }
  @ActivityCallback private void roleResult(PluginCall call, ActivityResult result) {
    if (call == null) return;
    isDefaultDialer(call);
  }
  @PluginMethod public void requestPermissionsForDialer(PluginCall call) { requestAllPermissions(call, "permissionsResult"); }
  @PermissionCallback private void permissionsResult(PluginCall call) { if (call != null) call.resolve(); }
  @PluginMethod public void placeCall(PluginCall call) {
    String number = call.getString("number", "").trim();
    if (number.isEmpty()) { call.reject("رقم الهاتف فارغ"); return; }
    if (Build.VERSION.SDK_INT >= 23 && getContext().checkSelfPermission(Manifest.permission.CALL_PHONE) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      call.reject("يجب منح إذن الاتصال أولاً"); return;
    }
    try {
      TelecomManager tm = (TelecomManager)getContext().getSystemService(Context.TELECOM_SERVICE);
      if (tm == null) throw new IllegalStateException("Telecom غير متاح");
      tm.placeCall(Uri.fromParts("tel", number, null), Bundle.EMPTY);
      call.resolve();
    } catch (Exception e) { call.reject("تعذر بدء المكالمة: " + e.getMessage()); }
  }
  private Call current() { return RAEInCallService.getCurrentCall(); }
  @PluginMethod public void answer(PluginCall c) { Call x=current(); if(x==null){c.reject("لا توجد مكالمة واردة");return;} x.answer(android.telecom.VideoProfile.STATE_AUDIO_ONLY); c.resolve(); }
  @PluginMethod public void reject(PluginCall c) { Call x=current(); if(x==null){c.reject("لا توجد مكالمة");return;} x.reject(false, null); c.resolve(); }
  @PluginMethod public void disconnect(PluginCall c) { Call x=current(); if(x==null){c.reject("لا توجد مكالمة");return;} x.disconnect(); c.resolve(); }
  @PluginMethod public void hold(PluginCall c) { Call x=current(); if(x==null){c.reject("لا توجد مكالمة");return;} if(x.getState()==Call.STATE_HOLDING)x.unhold();else x.hold(); c.resolve(); }
  @PluginMethod public void setMuted(PluginCall c) { boolean muted=c.getBoolean("muted",false); RAEInCallService.applyMute(muted); c.resolve(); }
  @PluginMethod public void setSpeaker(PluginCall c) { boolean enabled=c.getBoolean("enabled",false); RAEInCallService.setSpeaker(enabled); c.resolve(); }
  @PluginMethod public void sendDtmf(PluginCall c) { String d=c.getString("digit",""); Call x=current(); if(x==null||d.length()!=1){c.reject("تعذر إرسال النغمة");return;} x.playDtmfTone(d.charAt(0)); new Handler(Looper.getMainLooper()).postDelayed(x::stopDtmfTone, 140); c.resolve(); }
}
