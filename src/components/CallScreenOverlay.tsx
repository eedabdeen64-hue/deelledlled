import React, { useEffect, useRef, useState } from 'react';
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
  Layers,
  Maximize2,
  Minimize2,
  ChevronRight,
} from 'lucide-react';
import {
  ActiveCallState,
  DialerSettings,
  InCallStyle,
  IncomingCallStyle,
} from '../types/dialer';
import { INCOMING_CALL_STYLES, IN_CALL_STYLES } from '../data/themesAndFonts';
import { getStrings } from '../data/translations';
import { playDtmfTone, playRingPulse, triggerHaptic } from '../utils/dtmfAudio';
import { ContactAvatar } from './ContactAvatar';
import { NativeDialer, isNativeAndroid } from '../nativeDialer';

interface CallScreenOverlayProps {
  callState: ActiveCallState;
  settings: DialerSettings;
  onUpdateCall: (patch: Partial<ActiveCallState>) => void;
  onUpdateSettings: (patch: Partial<DialerSettings>) => void;
  onAcceptIncoming: () => void;
  onEndCall: (durationSeconds: number) => void;
  nativeMode?: boolean;
}

const IN_CALL_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

export const CallScreenOverlay: React.FC<CallScreenOverlayProps> = ({
  callState,
  settings,
  onUpdateCall,
  onUpdateSettings,
  onAcceptIncoming,
  onEndCall,
  nativeMode = false,
}) => {
  const t = getStrings(settings.language);
  const [elapsed, setElapsed] = useState(0);
  const [dtmfBuffer, setDtmfBuffer] = useState('');
  const [quickReplySent, setQuickReplySent] = useState<string | null>(null);
  const [showStyleBar, setShowStyleBar] = useState(false);

  // Slide-to-answer drag state
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const [slidePct, setSlidePct] = useState(0);
  const [isDraggingSlide, setIsDraggingSlide] = useState(false);

  useEffect(() => {
    if (nativeMode) return;
    if (callState.status === 'dialing') {
      const ringTimer = window.setTimeout(() => {
        onUpdateCall({ status: 'ringing' });
      }, 950);
      return () => clearTimeout(ringTimer);
    }
    if (callState.status === 'ringing') {
      playRingPulse(settings.dtmfSound, false);
      const connectTimer = window.setTimeout(() => {
        onUpdateCall({ status: 'connected', startedAt: Date.now() });
      }, 1700);
      return () => clearTimeout(connectTimer);
    }
  }, [callState.status, onUpdateCall, settings.dtmfSound, nativeMode]);

  useEffect(() => {
    if (nativeMode) return;
    if (callState.status === 'incoming') {
      playRingPulse(settings.dtmfSound, true);
      const interval = window.setInterval(() => {
        playRingPulse(settings.dtmfSound, true);
      }, 2200);
      return () => clearInterval(interval);
    }
  }, [callState.status, settings.dtmfSound, nativeMode]);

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
    if (nativeMode) return;
    setQuickReplySent(msg);
    setTimeout(() => {
      onEndCall(0);
    }, 900);
  };

  // Slide-to-answer pointer handlers (Always LTR track)
  const updateSlidePosition = (clientX: number) => {
    if (!sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const maxTravel = Math.max(1, rect.width - 64);
    const rawOffset = clientX - rect.left - 32;
    const pct = Math.max(0, Math.min(1, rawOffset / maxTravel));
    setSlidePct(pct);
    if (pct >= 0.86) {
      setIsDraggingSlide(false);
      setSlidePct(0);
      triggerHaptic(24, settings.haptics);
      onAcceptIncoming();
    }
  };

  const isIncoming = callState.status === 'incoming';
  const currentIncomingStyle = settings.incomingStyle;
  const currentInCallStyle = settings.inCallStyle;

  // Compact Style Picker Bar (allows live switching of Incoming or In-Call layouts)
  const renderLiveStyleSwitchBar = () => {
    const items = isIncoming ? INCOMING_CALL_STYLES : IN_CALL_STYLES;
    const activeId = isIncoming ? currentIncomingStyle : currentInCallStyle;
    return (
      <div className="relative z-30 px-3 pt-2">
        <div className="flex items-center justify-center">
          <button
            onClick={() => setShowStyleBar((v) => !v)}
            className="px-3 py-1 rounded-full bg-black/45 backdrop-blur-xl border border-white/20 text-[11px] font-semibold text-white inline-flex items-center gap-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>{t.call.switchStyle}</span>
          </button>
        </div>
        {showStyleBar && (
          <div className="mt-2 p-1.5 rounded-2xl bg-black/75 backdrop-blur-2xl border border-white/20 flex items-center gap-1 overflow-x-auto no-scrollbar">
            {items.map((st) => {
              const active = activeId === st.id;
              return (
                <button
                  key={st.id}
                  onClick={() => {
                    triggerHaptic(8, settings.haptics);
                    if (isIncoming) {
                      onUpdateSettings({ incomingStyle: st.id as IncomingCallStyle });
                    } else {
                      onUpdateSettings({ inCallStyle: st.id as InCallStyle });
                    }
                    setShowStyleBar(false);
                  }}
                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    background: active ? '#38bdf8' : 'rgba(255,255,255,0.08)',
                    color: active ? '#04131f' : '#ffffff',
                  }}
                >
                  {settings.language === 'ar' ? st.nameAr : st.nameEn}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // =========================================================================
  // 1. FLOATING INCOMING STYLES (Dynamic Island & Top Banner — Non-blocking)
  // =========================================================================
  if (isIncoming && currentIncomingStyle === 'ios-dynamic-island') {
    return (
      <div className="absolute inset-x-0 top-0 z-50 p-3 pointer-events-none flex flex-col items-center gap-2">
        <div className="pointer-events-auto w-full max-w-[360px] rounded-[28px] bg-zinc-950/95 backdrop-blur-2xl border border-white/20 shadow-2xl px-3.5 py-3 text-white">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <ContactAvatar contact={callState.contact} name={callState.name} size="md" />
              <div className="min-w-0">
                <div className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1.5">
                  <span>{t.call.incoming}</span>
                  <span className="inline-flex items-end gap-0.5 h-2.5">
                    <span className="w-0.5 h-2 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="w-0.5 h-2.5 bg-emerald-400 rounded-full animate-pulse" />
                    <span className="w-0.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                  </span>
                </div>
                <div className="text-sm font-bold truncate">{callState.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => {
                  triggerHaptic(18, settings.haptics);
                  onEndCall(0);
                }}
                className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center active:scale-95 transition-transform"
                aria-label={t.call.decline}
              >
                <PhoneOff className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  triggerHaptic(18, settings.haptics);
                  onAcceptIncoming();
                }}
                className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center active:scale-95 transition-transform"
                aria-label={t.call.accept}
              >
                <Phone className="w-4 h-4 fill-current" />
              </button>
              <button
                onClick={() => onUpdateSettings({ incomingStyle: 'ios27-poster' })}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
                title={t.call.expand}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
        <div className="pointer-events-auto">{renderLiveStyleSwitchBar()}</div>
      </div>
    );
  }

  if (isIncoming && currentIncomingStyle === 'ios-banner') {
    return (
      <div className="absolute inset-x-0 top-0 z-50 p-3 pointer-events-none flex flex-col items-center gap-2">
        <div className="pointer-events-auto w-full rounded-3xl liquid-glass-elevated bg-slate-900/85 backdrop-blur-2xl border border-white/25 shadow-2xl p-3.5 text-white">
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => onUpdateSettings({ incomingStyle: 'ios27-poster' })}
              className="flex items-center gap-3 min-w-0 text-start flex-1"
            >
              <ContactAvatar contact={callState.contact} name={callState.name} size="md" />
              <div className="min-w-0">
                <div className="text-sm font-bold truncate">{callState.name}</div>
                <div className="text-[11px] text-white/70 truncate tabular-nums">
                  {t.call.incoming} · SIM {callState.simSlot}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => onEndCall(0)}
                className="px-3.5 h-9 rounded-full bg-red-500/90 text-xs font-bold flex items-center gap-1"
              >
                <PhoneOff className="w-3.5 h-3.5" />
                <span>{t.call.decline}</span>
              </button>
              <button
                onClick={() => onAcceptIncoming()}
                className="px-3.5 h-9 rounded-full bg-emerald-500 text-xs font-bold flex items-center gap-1"
              >
                <Phone className="w-3.5 h-3.5 fill-current" />
                <span>{t.call.accept}</span>
              </button>
            </div>
          </div>
        </div>
        <div className="pointer-events-auto">{renderLiveStyleSwitchBar()}</div>
      </div>
    );
  }

  if (isIncoming && currentIncomingStyle === 'android-edge-card') {
    return (
      <div className="absolute inset-0 z-50 bg-black/55 backdrop-blur-sm flex flex-col justify-between p-3">
        {renderLiveStyleSwitchBar()}
        <div className="w-full rounded-[30px] bg-zinc-950/92 backdrop-blur-2xl border border-white/20 p-5 text-white shadow-2xl space-y-5">
          <div className="flex items-center gap-3.5">
            <ContactAvatar contact={callState.contact} name={callState.name} size="lg" />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] text-sky-400 font-semibold">
                {t.call.incoming} · SIM {callState.simSlot}
              </div>
              <div className="text-xl font-bold truncate">{callState.name}</div>
              <div className="text-xs text-white/70 tabular-nums" dir="ltr">
                {callState.number}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onEndCall(0)}
              className="h-13 rounded-2xl bg-red-500 font-bold text-sm flex items-center justify-center gap-2"
            >
              <PhoneOff className="w-4 h-4" />
              <span>{t.call.decline}</span>
            </button>
            <button
              onClick={() => onAcceptIncoming()}
              className="h-13 rounded-2xl bg-emerald-500 font-bold text-sm flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4 fill-current" />
              <span>{t.call.accept}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. MINIMIZED IN-CALL DYNAMIC BAR (Multitask while browsing!)
  // =========================================================================
  if (!isIncoming && currentInCallStyle === 'ios-dynamic-bar' && !callState.showKeypad) {
    return (
      <div className="absolute inset-x-0 top-0 z-50 px-3 pt-2 pointer-events-none flex flex-col items-center gap-1.5">
        <div className="pointer-events-auto w-full max-w-[370px] rounded-full bg-zinc-950/95 backdrop-blur-2xl border border-emerald-400/35 shadow-2xl px-3 py-2 text-white flex items-center justify-between gap-2">
          <button
            onClick={() => onUpdateSettings({ inCallStyle: 'ios27-grid' })}
            className="flex items-center gap-2 min-w-0 flex-1 text-start"
          >
            <span className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Phone className="w-3.5 h-3.5 fill-current" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate">{callState.name}</div>
              <div className="text-[10px] text-emerald-400 tabular-nums font-semibold">
                {statusLabel}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onUpdateCall({ isMuted: !callState.isMuted })}
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                callState.isMuted ? 'bg-white text-slate-900' : 'bg-white/10'
              }`}
              aria-label={t.call.mute}
            >
              {callState.isMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => onUpdateCall({ isSpeaker: !callState.isSpeaker })}
              className={`w-8 h-8 rounded-full flex items-center justify-center ${
                callState.isSpeaker ? 'bg-white text-slate-900' : 'bg-white/10'
              }`}
              aria-label={t.call.speaker}
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onUpdateCall({ showKeypad: true })}
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
              aria-label={t.call.keypad}
            >
              <Grid3X3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onEndCall(elapsed)}
              className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center"
              aria-label={t.call.ended}
            >
              <PhoneOff className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="pointer-events-auto">{renderLiveStyleSwitchBar()}</div>
      </div>
    );
  }

  // Action matrix items reused across Full-Screen In-Call styles
  const actionMatrix = [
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
  ];

  // =========================================================================
  // 3. FULL-SCREEN CALL EXPERIENCE (All Remaining Incoming & In-Call Styles)
  // =========================================================================
  const isMinimalDark =
    (isIncoming &&
      (currentIncomingStyle === 'ios-minimal' ||
        currentIncomingStyle === 'nothing-dot')) ||
    (!isIncoming &&
      (currentInCallStyle === 'ios-large-focus' ||
        currentInCallStyle === 'nothing-matrix'));

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col justify-between text-white overflow-hidden select-none"
      style={{
        background:
          (isIncoming && currentIncomingStyle === 'nothing-dot') ||
          (!isIncoming && currentInCallStyle === 'nothing-matrix')
            ? 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px) 0 0 / 16px 16px, #070708'
            : isMinimalDark
              ? 'radial-gradient(circle at 50% 28%, rgba(56, 189, 248, 0.16), #05070b 62%)'
              : posterGradient,
      }}
    >
      {/* Contact Poster Image Layer with Measured Scrim */}
      {!isMinimalDark && callState.contact?.posterStyle?.imageUrl && (
        <img
          src={callState.contact.posterStyle.imageUrl}
          alt={callState.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
      )}
      <div
        className={`absolute inset-0 ${
          !isIncoming && currentInCallStyle === 'ios18-lower'
            ? 'bg-gradient-to-b from-black/45 via-black/15 to-black/85'
            : 'bg-gradient-to-b from-black/55 via-black/30 to-black/85 backdrop-blur-[2px]'
        }`}
      />

      {/* Live Style Switcher at very top */}
      {renderLiveStyleSwitchBar()}

      {/* Top Contact Poster Header */}
      <div
        className={`relative z-10 px-6 flex flex-col items-center text-center ${
          !isIncoming && currentInCallStyle === 'ios18-lower' ? 'pt-3' : 'pt-4'
        }`}
      >
        <div className="flex items-center gap-2 text-xs text-white/80 mb-1.5">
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

        <h2
          className={`font-bold tracking-tight text-white drop-shadow-sm ${
            !isIncoming && currentInCallStyle === 'ios18-lower'
              ? 'text-4xl'
              : 'text-3xl'
          }`}
        >
          {callState.name}
        </h2>

        <div className="mt-1 text-sm text-white/80 tabular-nums" dir="ltr">
          {callState.number}
        </div>

        <div
          className={`mt-1.5 font-semibold tabular-nums ${
            !isIncoming && currentInCallStyle === 'ios-large-focus'
              ? 'text-2xl text-emerald-400'
              : 'text-sm text-white/90'
          }`}
        >
          {quickReplySent ? quickReplySent : statusLabel}
        </div>

        {/* Avatar Display varies by layout */}
        {!callState.showKeypad && currentInCallStyle !== 'ios18-lower' && (
          <div className="mt-5 relative">
            {isIncoming && currentIncomingStyle === 'ios-minimal' && (
              <div className="absolute -inset-3 rounded-full border border-sky-400/35 animate-pulse" />
            )}
            <ContactAvatar
              contact={callState.contact}
              name={callState.name}
              size="xl"
            />
          </div>
        )}

        {/* Split-Card Live Audio Spectrum Preview */}
        {!isIncoming &&
          !callState.showKeypad &&
          currentInCallStyle === 'ios-split-card' && (
            <div className="mt-4 px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/15 flex items-center gap-1.5">
              {[14, 24, 18, 30, 22, 28, 16, 26, 18, 12].map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-emerald-400/90 animate-pulse"
                  style={{ height: `${h}px`, animationDelay: `${i * 90}ms` }}
                />
              ))}
            </div>
          )}
      </div>

      {/* Bottom Controls Zone */}
      <div className="relative z-10 px-6 pb-7">
        {isIncoming ? (
          // ----------------- INCOMING CALL LAYOUTS -----------------
          currentIncomingStyle === 'ios-slide' ? (
            <div className="space-y-5">
              {/* Remind Me / Message + Decline Circle */}
              <div className="flex items-center justify-around text-xs text-white/90">
                <button
                  onClick={() =>
                    handleQuickReply(
                      settings.language === 'ar'
                        ? 'تم الرد: سأتصل بك لاحقاً'
                        : 'Replied: Call you back shortly'
                    )
                  }
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <MessageSquare className="w-5 h-5" />
                  </span>
                  <span>{t.call.replyMessage}</span>
                </button>
                <button
                  onClick={() => onEndCall(0)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center shadow-lg">
                    <PhoneOff className="w-5 h-5" />
                  </span>
                  <span>{t.call.decline}</span>
                </button>
                <button
                  onClick={() =>
                    handleQuickReply(
                      settings.language === 'ar'
                        ? 'تم ضبط تذكير للمعاودة'
                        : 'Reminder set for 15 mins'
                    )
                  }
                  className="flex flex-col items-center gap-1.5"
                >
                  <span className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
                    <AlarmClock className="w-5 h-5" />
                  </span>
                  <span>{t.call.remindMe}</span>
                </button>
              </div>

              {/* Interactive Slide-to-Answer Track */}
              <div
                ref={sliderTrackRef}
                dir="ltr"
                onPointerMove={(e) => {
                  if (isDraggingSlide) updateSlidePosition(e.clientX);
                }}
                onPointerUp={() => {
                  setIsDraggingSlide(false);
                  setSlidePct(0);
                }}
                onPointerLeave={() => {
                  setIsDraggingSlide(false);
                  setSlidePct(0);
                }}
                className="relative h-[68px] w-full max-w-[304px] mx-auto rounded-full bg-white/18 backdrop-blur-2xl border border-white/30 flex items-center p-1.5 overflow-hidden touch-none"
              >
                <span className="w-full text-center text-sm font-semibold tracking-wide text-white/90 pointer-events-none ps-10">
                  {t.call.slideToAnswer}
                </span>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                    setIsDraggingSlide(true);
                  }}
                  onClick={() => {
                    if (!isDraggingSlide) {
                      triggerHaptic(22, settings.haptics);
                      onAcceptIncoming();
                    }
                  }}
                  style={{
                    transform: `translateX(${slidePct * 224}px)`,
                    transition: isDraggingSlide ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="absolute start-1.5 w-[56px] h-[56px] rounded-full bg-white text-emerald-600 shadow-lg flex items-center justify-center cursor-grab active:cursor-grabbing"
                  aria-label={t.call.accept}
                >
                  <Phone className="w-6 h-6 fill-current" />
                </button>
              </div>
            </div>
          ) : currentIncomingStyle === 'ios-minimal' ? (
            <div className="space-y-5">
              <div className="flex items-center justify-center gap-6 text-xs text-white/80">
                <button
                  onClick={() =>
                    handleQuickReply(
                      settings.language === 'ar' ? 'سأتصل بك لاحقاً' : 'Call you back shortly'
                    )
                  }
                  className="px-3.5 py-2 rounded-full bg-white/10 border border-white/15 inline-flex items-center gap-1.5"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t.call.replyMessage}</span>
                </button>
                <button
                  onClick={() =>
                    handleQuickReply(
                      settings.language === 'ar' ? 'تم ضبط التذكير' : 'Reminder set'
                    )
                  }
                  className="px-3.5 py-2 rounded-full bg-white/10 border border-white/15 inline-flex items-center gap-1.5"
                >
                  <AlarmClock className="w-3.5 h-3.5" />
                  <span>{t.call.remindMe}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 max-w-[310px] mx-auto">
                <button
                  onClick={() => {
                    triggerHaptic(20, settings.haptics);
                    onEndCall(0);
                  }}
                  className="h-14 rounded-2xl bg-red-500 font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform"
                >
                  <PhoneOff className="w-5 h-5" />
                  <span>{t.call.decline}</span>
                </button>
                <button
                  onClick={() => {
                    triggerHaptic(20, settings.haptics);
                    onAcceptIncoming();
                  }}
                  className="h-14 rounded-2xl bg-emerald-500 font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-transform"
                >
                  <Phone className="w-5 h-5 fill-current" />
                  <span>{t.call.accept}</span>
                </button>
              </div>
            </div>
          ) : currentIncomingStyle === 'ios-classic-grid' ? (
            <div className="grid grid-cols-2 gap-3 max-w-[290px] mx-auto">
              <button
                onClick={() =>
                  handleQuickReply(
                    settings.language === 'ar' ? 'سأتصل بك لاحقاً' : 'Call you back shortly'
                  )
                }
                className="h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <MessageSquare className="w-4 h-4" />
                <span>{t.call.replyMessage}</span>
              </button>
              <button
                onClick={() =>
                  handleQuickReply(
                    settings.language === 'ar' ? 'تم ضبط التذكير' : 'Reminder set'
                  )
                }
                className="h-12 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold flex items-center justify-center gap-2"
              >
                <AlarmClock className="w-4 h-4" />
                <span>{t.call.remindMe}</span>
              </button>
              <button
                onClick={() => onEndCall(0)}
                className="h-16 rounded-2xl bg-red-500 font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <PhoneOff className="w-5 h-5" />
                <span>{t.call.decline}</span>
              </button>
              <button
                onClick={() => onAcceptIncoming()}
                className="h-16 rounded-2xl bg-emerald-500 font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
              >
                <Phone className="w-5 h-5 fill-current" />
                <span>{t.call.accept}</span>
              </button>
            </div>
          ) : currentIncomingStyle === 'nothing-dot' ? (
            <div className="space-y-4 max-w-[300px] mx-auto">
              <div className="flex items-center justify-between px-4 py-3 rounded-full border border-white/25 bg-black/70">
                <button
                  onClick={() => onEndCall(0)}
                  className="w-14 h-14 rounded-full bg-rose-600 flex items-center justify-center"
                  aria-label={t.call.decline}
                >
                  <PhoneOff className="w-6 h-6" />
                </button>
                <span className="text-xs font-mono tracking-widest uppercase text-white/75">
                  {t.call.incoming}
                </span>
                <button
                  onClick={() => onAcceptIncoming()}
                  className="w-14 h-14 rounded-full bg-white text-black flex items-center justify-center"
                  aria-label={t.call.accept}
                >
                  <Phone className="w-6 h-6 fill-current" />
                </button>
              </div>
            </div>
          ) : (
            // Default iOS 27 Contact Poster Incoming Layout
            <div className="space-y-6">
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
          )
        ) : callState.showKeypad ? (
          // ----------------- IN-CALL DTMF KEYPAD OVERLAY -----------------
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
                    if (isNativeAndroid) NativeDialer.sendDtmf({ digit: d }).catch(console.error);
                    else playDtmfTone(d, settings.dtmfSound);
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
        ) : currentInCallStyle === 'ios18-lower' ? (
          // ----------------- IN-CALL STYLE 2: iOS 18 LOWER DECK -----------------
          <div className="space-y-4 max-w-[310px] mx-auto">
            <div className="grid grid-cols-3 gap-y-4 gap-x-4">
              {actionMatrix.slice(0, 3).map((btn) => {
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
                          : 'bg-white/18 text-white border-white/25'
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

            <div className="grid grid-cols-3 gap-x-4 items-center">
              <button
                onClick={() => onUpdateCall({ isVideo: !callState.isVideo })}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`w-[62px] h-[62px] rounded-full flex items-center justify-center backdrop-blur-xl border ${
                    callState.isVideo
                      ? 'bg-white text-slate-900 border-white'
                      : 'bg-white/18 text-white border-white/25'
                  }`}
                >
                  <Video className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-medium text-white/90">{t.call.facetime}</span>
              </button>

              <button
                onClick={() => {
                  triggerHaptic(22, settings.haptics);
                  onEndCall(elapsed);
                }}
                className="flex flex-col items-center gap-1.5"
              >
                <span className="w-[68px] h-[68px] rounded-full bg-red-500 flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-95 transition-transform">
                  <PhoneOff className="w-7 h-7" />
                </span>
                <span className="text-[11px] font-medium text-white/90">{t.common.close}</span>
              </button>

              <button
                onClick={() => onUpdateCall({ isRecording: !callState.isRecording })}
                className="flex flex-col items-center gap-1.5"
              >
                <span
                  className={`w-[62px] h-[62px] rounded-full flex items-center justify-center backdrop-blur-xl border ${
                    callState.isRecording
                      ? 'bg-rose-500 text-white border-rose-300'
                      : 'bg-white/18 text-white border-white/25'
                  }`}
                >
                  <Disc className="w-6 h-6" />
                </span>
                <span className="text-[11px] font-medium text-white/90">{t.call.record}</span>
              </button>
            </div>
          </div>
        ) : currentInCallStyle === 'ios-split-card' ? (
          // ----------------- IN-CALL STYLE 3: SPLIT GLASS SHEET -----------------
          <div className="rounded-3xl bg-black/45 backdrop-blur-2xl border border-white/20 p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              {actionMatrix.map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    onClick={() => {
                      triggerHaptic(10, settings.haptics);
                      btn.onClick();
                    }}
                    className={`py-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 border transition-colors ${
                      btn.active
                        ? 'bg-white text-slate-900 border-white'
                        : 'bg-white/10 text-white border-white/15'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] font-semibold whitespace-nowrap">{btn.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                triggerHaptic(22, settings.haptics);
                onEndCall(elapsed);
              }}
              className="w-full h-13 rounded-2xl bg-red-500 font-bold text-sm flex items-center justify-center gap-2 shadow-lg active:scale-[0.98] transition-transform"
            >
              <PhoneOff className="w-5 h-5" />
              <span>{t.call.ended}</span>
            </button>
          </div>
        ) : currentInCallStyle === 'ios-large-focus' ? (
          // ----------------- IN-CALL STYLE 4: LARGE HIGH-CONTRAST FOCUS -----------------
          <div className="space-y-3.5 max-w-[320px] mx-auto">
            <div className="grid grid-cols-2 gap-3">
              {[actionMatrix[0], actionMatrix[2], actionMatrix[1], actionMatrix[5]].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    onClick={() => {
                      triggerHaptic(10, settings.haptics);
                      btn.onClick();
                    }}
                    className={`h-20 rounded-3xl flex flex-col items-center justify-center gap-1.5 border transition-colors ${
                      btn.active
                        ? 'bg-white text-slate-900 border-white'
                        : 'bg-white/12 text-white border-white/20'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                    <span className="text-xs font-bold">{btn.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                triggerHaptic(22, settings.haptics);
                onEndCall(elapsed);
              }}
              className="w-full h-16 rounded-3xl bg-red-500 font-bold text-base flex items-center justify-center gap-2.5 shadow-xl active:scale-[0.98] transition-transform"
            >
              <PhoneOff className="w-6 h-6" />
              <span>{t.call.ended}</span>
            </button>
          </div>
        ) : currentInCallStyle === 'oneui-sheet' ? (
          // ----------------- IN-CALL STYLE 5: ONE UI BOTTOM SHEET -----------------
          <div className="rounded-[28px] bg-white/15 backdrop-blur-2xl border border-white/25 p-4 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              {actionMatrix.map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    onClick={() => btn.onClick()}
                    className={`py-2.5 rounded-2xl flex flex-col items-center gap-1 ${
                      btn.active ? 'bg-white text-slate-900' : 'bg-black/25 text-white'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="text-[11px] font-medium whitespace-nowrap">{btn.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex justify-center">
              <button
                onClick={() => onEndCall(elapsed)}
                className="w-20 h-13 rounded-full bg-red-500 flex items-center justify-center shadow-lg"
                aria-label={t.call.ended}
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </div>
          </div>
        ) : currentInCallStyle === 'nothing-matrix' ? (
          // ----------------- IN-CALL STYLE 6: NOTHING MATRIX -----------------
          <div className="space-y-4 max-w-[300px] mx-auto font-mono">
            <div className="grid grid-cols-3 gap-2.5">
              {actionMatrix.map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.label}
                    onClick={() => btn.onClick()}
                    className={`h-16 rounded-full border flex flex-col items-center justify-center gap-1 ${
                      btn.active
                        ? 'bg-white text-black border-white'
                        : 'bg-black/60 text-white border-white/25'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="text-[10px] whitespace-nowrap">{btn.label}</span>
                  </button>
                );
              })}
            </div>
            <button
              onClick={() => onEndCall(elapsed)}
              className="w-full h-14 rounded-full bg-rose-600 font-bold text-sm flex items-center justify-center gap-2"
            >
              <PhoneOff className="w-5 h-5" />
              <span>{t.call.ended}</span>
            </button>
          </div>
        ) : currentInCallStyle === 'compact-dock' ? (
          // ----------------- IN-CALL STYLE 7: FLOATING COMPACT GLASS DOCK -----------------
          <div className="rounded-full bg-black/55 backdrop-blur-2xl border border-white/25 px-3 py-2.5 flex items-center justify-between gap-2 max-w-[330px] mx-auto">
            {[actionMatrix[0], actionMatrix[1], actionMatrix[2], actionMatrix[5]].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.label}
                  onClick={() => btn.onClick()}
                  className={`w-11 h-11 rounded-full flex items-center justify-center ${
                    btn.active ? 'bg-white text-slate-900' : 'bg-white/15 text-white'
                  }`}
                  aria-label={btn.label}
                >
                  <Icon className="w-5 h-5" />
                </button>
              );
            })}
            <button
              onClick={() => onEndCall(elapsed)}
              className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center shadow-lg"
              aria-label={t.call.ended}
            >
              <PhoneOff className="w-5 h-5" />
            </button>
          </div>
        ) : (
          // ----------------- IN-CALL STYLE 1: iOS 27 LIQUID GRID (DEFAULT) -----------------
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-y-4 gap-x-4 max-w-[300px] mx-auto">
              {actionMatrix.map((btn) => {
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

            <div className="flex items-center justify-center gap-3 text-xs text-white/85">
              <button
                onClick={() => onUpdateCall({ isOnHold: !callState.isOnHold })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{t.call.addCall}</span>
              </button>
              <button
                onClick={() => onUpdateSettings({ inCallStyle: 'ios-dynamic-bar' })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>{t.call.minimize}</span>
              </button>
              <button
                onClick={() => onUpdateCall({ showKeypad: false })}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{t.call.contacts}</span>
              </button>
            </div>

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

      {/* Unused icon import safeguard */}
      <ChevronRight className="hidden" />
    </div>
  );
};
