import React, { useEffect, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Grid3X3,
  PhoneOff,
  Phone,
  Video,
  UserPlus,
  Pause,
  Play,
  Disc,
  MessageSquare,
  AlarmClock,
  Users,
} from 'lucide-react';
import { ActiveCallState, DialerSettings } from '../types/dialer';
import { getStrings } from '../data/translations';
import { playDtmfTone, playRingPulse, triggerHaptic } from '../utils/dtmfAudio';
import { ContactAvatar } from './ContactAvatar';

interface CallScreenOverlayProps {
  callState: ActiveCallState;
  settings: DialerSettings;
  onUpdateCall: (patch: Partial<ActiveCallState>) => void;
  onAcceptIncoming: () => void;
  onEndCall: (durationSeconds: number) => void;
}

const IN_CALL_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export const CallScreenOverlay: React.FC<CallScreenOverlayProps> = ({
  callState,
  settings,
  onUpdateCall,
  onAcceptIncoming,
  onEndCall,
}) => {
  const t = getStrings(settings.language);
  const [elapsed, setElapsed] = useState(0);
  const [dtmfBuffer, setDtmfBuffer] = useState('');
  const [quickReplySent, setQuickReplySent] = useState<string | null>(null);

  useEffect(() => {
    if (callState.status === 'dialing') {
      const ringTimer = window.setTimeout(() => {
        onUpdateCall({ status: 'ringing' });
      }, 1100);
      return () => clearTimeout(ringTimer);
    }
    if (callState.status === 'ringing') {
      playRingPulse(settings.dtmfSound, false);
      const connectTimer = window.setTimeout(() => {
        onUpdateCall({ status: 'connected', startedAt: Date.now() });
      }, 2200);
      return () => clearTimeout(connectTimer);
    }
  }, [callState.status, onUpdateCall, settings.dtmfSound]);

  useEffect(() => {
    if (callState.status === 'incoming') {
      playRingPulse(settings.dtmfSound, true);
      const interval = window.setInterval(() => {
        playRingPulse(settings.dtmfSound, true);
      }, 2200);
      return () => clearInterval(interval);
    }
  }, [callState.status, settings.dtmfSound]);

  useEffect(() => {
    if (callState.status !== 'connected') {
      setElapsed(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [callState.status]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const statusLabel = (() => {
    if (callState.status === 'incoming') return t.call.incoming;
    if (callState.status === 'dialing') return t.call.dialing;
    if (callState.status === 'ringing') return t.call.ringing;
    if (callState.status === 'ended') return t.call.ended;
    if (callState.isOnHold) return t.call.onHold;
    return formatTimer(elapsed);
  })();

  const posterGradient =
    callState.contact?.posterStyle?.gradient ||
    'linear-gradient(155deg, #090d16 0%, #1e293b 55%, #0f172a 100%)';

  const handleQuickReply = (msg: string) => {
    setQuickReplySent(msg);
    setTimeout(() => {
      onEndCall(0);
    }, 900);
  };

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-between text-white overflow-hidden select-none"
      style={{ background: posterGradient }}
    >
      {/* Contact Poster Image Layer with Measured Scrim */}
      {callState.contact?.posterStyle?.imageUrl && (
        <img
          src={callState.contact.posterStyle.imageUrl}
          alt={callState.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/30 to-black/80 backdrop-blur-[2px]" />

      {/* Top Contact Poster Header */}
      <div className="relative z-10 pt-10 px-6 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-xs text-white/80 mb-2">
          <span>
            SIM {callState.simSlot} ·{' '}
            {callState.simSlot === 1 ? settings.sim1Label : settings.sim2Label}
          </span>
          {callState.isRecording && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-rose-400 font-semibold">{t.call.recording}</span>
            </>
          )}
        </div>

        <h2 className="text-3xl font-bold tracking-tight text-white drop-shadow-sm">
          {callState.name}
        </h2>

        <div className="mt-1 text-sm text-white/80 tabular-nums" dir="ltr">
          {callState.number}
        </div>

        <div className="mt-2 text-sm font-medium tabular-nums text-white/90">
          {quickReplySent ? quickReplySent : statusLabel}
        </div>

        {!callState.showKeypad && (
          <div className="mt-6">
            <ContactAvatar
              contact={callState.contact}
              name={callState.name}
              size="xl"
            />
          </div>
        )}
      </div>

      {/* Middle: In-Call Keypad Overlay OR Control Grid */}
      <div className="relative z-10 px-6 pb-8">
        {callState.status === 'incoming' ? (
          <div className="space-y-6">
            {/* Quick SMS Reply / Remind options like iOS */}
            <div className="flex items-center justify-center gap-8 text-xs text-white/90">
              <button
                onClick={() =>
                  handleQuickReply(
                    settings.language === 'ar'
                      ? 'تم الرد: سأتصل بك لاحقاً'
                      : 'Replied: Call you back shortly'
                  )
                }
                className="flex flex-col items-center gap-1.5 min-w-[64px] min-h-[44px]"
              >
                <span className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5" />
                </span>
                <span>{t.call.replyMessage}</span>
              </button>
              <button
                onClick={() =>
                  handleQuickReply(
                    settings.language === 'ar'
                      ? 'تم ضبط تذكير للمعاودة'
                      : 'Reminder set for 15 mins'
                  )
                }
                className="flex flex-col items-center gap-1.5 min-w-[64px] min-h-[44px]"
              >
                <span className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                  <AlarmClock className="w-5 h-5" />
                </span>
                <span>{t.call.remindMe}</span>
              </button>
            </div>

            {/* Accept / Decline Row */}
            <div className="flex items-center justify-around px-4">
              <button
                onClick={() => {
                  triggerHaptic(20, settings.haptics);
                  onEndCall(0);
                }}
                className="flex flex-col items-center gap-2"
              >
                <span className="w-[68px] h-[68px] rounded-full bg-red-500 flex items-center justify-center shadow-lg shadow-red-600/40 active:scale-95 transition-transform">
                  <PhoneOff className="w-7 h-7" />
                </span>
                <span className="text-xs font-medium">{t.call.decline}</span>
              </button>

              <button
                onClick={() => {
                  triggerHaptic(20, settings.haptics);
                  onAcceptIncoming();
                }}
                className="flex flex-col items-center gap-2"
              >
                <span className="w-[68px] h-[68px] rounded-full bg-emerald-500 flex items-center justify-center shadow-lg shadow-emerald-600/40 active:scale-95 transition-transform">
                  <Phone className="w-7 h-7 fill-current" />
                </span>
                <span className="text-xs font-medium">{t.call.accept}</span>
              </button>
            </div>
          </div>
        ) : callState.showKeypad ? (
          <div className="space-y-4">
            <div
              dir="ltr"
              className="text-center text-xl font-medium tabular-nums min-h-[28px] text-white/95"
            >
              {dtmfBuffer || '\u00A0'}
            </div>
            <div
              dir="ltr"
              className="grid grid-cols-3 gap-3 max-w-[264px] mx-auto place-items-center"
            >
              {IN_CALL_DIGITS.map((d) => (
                <button
                  key={d}
                  onClick={() => {
                    playDtmfTone(d, settings.dtmfSound);
                    triggerHaptic(10, settings.haptics);
                    setDtmfBuffer((prev) => prev + d);
                  }}
                  className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-xl border border-white/25 text-2xl font-medium flex items-center justify-center active:bg-white/35 transition-colors tabular-nums"
                >
                  {d}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-center gap-8 pt-2">
              <button
                onClick={() => onEndCall(elapsed)}
                className="w-[64px] h-[64px] rounded-full bg-red-500 flex items-center justify-center shadow-lg active:scale-95 transition-transform"
                aria-label={t.call.ended}
              >
                <PhoneOff className="w-7 h-7" />
              </button>
              <button
                onClick={() => onUpdateCall({ showKeypad: false })}
                className="px-4 py-2 rounded-full bg-white/15 backdrop-blur-md text-xs font-medium min-h-[44px]"
              >
                {t.call.hide}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* iOS 27 Glass In-Call 6-Button Action Matrix */}
            <div className="grid grid-cols-3 gap-y-4 gap-x-4 max-w-[300px] mx-auto">
              {[
                {
                  label: t.call.mute,
                  icon: callState.isMuted ? MicOff : Mic,
                  active: callState.isMuted,
                  onClick: () => onUpdateCall({ isMuted: !callState.isMuted }),
                },
                {
                  label: t.call.keypad,
                  icon: Grid3X3,
                  active: callState.showKeypad,
                  onClick: () => onUpdateCall({ showKeypad: true }),
                },
                {
                  label: t.call.speaker,
                  icon: Volume2,
                  active: callState.isSpeaker,
                  onClick: () => onUpdateCall({ isSpeaker: !callState.isSpeaker }),
                },
                {
                  label: t.call.hold,
                  icon: callState.isOnHold ? Play : Pause,
                  active: callState.isOnHold,
                  onClick: () => onUpdateCall({ isOnHold: !callState.isOnHold }),
                },
                {
                  label: t.call.facetime,
                  icon: Video,
                  active: callState.isVideo,
                  onClick: () => onUpdateCall({ isVideo: !callState.isVideo }),
                },
                {
                  label: t.call.record,
                  icon: Disc,
                  active: callState.isRecording,
                  onClick: () => onUpdateCall({ isRecording: !callState.isRecording }),
                },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    onClick={() => {
                      triggerHaptic(10, settings.haptics);
                      btn.onClick();
                    }}
                    className="flex flex-col items-center gap-1.5"
                  >
                    <span
                      className={`w-[62px] h-[62px] rounded-full flex items-center justify-center backdrop-blur-xl border transition-all ${
                        btn.active
                          ? 'bg-white text-slate-900 border-white'
                          : 'bg-white/15 text-white border-white/20 hover:bg-white/22'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                    </span>
                    <span className="text-[11px] font-medium text-white/90 whitespace-nowrap">
                      {btn.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Extra Android/iOS quick row: Add Call / Contacts */}
            <div className="flex items-center justify-center gap-6 text-xs text-white/80">
              <button
                onClick={() => onUpdateCall({ isOnHold: true })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{t.call.addCall}</span>
              </button>
              <button
                onClick={() => onUpdateCall({ showKeypad: false })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.call.contacts}</span>
              </button>
            </div>

            {/* End Call Button */}
            <div className="flex justify-center pt-1">
              <button
                onClick={() => {
                  triggerHaptic(22, settings.haptics);
                  onEndCall(elapsed);
                }}
                aria-label={t.call.ended}
                className="w-[70px] h-[70px] rounded-full bg-red-500 flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-95 transition-transform"
              >
                <PhoneOff className="w-7 h-7" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
