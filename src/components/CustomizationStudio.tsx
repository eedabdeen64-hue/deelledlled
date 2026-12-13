import React, { useState } from 'react';
import {
  Palette,
  Type,
  Smartphone,
  Sliders,
  PhoneIncoming,
  PhoneCall,
  Layers,
  Check,
  X,
} from 'lucide-react';
import {
  AndroidNavMode,
  AndroidSkinId,
  DeviceFrameId,
  DialerSettings,
  FontSizeScale,
  InCallStyle,
  IncomingCallStyle,
  KeypadWeight,
} from '../types/dialer';
import {
  ANDROID_SKINS,
  DEVICE_FRAMES,
  FONT_OPTIONS,
  INCOMING_CALL_STYLES,
  IN_CALL_STYLES,
  THEMES,
} from '../data/themesAndFonts';
import { getStrings } from '../data/translations';

interface CustomizationStudioProps {
  settings: DialerSettings;
  onUpdateSettings: (patch: Partial<DialerSettings>) => void;
  onSimulateIncomingCall: () => void;
  onSimulateActiveCall?: () => void;
  isModal?: boolean;
  onClose?: () => void;
}

type StudioSection = 'callScreens' | 'skins' | 'themes' | 'fonts' | 'system';

export const CustomizationStudio: React.FC<CustomizationStudioProps> = ({
  settings,
  onUpdateSettings,
  onSimulateIncomingCall,
  onSimulateActiveCall,
  isModal = false,
  onClose,
}) => {
  const t = getStrings(settings.language);
  const [section, setSection] = useState<StudioSection>('callScreens');
  const [themeFilter, setThemeFilter] = useState<'all' | 'dark' | 'light'>('all');
  const [fontFilter, setFontFilter] = useState<'all' | 'ar' | 'latin'>('all');

  const tabs: { id: StudioSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'callScreens', label: t.studio.callScreens, icon: Layers },
    { id: 'skins', label: t.studio.androidSkins, icon: Smartphone },
    { id: 'themes', label: t.studio.themes, icon: Palette },
    { id: 'fonts', label: t.studio.fonts, icon: Type },
    { id: 'system', label: t.studio.systemOptions, icon: Sliders },
  ];

  return (
    <div
      className={`flex flex-col h-full ${isModal ? 'rounded-t-3xl' : 'rounded-3xl'} liquid-glass overflow-hidden`}
      style={{
        background: isModal ? 'var(--gd-bg)' : undefined,
        color: 'var(--gd-text)',
      }}
    >
      {/* Header */}
      <div className="px-5 pt-4 pb-3 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">{t.studio.title}</h2>
          <p className="text-xs truncate mt-0.5" style={{ color: 'var(--gd-text-muted)' }}>
            {t.studio.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onSimulateIncomingCall}
            className="px-3.5 h-9 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm transition-transform active:scale-95"
            style={{ background: 'var(--gd-call)', color: '#fff' }}
          >
            <PhoneIncoming className="w-3.5 h-3.5" />
            <span>{t.common.simulateCall}</span>
          </button>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center"
              aria-label={t.common.close}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Section Tabs */}
      <div className="px-4 py-2.5 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSection(tab.id)}
              className="px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              style={{
                background: active ? 'var(--gd-accent)' : 'var(--gd-surface)',
                color: active ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
              }}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Section Content */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4">
        {section === 'callScreens' && (
          <div className="space-y-5">
            {/* Incoming Answer Styles */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold">{t.studio.incomingTitle}</h3>
                <button
                  onClick={onSimulateIncomingCall}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5"
                  style={{ background: 'var(--gd-call)', color: '#fff' }}
                >
                  <PhoneIncoming className="w-3.5 h-3.5" />
                  <span>{t.common.simulateCall}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INCOMING_CALL_STYLES.map((styleItem) => {
                  const active = settings.incomingStyle === styleItem.id;
                  return (
                    <button
                      key={styleItem.id}
                      onClick={() =>
                        onUpdateSettings({
                          incomingStyle: styleItem.id as IncomingCallStyle,
                        })
                      }
                      className="p-3 rounded-2xl border text-start flex flex-col justify-between gap-1.5 transition-all"
                      style={{
                        background: active ? 'var(--gd-surface-elevated)' : 'var(--gd-surface)',
                        borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs font-bold">
                          {settings.language === 'ar' ? styleItem.nameAr : styleItem.nameEn}
                        </span>
                        {active && (
                          <Check
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--gd-accent)' }}
                          />
                        )}
                      </div>
                      <p
                        className="text-[11px] leading-relaxed"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        {settings.language === 'ar' ? styleItem.descAr : styleItem.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* In-Call Screen Styles */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold">{t.studio.inCallTitle}</h3>
                {onSimulateActiveCall && (
                  <button
                    onClick={onSimulateActiveCall}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5"
                    style={{
                      background: 'var(--gd-accent)',
                      color: 'var(--gd-accent-text)',
                    }}
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    <span>{t.studio.testActiveCall}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {IN_CALL_STYLES.map((styleItem) => {
                  const active = settings.inCallStyle === styleItem.id;
                  return (
                    <button
                      key={styleItem.id}
                      onClick={() =>
                        onUpdateSettings({ inCallStyle: styleItem.id as InCallStyle })
                      }
                      className="p-3 rounded-2xl border text-start flex flex-col justify-between gap-1.5 transition-all"
                      style={{
                        background: active ? 'var(--gd-surface-elevated)' : 'var(--gd-surface)',
                        borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 w-full">
                        <span className="text-xs font-bold">
                          {settings.language === 'ar' ? styleItem.nameAr : styleItem.nameEn}
                        </span>
                        {active && (
                          <Check
                            className="w-4 h-4 shrink-0"
                            style={{ color: 'var(--gd-accent)' }}
                          />
                        )}
                      </div>
                      <p
                        className="text-[11px] leading-relaxed"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        {settings.language === 'ar' ? styleItem.descAr : styleItem.descEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {section === 'skins' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ANDROID_SKINS.map((skin) => {
                const active = settings.androidSkin === skin.id;
                return (
                  <button
                    key={skin.id}
                    onClick={() => onUpdateSettings({ androidSkin: skin.id as AndroidSkinId })}
                    className="p-3.5 rounded-2xl text-start transition-all border flex flex-col justify-between gap-2"
                    style={{
                      background: active ? 'var(--gd-surface-elevated)' : 'var(--gd-surface)',
                      borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span className="text-sm font-bold">
                        {settings.language === 'ar' ? skin.nameAr : skin.nameEn}
                      </span>
                      {active && (
                        <span
                          className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: 'var(--gd-accent)', color: 'var(--gd-accent-text)' }}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    <p
                      className="text-xs leading-relaxed"
                      style={{ color: 'var(--gd-text-muted)' }}
                    >
                      {settings.language === 'ar' ? skin.descriptionAr : skin.descriptionEn}
                    </p>
                    <div
                      className="text-[11px] font-medium"
                      style={{ color: 'var(--gd-accent)' }}
                    >
                      {skin.brandTag}
                    </div>
                  </button>
                );
              })}
            </div>

            {!isModal && (
              <div className="pt-2 space-y-2">
                <div className="text-xs font-bold">{t.studio.deviceViewport}</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DEVICE_FRAMES.map((frame) => {
                    const active = settings.deviceFrame === frame.id;
                    return (
                      <button
                        key={frame.id}
                        onClick={() =>
                          onUpdateSettings({ deviceFrame: frame.id as DeviceFrameId })
                        }
                        className="px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors"
                        style={{
                          background: active ? 'var(--gd-accent)' : 'var(--gd-surface)',
                          color: active ? 'var(--gd-accent-text)' : 'var(--gd-text)',
                          borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                        }}
                      >
                        {settings.language === 'ar' ? frame.nameAr : frame.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {section === 'themes' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl liquid-glass gap-1">
                {(['all', 'dark', 'light'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setThemeFilter(mode)}
                    className="px-3 py-1 rounded-lg text-xs font-semibold"
                    style={{
                      background: themeFilter === mode ? 'var(--gd-accent)' : 'transparent',
                      color:
                        themeFilter === mode
                          ? 'var(--gd-accent-text)'
                          : 'var(--gd-text-muted)',
                    }}
                  >
                    {mode === 'all'
                      ? `${t.common.all} (${THEMES.length})`
                      : mode === 'dark'
                        ? settings.language === 'ar'
                          ? 'ليلي'
                          : 'Dark'
                        : settings.language === 'ar'
                          ? 'نهاري'
                          : 'Light'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {THEMES.filter((th) =>
                themeFilter === 'all' ? true : th.mode === themeFilter
              ).map((theme) => {
                const active = settings.themeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    onClick={() => onUpdateSettings({ themeId: theme.id })}
                    className="p-3 rounded-2xl border flex items-center justify-between gap-3 text-start transition-all"
                    style={{
                      background: active ? 'var(--gd-surface-elevated)' : 'var(--gd-surface)',
                      borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl shrink-0 border border-white/20 flex items-end justify-end p-1"
                        style={{ background: theme.previewSwatch[0] }}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full"
                          style={{ background: theme.previewSwatch[1] }}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">
                          {settings.language === 'ar' ? theme.nameAr : theme.nameEn}
                        </div>
                        <div
                          className="text-[11px] truncate mt-0.5"
                          style={{ color: 'var(--gd-text-muted)' }}
                        >
                          {theme.mode === 'dark'
                            ? settings.language === 'ar'
                              ? 'وضع ليلي'
                              : 'Dark'
                            : settings.language === 'ar'
                              ? 'وضع نهاري'
                              : 'Light'}
                        </div>
                      </div>
                    </div>
                    {active && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--gd-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {section === 'fonts' && (
          <div className="space-y-4">
            <div className="inline-flex p-1 rounded-xl liquid-glass gap-1">
              {(['all', 'ar', 'latin'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFontFilter(cat)}
                  className="px-3 py-1 rounded-lg text-xs font-semibold"
                  style={{
                    background: fontFilter === cat ? 'var(--gd-accent)' : 'transparent',
                    color:
                      fontFilter === cat ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                  }}
                >
                  {cat === 'all'
                    ? `${t.common.all} (${FONT_OPTIONS.length})`
                    : cat === 'ar'
                      ? settings.language === 'ar'
                        ? 'خطوط عربية'
                        : 'Arabic'
                      : settings.language === 'ar'
                        ? 'عالمية ورقمية'
                        : 'Latin & Mono'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {FONT_OPTIONS.filter((f) => {
                if (fontFilter === 'all') return true;
                const isLatinOnly = ['jakarta', 'outfit', 'dm-sans', 'manrope', 'sora', 'montserrat', 'jetbrains-mono'].includes(f.id);
                return fontFilter === 'latin' ? isLatinOnly : !isLatinOnly;
              }).map((font) => {
                const active = settings.fontId === font.id;
                return (
                  <button
                    key={font.id}
                    onClick={() => onUpdateSettings({ fontId: font.id })}
                    className="p-3 rounded-2xl border text-start flex items-center justify-between gap-2 transition-all"
                    style={{
                      fontFamily: font.family,
                      background: active ? 'var(--gd-surface-elevated)' : 'var(--gd-surface)',
                      borderColor: active ? 'var(--gd-accent)' : 'var(--gd-border)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">
                        {settings.language === 'ar' ? font.nameAr : font.nameEn}
                      </div>
                      <div
                        className="text-[11px] truncate mt-0.5"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        {settings.language === 'ar' ? font.categoryAr : font.categoryEn} · 055 314 8820
                      </div>
                    </div>
                    {active && (
                      <Check
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--gd-accent)' }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Font Size & Keypad Weight */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-2xl liquid-glass space-y-2">
                <div className="text-xs font-bold">{t.studio.fontSize}</div>
                <div className="grid grid-cols-4 gap-1">
                  {(['sm', 'md', 'lg', 'xl'] as FontSizeScale[]).map((sc) => (
                    <button
                      key={sc}
                      onClick={() => onUpdateSettings({ fontSizeScale: sc })}
                      className="py-1.5 rounded-lg text-xs font-semibold uppercase"
                      style={{
                        background:
                          settings.fontSizeScale === sc ? 'var(--gd-accent)' : 'transparent',
                        color:
                          settings.fontSizeScale === sc
                            ? 'var(--gd-accent-text)'
                            : 'var(--gd-text-muted)',
                      }}
                    >
                      {sc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-2xl liquid-glass space-y-2">
                <div className="text-xs font-bold">{t.studio.keypadWeight}</div>
                <div className="grid grid-cols-3 gap-1">
                  {(['light', 'regular', 'semibold'] as KeypadWeight[]).map((wt) => (
                    <button
                      key={wt}
                      onClick={() => onUpdateSettings({ keypadWeight: wt })}
                      className="py-1.5 rounded-lg text-xs font-semibold capitalize"
                      style={{
                        background:
                          settings.keypadWeight === wt ? 'var(--gd-accent)' : 'transparent',
                        color:
                          settings.keypadWeight === wt
                            ? 'var(--gd-accent-text)'
                            : 'var(--gd-text-muted)',
                      }}
                    >
                      {wt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'system' && (
          <div className="space-y-3">
            {/* Language Switch */}
            <div className="p-3.5 rounded-2xl liquid-glass flex items-center justify-between gap-3">
              <span className="text-xs font-bold">{t.studio.language}</span>
              <div className="inline-flex p-1 rounded-xl liquid-glass gap-1">
                <button
                  onClick={() => onUpdateSettings({ language: 'ar' })}
                  className="px-3 py-1 rounded-lg text-xs font-semibold"
                  style={{
                    background: settings.language === 'ar' ? 'var(--gd-accent)' : 'transparent',
                    color:
                      settings.language === 'ar' ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                  }}
                >
                  العربية
                </button>
                <button
                  onClick={() => onUpdateSettings({ language: 'en' })}
                  className="px-3 py-1 rounded-lg text-xs font-semibold"
                  style={{
                    background: settings.language === 'en' ? 'var(--gd-accent)' : 'transparent',
                    color:
                      settings.language === 'en' ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                  }}
                >
                  English
                </button>
              </div>
            </div>

            {/* Android Navigation Bar Mode */}
            <div className="p-3.5 rounded-2xl liquid-glass space-y-2">
              <div className="text-xs font-bold">{t.studio.navBarStyle}</div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'gesture', ar: 'إيماءات حديثة', en: 'Gestures' },
                  { id: 'three-button', ar: '3 أزرار أندرويد', en: '3-Button' },
                  { id: 'hidden', ar: 'مخفي', en: 'Hidden' },
                ] as { id: AndroidNavMode; ar: string; en: string }[]).map((nav) => (
                  <button
                    key={nav.id}
                    onClick={() => onUpdateSettings({ navMode: nav.id })}
                    className="py-2 rounded-xl text-xs font-semibold"
                    style={{
                      background:
                        settings.navMode === nav.id ? 'var(--gd-accent)' : 'var(--gd-surface)',
                      color:
                        settings.navMode === nav.id
                          ? 'var(--gd-accent-text)'
                          : 'var(--gd-text-muted)',
                    }}
                  >
                    {settings.language === 'ar' ? nav.ar : nav.en}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <div className="rounded-2xl liquid-glass divide-y divide-white/10">
              {[
                { key: 'dtmfSound' as const, label: t.studio.dtmfSounds },
                { key: 'haptics' as const, label: t.studio.haptics },
                { key: 'arabicKeypadLetters' as const, label: t.studio.arabicT9 },
                { key: 'dualSimEnabled' as const, label: t.studio.dualSim },
                {
                  key: 'nativeTelCalls' as const,
                  label:
                    settings.language === 'ar'
                      ? 'فتح شريحة أندرويد الفعلية عند الاتصال (tel:)'
                      : 'Launch Android Native Dialer Intent (tel:)',
                },
              ].map((item) => (
                <label
                  key={item.key}
                  className="p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-xs font-semibold">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>
              ))}
            </div>

            {/* Dual-SIM Carrier Names */}
            {settings.dualSimEnabled && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-2xl liquid-glass space-y-1">
                  <div className="text-[11px]" style={{ color: 'var(--gd-text-muted)' }}>
                    SIM 1
                  </div>
                  <input
                    type="text"
                    value={settings.sim1Label}
                    onChange={(e) => onUpdateSettings({ sim1Label: e.target.value })}
                    className="w-full bg-transparent text-xs font-bold focus:outline-none"
                  />
                </div>
                <div className="p-3 rounded-2xl liquid-glass space-y-1">
                  <div className="text-[11px]" style={{ color: 'var(--gd-text-muted)' }}>
                    SIM 2
                  </div>
                  <input
                    type="text"
                    value={settings.sim2Label}
                    onChange={(e) => onUpdateSettings({ sim2Label: e.target.value })}
                    className="w-full bg-transparent text-xs font-bold focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
