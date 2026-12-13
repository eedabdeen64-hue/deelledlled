package com.raeconect.dialer;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override public void onCreate(android.os.Bundle savedInstanceState) {
    registerPlugin(DialerPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
