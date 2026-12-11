import React, { useRef, useState } from 'react';
import {
  Delete,
  Phone,
  UserPlus,
  Copy,
  Check,
  ClipboardPaste,
  Voicemail,
} from 'lucide-react';
import {
  AndroidSkinConfig,
  Contact,
  DialerSettings,
} from '../types/dialer';
import { getStrings } from '../data/translations';
import { playDtmfTone, triggerHaptic } from '../utils/dtmfAudio';
import { formatPhoneDisplay, searchContactsT9 } from '../utils/t9Search';
import { ContactAvatar } from './ContactAvatar';

interface KeypadViewProps {
  contacts: Contact[];
  settings: DialerSettings;
  skin: AndroidSkinConfig;
  dialValue: string;
  setDialValue: React.Dispatch<React.SetStateAction<string>>;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2) => void;
  onAddNumberToContacts: (number: string) => void;
  onOpenVoicemail: () => void;
}

const KEYS: {
  digit: string;
  latin: string;
  arabic: string;
  subPlus?: boolean;
  subVm?: boolean;
}[] = [
  { digit: '1', latin: ' ', arabic: ' ', subVm: true },
  { digit: '2', latin: 'ABC', arabic: 'أ ب ت ث' },
  { digit: '3', latin: 'DEF', arabic: 'ج ح خ' },
  { digit: '4', latin: 'GHI', arabic: 'د ذ ر ز' },
  { digit: '5', latin: 'JKL', arabic: 'س ش ص ض' },
  { digit: '6', latin: 'MNO', arabic: 'ط ظ ع غ' },
  { digit: '7', latin: 'PQRS', arabic: 'ف ق ك ل' },
  { digit: '8', latin: 'TUV', arabic: 'م ن هـ' },
  { digit: '9', latin: 'WXYZ', arabic: 'و ي' },
  { digit: '*', latin: '', arabic: '' },
  { digit: '0', latin: '+', arabic: '+', subPlus: true },
  { digit: '#', latin: '', arabic: '' },
];

export const KeypadView: React.FC<KeypadViewProps> = ({
  contacts,
  settings,
  skin,
  dialValue,
  setDialValue,
  onStartCall,
  onAddNumberToContacts,
  onOpenVoicemail,
}) => {
  const t = getStrings(settings.language);
  const [selectedSim, setSelectedSim] = useState<1 | 2>(settings.defaultSim);
  const [copied, setCopied] = useState(false);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);

  const t9Matches = searchContactsT9(contacts, dialValue).slice(0, 3);

  const handleDigitPress = (digit: string) => {
    playDtmfTone(digit, settings.dtmfSound);
    triggerHaptic(12, settings.haptics);
    setDialValue((prev) => (prev.length < 22 ? prev + digit : prev));
  };

  const handlePointerDown = (keyItem: (typeof KEYS)[number]) => {
    longPressFiredRef.current = false;
    if (keyItem.digit === '0' || keyItem.digit === '1') {
      longPressTimerRef.current = window.setTimeout(() => {
        longPressFiredRef.current = true;
        triggerHaptic(24, settings.haptics);
        if (keyItem.digit === '0') {
          playDtmfTone('0', settings.dtmfSound);
          setDialValue((prev) => (prev.length < 22 ? prev + '+' : prev));
        } else if (keyItem.digit === '1') {
          onOpenVoicemail();
        }
      }, 520);
    }
  };

  const handlePointerUp = (keyItem: (typeof KEYS)[number]) => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    if (!longPressFiredRef.current) {
      handleDigitPress(keyItem.digit);
    }
  };

  const handleBackspace = () => {
    triggerHaptic(8, settings.haptics);
    setDialValue((prev) => prev.slice(0, -1));
  };

  const handleCopy = async () => {
    if (!dialValue) return;
    try {
      await navigator.clipboard.writeText(dialValue);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const cleaned = text.replace(/[^\d+*#]/g, '').slice(0, 22);
      if (cleaned) {
        setDialValue(cleaned);
        triggerHaptic(12, settings.haptics);
      }
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const keyShapeClass = {
    circle: 'rounded-full aspect-square max-w-[74px] w-full',
    squircle: 'rounded-[22px] h-[64px] w-full',
    pill: 'rounded-full h-[60px] w-full',
    'soft-square': 'rounded-2xl h-[64px] w-full',
  }[skin.keyShape];

  const weightClass = {
    light: 'font-light',
    regular: 'font-normal',
    semibold: 'font-semibold',
  }[settings.keypadWeight];

  return (
    <div className="flex flex-col justify-end h-full px-5 pb-2 pt-2 select-none">
      {/* Top utility / T9 Predictive Match Area */}
      <div className="flex-1 flex flex-col justify-end min-h-[116px] mb-2">
        {t9Matches.length > 0 ? (
          <div className="mb-2 space-y-1.5 max-h-[136px] overflow-y-auto no-scrollbar">
            <div
              className="text-[11px] font-medium px-1"
              style={{ color: 'var(--gd-text-muted)' }}
            >
              {t.keypad.matches}
            </div>
            {t9Matches.map(({ contact, matchedNumber }) => {
              const fullName = `${contact.firstName} ${contact.lastName}`.trim();
              return (
                <button
                  key={contact.id}
                  onClick={() => onStartCall(matchedNumber, contact, selectedSim)}
                  className={`w-full flex items-center justify-between px-3 py-2 ${skin.cardRadius} liquid-glass transition-transform active:scale-[0.98] min-h-[48px]`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ContactAvatar contact={contact} name={fullName} size="sm" />
                    <div className="text-start min-w-0">
                      <div className="text-sm font-semibold truncate">{fullName}</div>
                      <div
                        className="text-xs tabular-nums truncate"
                        dir="ltr"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        {matchedNumber}
                      </div>
                    </div>
                  </div>
                  <span
                    className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: 'var(--gd-call)', color: '#fff' }}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Dialed Number Display */}
        <div className="flex flex-col items-center justify-center py-1">
          <div className="flex items-center justify-center gap-2 w-full min-h-[48px]">
            <span
              dir="ltr"
              className={`tabular-nums tracking-tight text-center transition-all truncate max-w-full ${
                dialValue.length > 13
                  ? 'text-2xl'
                  : dialValue.length > 9
                    ? 'text-[30px]'
                    : 'text-[34px]'
              } ${weightClass}`}
              style={{ color: 'var(--gd-text)' }}
            >
              {formatPhoneDisplay(dialValue) || '\u00A0'}
            </span>
          </div>

          {/* Action Links under Number */}
          <div className="flex items-center justify-center gap-4 min-h-[28px]">
            {dialValue ? (
              <>
                <button
                  onClick={() => onAddNumberToContacts(dialValue)}
                  className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={{ color: 'var(--gd-accent)' }}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>{t.keypad.addNumber}</span>
                </button>
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg hover:opacity-80 transition-opacity whitespace-nowrap"
                  style={{ color: 'var(--gd-text-muted)' }}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? t.keypad.copied : t.keypad.copy}</span>
                </button>
              </>
            ) : (
              <button
                onClick={handlePaste}
                className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg opacity-65 hover:opacity-100 transition-opacity whitespace-nowrap"
                style={{ color: 'var(--gd-text-muted)' }}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>{t.keypad.paste}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dual SIM Switcher for Android */}
      {settings.dualSimEnabled && (
        <div className="flex justify-center mb-2.5">
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl liquid-glass"
            role="group"
            aria-label="SIM Selection"
          >
            {([1, 2] as const).map((slot) => {
              const active = selectedSim === slot;
              const simLabel = slot === 1 ? settings.sim1Label : settings.sim2Label;
              return (
                <button
                  key={slot}
                  onClick={() => {
                    triggerHaptic(8, settings.haptics);
                    setSelectedSim(slot);
                  }}
                  className="px-3 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap shrink-0"
                  style={{
                    background: active ? 'var(--gd-accent)' : 'transparent',
                    color: active ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                  }}
                >
                  SIM {slot} · {simLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* iOS 27 Liquid Glass Keypad Grid (Always LTR for authentic phone layout) */}
      <div
        dir="ltr"
        className="grid grid-cols-3 gap-x-4 gap-y-2.5 max-w-[292px] w-full mx-auto place-items-center"
      >
        {KEYS.map((item) => (
          <button
            key={item.digit}
            type="button"
            onPointerDown={() => handlePointerDown(item)}
            onPointerUp={() => handlePointerUp(item)}
            onPointerLeave={() => {
              if (longPressTimerRef.current) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
              }
            }}
            className={`${keyShapeClass} dial-key-glass flex flex-col items-center justify-center min-h-[44px] min-w-[44px]`}
            style={{ color: 'var(--gd-text)' }}
          >
            <span
              className={`leading-none tabular-nums ${
                item.digit === '*' ? 'text-3xl pt-2' : 'text-[27px]'
              } ${weightClass}`}
            >
              {item.digit}
            </span>
            {item.subVm ? (
              <Voicemail
                className="w-3 h-3 mt-0.5 opacity-60"
                style={{ color: 'var(--gd-text-muted)' }}
              />
            ) : item.latin || item.subPlus ? (
              <span
                className="text-[9px] font-semibold tracking-[0.12em] mt-0.5 leading-none uppercase whitespace-nowrap"
                style={{ color: 'var(--gd-text-muted)' }}
              >
                {settings.arabicKeypadLetters && item.arabic.trim()
                  ? item.arabic
                  : item.latin}
              </span>
            ) : (
              <span className="h-[11px]" />
            )}
          </button>
        ))}

        {/* Bottom Call Row: Spacer | Green Call Button | Backspace */}
        <div className="w-full flex items-center justify-center">
          {settings.dualSimEnabled && (
            <button
              type="button"
              onClick={() => {
                const altSim = selectedSim === 1 ? 2 : 1;
                if (dialValue) onStartCall(dialValue, undefined, altSim);
              }}
              disabled={!dialValue}
              title={`Call via SIM ${selectedSim === 1 ? 2 : 1}`}
              className={`w-11 h-11 rounded-full flex items-center justify-center text-[11px] font-bold liquid-glass transition-opacity ${
                dialValue ? 'opacity-90 hover:opacity-100' : 'opacity-0 pointer-events-none'
              }`}
              style={{ color: 'var(--gd-text)' }}
            >
              S{selectedSim === 1 ? 2 : 1}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            if (dialValue) {
              triggerHaptic(18, settings.haptics);
              onStartCall(dialValue, t9Matches[0]?.contact, selectedSim);
            }
          }}
          aria-label={t.common.call}
          className={`${
            skin.keyShape === 'pill' ? 'rounded-full w-full h-[60px]' : 'rounded-full w-[70px] h-[70px]'
          } flex items-center justify-center shadow-lg transition-transform active:scale-95`}
          style={{
            background: 'linear-gradient(145deg, #22c55e, #16a34a)',
            color: '#ffffff',
            boxShadow: '0 10px 26px -6px rgba(34, 197, 94, 0.55)',
          }}
        >
          <Phone className="w-7 h-7 fill-current" />
        </button>

        <div className="w-full flex items-center justify-center">
          <button
            type="button"
            onClick={handleBackspace}
            onDoubleClick={() => setDialValue('')}
            aria-label="Backspace"
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-opacity min-h-[44px] min-w-[44px] ${
              dialValue ? 'opacity-85 hover:opacity-100' : 'opacity-0 pointer-events-none'
            }`}
            style={{ color: 'var(--gd-text)' }}
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
};
