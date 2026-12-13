# RAE Connect — Android Telecom integration

This branch adds the first native Android Telecom bridge for RAE Connect.

## Native components
- Capacitor plugin for default-dialer role status/request.
- Native outgoing calls through Android Telecom.
- InCallService callbacks for incoming and active call states.
- Answer, reject, disconnect, hold, mute, speaker routing and DTMF bridge methods.
- React TypeScript bridge in `src/nativeDialer.ts`.

## Validation status
This is an integration foundation and is not yet a verified production replacement for the Android Phone app. A successful build must be followed by real-device testing of outgoing and incoming carrier calls, runtime permissions, default-dialer role, call controls, SIM selection, contacts and call history.

## Known limitations
- Contacts and call-log screens are not yet synchronized with Android's provider.
- Dual-SIM account selection is not yet mapped to a PhoneAccountHandle.
- OEM-specific call UI, Bluetooth routing, voicemail and call waiting behavior need device testing.
