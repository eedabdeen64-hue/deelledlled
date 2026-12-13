import { registerPlugin, Capacitor } from '@capacitor/core';

export interface NativeCallState { state: string; number: string }
export interface DeviceContact { id: string; displayName: string; phones: { number: string; label: 'mobile' | 'home' | 'work' }[] }
export interface DeviceCallLog { id: string; number: string; name: string; type: 'incoming' | 'outgoing' | 'missed'; date: number; durationSeconds: number }
interface DialerNativePlugin {
  isDefaultDialer(): Promise<{ isDefault: boolean }>;
  getCurrentCallState(): Promise<NativeCallState>;
  getDeviceContacts(): Promise<{ contacts: DeviceContact[] }>;
  getCallLogs(): Promise<{ calls: DeviceCallLog[] }>;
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
