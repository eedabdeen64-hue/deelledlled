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
import android.database.Cursor;
import android.provider.ContactsContract;
import android.provider.CallLog;
import java.util.LinkedHashMap;
import java.util.Map;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(name = "DialerNative", permissions = {
 @Permission(alias="phone", strings={Manifest.permission.READ_PHONE_STATE, Manifest.permission.CALL_PHONE}),
 @Permission(alias="contacts", strings={Manifest.permission.READ_CONTACTS}),
 @Permission(alias="calllog", strings={Manifest.permission.READ_CALL_LOG}),
 @Permission(alias="notifications", strings={Manifest.permission.POST_NOTIFICATIONS})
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
  @PluginMethod public void getDeviceContacts(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 23 && getContext().checkSelfPermission(Manifest.permission.READ_CONTACTS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      call.reject("إذن جهات الاتصال غير ممنوح"); return;
    }
    Cursor cursor = null;
    try {
      String[] projection = { ContactsContract.CommonDataKinds.Phone.CONTACT_ID, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME, ContactsContract.CommonDataKinds.Phone.NUMBER, ContactsContract.CommonDataKinds.Phone.TYPE };
      cursor = getContext().getContentResolver().query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, projection, null, null, ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME + " ASC");
      Map<String, JSObject> grouped = new LinkedHashMap<>();
      Map<String, JSArray> phoneArrays = new LinkedHashMap<>();
      if (cursor != null) while (cursor.moveToNext()) {
        String id = cursor.getString(0);
        String name = cursor.getString(1);
        String number = cursor.getString(2);
        int type = cursor.getInt(3);
        if (id == null || number == null || number.trim().isEmpty()) continue;
        JSObject item = grouped.get(id);
        if (item == null) {
          item = new JSObject(); item.put("id", "android-contact-" + id); item.put("displayName", name == null ? number : name);
          JSArray phones = new JSArray(); item.put("phones", phones);
          grouped.put(id, item); phoneArrays.put(id, phones);
        }
        String label = type == ContactsContract.CommonDataKinds.Phone.TYPE_HOME ? "home" : type == ContactsContract.CommonDataKinds.Phone.TYPE_WORK ? "work" : "mobile";
        JSObject phone = new JSObject(); phone.put("number", number); phone.put("label", label);
        phoneArrays.get(id).put(phone);
      }
      JSArray result = new JSArray(); for (JSObject item : grouped.values()) result.put(item);
      JSObject response = new JSObject(); response.put("contacts", result); call.resolve(response);
    } catch (Exception e) { call.reject("تعذر قراءة جهات الاتصال: " + e.getMessage()); }
    finally { if (cursor != null) cursor.close(); }
  }

  @PluginMethod public void getCallLogs(PluginCall call) {
    if (Build.VERSION.SDK_INT >= 23 && getContext().checkSelfPermission(Manifest.permission.READ_CALL_LOG) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      call.reject("إذن سجل المكالمات غير ممنوح"); return;
    }
    Cursor cursor = null;
    try {
      String[] projection = { CallLog.Calls._ID, CallLog.Calls.NUMBER, CallLog.Calls.CACHED_NAME, CallLog.Calls.TYPE, CallLog.Calls.DATE, CallLog.Calls.DURATION };
      Uri uri = CallLog.Calls.CONTENT_URI.buildUpon().appendQueryParameter("limit", "250").build();
      cursor = getContext().getContentResolver().query(uri, projection, null, null, CallLog.Calls.DATE + " DESC");
      JSArray result = new JSArray();
      if (cursor != null) while (cursor.moveToNext()) {
        JSObject item = new JSObject();
        item.put("id", cursor.getString(0)); item.put("number", cursor.getString(1) == null ? "" : cursor.getString(1));
        item.put("name", cursor.getString(2) == null ? "" : cursor.getString(2));
        int type = cursor.getInt(3);
        String callType = type == CallLog.Calls.INCOMING_TYPE ? "incoming" : type == CallLog.Calls.MISSED_TYPE || type == CallLog.Calls.REJECTED_TYPE ? "missed" : "outgoing";
        item.put("type", callType); item.put("date", cursor.getLong(4)); item.put("durationSeconds", cursor.getLong(5));
        result.put(item);
      }
      JSObject response = new JSObject(); response.put("calls", result); call.resolve(response);
    } catch (Exception e) { call.reject("تعذر قراءة سجل المكالمات: " + e.getMessage()); }
    finally { if (cursor != null) cursor.close(); }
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
