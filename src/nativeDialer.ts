import { registerPlugin, Capacitor } from '@capacitor/core';

export interface NativeCallState { state: string; number: string }
interface DialerNativePlugin {
  isDefaultDialer(): Promise<{ isDefault: boolean }>;
  getCurrentCallState(): Promise<NativeCallState>;
  requestDefaultDialer(): Promise<{ isDefault: boolean }>;
  requestPermissionsForDialer(): Promise<void>;
  placeCall(options: { number: string }): Promise<void>;
  answer(): Promise<void>;
  reject(): Promise<void>;
  disconnect(): Promise<void>;
  hold(): Promise<void>;
  setMuted(options: { muted: boolean }): Promise<void>;
  setSpeaker(options: { enabled: boolean }): Promise<void>;
  sendDtmf(options: { digit: string }): Promise<void>;
  addListener(eventName: 'callState', listener: (state: NativeCallState) => void): Promise<{ remove: () => Promise<void> }>;
}

export const NativeDialer = registerPlugin<DialerNativePlugin>('DialerNative');
export const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
