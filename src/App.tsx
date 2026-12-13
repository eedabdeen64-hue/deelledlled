import { useEffect, useMemo, useState } from 'react';
import { PhoneIncoming, Palette, Smartphone } from 'lucide-react';
import {
  ActiveCallState,
  CallLogEntry,
  Contact,
  DialerSettings,
  DialerTab,
  VoicemailItem,
} from './types/dialer';
import {
  ANDROID_SKINS,
  DEVICE_FRAMES,
  FONT_OPTIONS,
  THEMES,
} from './data/themesAndFonts';
import {
  INITIAL_CONTACTS,
  INITIAL_RECENTS,
  INITIAL_VOICEMAILS,
} from './data/seedData';
import { getStrings } from './data/translations';
import { DialerShell } from './components/DialerShell';
import { CustomizationStudio } from './components/CustomizationStudio';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallModal';
import { NativeDialer, isNativeAndroid, NativeCallState } from './nativeDialer';

const STORAGE_KEYS = {
  contacts: 'gd27_contacts_v1',
  recents: 'gd27_recents_v1',
  voicemails: 'gd27_voicemails_v1',
  settings: 'gd27_settings_v1',
};

const DEFAULT_SETTINGS: DialerSettings = {
  themeId: 'ios27-obsidian',
  fontId: 'cairo',
  androidSkin: 'ios27',
  deviceFrame: 's25',
  navMode: 'gesture',
  language: 'ar',
  dtmfSound: true,
  haptics: true,
  arabicKeypadLetters: true,
  dualSimEnabled: true,
  sim1Label: 'STC 5G',
  sim2Label: 'Mobily',
  defaultSim: 1,
  keypadWeight: 'regular',
  fontSizeScale: 'md',
  oneHandedMode: false,
  nativeTelCalls: false,
  incomingStyle: 'ios27-poster',
  inCallStyle: 'ios27-grid',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<DialerTab>('keypad');
  const [contacts, setContacts] = useState<Contact[]>(() => {
    const saved = loadFromStorage(STORAGE_KEYS.contacts, INITIAL_CONTACTS);
    const existingIds = new Set(saved.map((c) => c.id));
    const missingSeeds = INITIAL_CONTACTS.filter((c) => !existingIds.has(c.id));
    return missingSeeds.length > 0 ? [...saved, ...missingSeeds] : saved;
  });
  const [recents, setRecents] = useState<CallLogEntry[]>(() =>
    loadFromStorage(STORAGE_KEYS.recents, INITIAL_RECENTS)
  );
  const [voicemails, setVoicemails] = useState<VoicemailItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.voicemails, INITIAL_VOICEMAILS)
  );
  const [settings, setSettings] = useState<DialerSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<DialerSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [isDefaultDialer, setIsDefaultDialer] = useState(false);

  useEffect(() => {
    if (!isNativeAndroid) return;
    let removeListener: (() => Promise<void>) | undefined;
    NativeDialer.isDefaultDialer().then((r) => setIsDefaultDialer(r.isDefault)).catch(() => {});
    const syncCallState = (event: NativeCallState) => {
      if (event.state === 'disconnected' || event.state === 'unknown') { setActiveCall(null); return; }
      const number = event.number || '';
      const matched = contacts.find((c) => c.phones.some((p) => p.number.replace(/\\D/g, '') === number.replace(/\\D/g, '')));
      const name = matched ? `${matched.firstName} ${matched.lastName}`.trim() : number;
      setActiveCall((prev) => ({
        status: event.state === 'incoming' ? 'incoming' : event.state === 'connected' ? 'connected' : 'dialing',
        contact: matched || prev?.contact, name: name || prev?.name || number, number: number || prev?.number || '',
        simSlot: prev?.simSlot || settings.defaultSim, isVideo: false,
        startedAt: event.state === 'connected' ? (prev?.startedAt || Date.now()) : prev?.startedAt,
        isMuted: prev?.isMuted || false, isSpeaker: prev?.isSpeaker || false,
        isOnHold: event.state === 'holding', isRecording: false, showKeypad: prev?.showKeypad || false,
      }));
    };
    NativeDialer.addListener('callState', syncCallState).then((listener) => { removeListener = () => listener.remove(); }).catch(() => {});
    NativeDialer.getCurrentCallState().then(syncCallState).catch(() => {});
    return () => { removeListener?.(); };
  }, [contacts, settings.defaultSim]);

  useEffect(() => {
    if (!isNativeAndroid) return;
    let cancelled = false;
    const loadNativePhoneData = async () => {
      try {
        const role = await NativeDialer.isDefaultDialer();
        setIsDefaultDialer(role.isDefault);
        if (!role.isDefault) return;
        try { await NativeDialer.requestPermissionsForDialer(); } catch { /* Read APIs below report individual permission failures. */ }
        const [contactsResponse, logsResponse] = await Promise.all([
          NativeDialer.getDeviceContacts().catch(() => ({ contacts: [] })),
          NativeDialer.getCallLogs().catch(() => ({ calls: [] })),
        ]);
        if (cancelled) return;
        const deviceContacts = contactsResponse.contacts;
        const deviceLogs = logsResponse.calls;
        const nativeContacts: Contact[] = deviceContacts.map((item) => {
          const parts = item.displayName.trim().split(/\\s+/);
          return {
            id: item.id,
            firstName: parts.shift() || item.displayName,
            lastName: parts.join(' '),
            phones: item.phones.map((phone, index) => ({
              id: `${item.id}-phone-${index}`,
              label: phone.label,
              number: phone.number,
              isPrimary: index === 0,
            })),
            group: 'other',
            isFavorite: false,
            posterStyle: INITIAL_CONTACTS[0].posterStyle,
          };
        });
        const seedIds = new Set(INITIAL_CONTACTS.map((item) => item.id));
        setContacts((previous) => [
          ...previous.filter((item) => !seedIds.has(item.id) && !item.id.startsWith('android-contact-')),
          ...nativeContacts,
        ]);
        setRecents(deviceLogs.map((entry) => {
          const normalized = entry.number.replace(/\\D/g, '');
          const matched = nativeContacts.find((contact) =>
            contact.phones.some((phone) => phone.number.replace(/\\D/g, '') === normalized)
          );
          return {
            id: `android-call-${entry.id}`,
            contactId: matched?.id,
            name: entry.name || (matched ? `${matched.firstName} ${matched.lastName}`.trim() : entry.number),
            number: entry.number,
            label: 'mobile',
            type: entry.type,
            timestamp: new Date(entry.date).toISOString(),
            durationSeconds: entry.durationSeconds,
            simSlot: 1 as const,
            isVideo: false,
          };
        }));
      } catch (error) {
        console.warn('Unable to sync Android phone data', error);
      }
    };
    loadNativePhoneData();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
    } catch {
      // Ignore storage quota errors
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recents, JSON.stringify(recents));
    } catch {
      // Ignore storage quota errors
    }
  }, [recents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.voicemails, JSON.stringify(voicemails));
    } catch {
      // Ignore storage quota errors
    }
  }, [voicemails]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const activeTheme = useMemo(
    () => THEMES.find((th) => th.id === settings.themeId) || THEMES[0],
    [settings.themeId]
  );

  const activeFont = useMemo(
    () => FONT_OPTIONS.find((f) => f.id === settings.fontId) || FONT_OPTIONS[0],
    [settings.fontId]
  );

  const activeSkin = useMemo(
    () => ANDROID_SKINS.find((s) => s.id === settings.androidSkin) || ANDROID_SKINS[0],
    [settings.androidSkin]
  );

  const activeFrame = useMemo(
    () => DEVICE_FRAMES.find((f) => f.id === settings.deviceFrame) || DEVICE_FRAMES[0],
    [settings.deviceFrame]
  );

  useEffect(() => {
    const html = document.documentElement;
    html.lang = settings.language;
    html.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    if (activeTheme.mode === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [settings.language, activeTheme.mode]);

  const t = getStrings(settings.language);

  const handleUpdateSettings = (patch: Partial<DialerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleStartCall = async (
    number: string, contact?: Contact, simSlot: 1 | 2 = settings.defaultSim, isVideo = false
  ) => {
    const sanitized = number.replace(/[^\d+*#]/g, '');
    if (!sanitized) return;
    if (isNativeAndroid) {
      try {
        const role = await NativeDialer.isDefaultDialer();
        if (!role.isDefault) {
          const requested = await NativeDialer.requestDefaultDialer();
          setIsDefaultDialer(!!requested.isDefault);
          if (!requested.isDefault) return;
        }
        await NativeDialer.requestPermissionsForDialer();
        await NativeDialer.placeCall({ number: sanitized });
      } catch (error) {
        console.error('Native call failed', error);
        alert(error instanceof Error ? error.message : 'تعذر بدء الاتصال');
      }
      return;
    }
    window.location.href = `tel:${sanitized}`;
  };

  const handleRequestDefaultDialer = async () => {
    try {
      const result = await NativeDialer.requestDefaultDialer();
      setIsDefaultDialer(!!result.isDefault);
      if (result.isDefault) await NativeDialer.requestPermissionsForDialer();
    } catch (error) {
      alert(error instanceof Error ? error.message : 'تعذر تفعيل تطبيق الهاتف');
    }
  };

  const handleAcceptIncoming = async () => {
    if (isNativeAndroid) { try { await NativeDialer.answer(); } catch (error) { console.error(error); } return; }
    setActiveCall((prev) => prev ? { ...prev, status: 'connected', startedAt: Date.now() } : null);
  };

  const handleCallUpdate = (patch: Partial<ActiveCallState>) => {
    if (isNativeAndroid) {
      if (patch.isMuted !== undefined) NativeDialer.setMuted({ muted: patch.isMuted }).catch(console.error);
      if (patch.isSpeaker !== undefined) NativeDialer.setSpeaker({ enabled: patch.isSpeaker }).catch(console.error);
      if (patch.isOnHold !== undefined) NativeDialer.hold().catch(console.error);
    }
    setActiveCall((prev) => prev ? { ...prev, ...patch } : null);
  };

  const handleSimulateIncomingCall = () => {
    const candidates = contacts.filter((c) => !c.isMyCard && c.avatarUrl);
    const caller = candidates[Math.floor(Math.random() * candidates.length)] || contacts[1];
    const displayName = caller
      ? `${caller.firstName} ${caller.lastName}`.trim()
      : '+966 55 314 8820';

    setActiveCall({
      status: 'incoming',
      contact: caller,
      name: displayName,
      number: caller?.phones[0]?.number || '+966 55 314 8820',
      simSlot: 1,
      isVideo: false,
      isMuted: false,
      isSpeaker: false,
      isOnHold: false,
      isRecording: false,
      showKeypad: false,
    });
  };

  const handleSimulateActiveCall = () => {
    const candidates = contacts.filter((c) => !c.isMyCard && c.avatarUrl);
    const caller = candidates[0] || contacts[1];
    const displayName = caller
      ? `${caller.firstName} ${caller.lastName}`.trim()
      : '+966 55 314 8820';

    setActiveCall({
      status: 'connected',
      contact: caller,
      name: displayName,
      number: caller?.phones[0]?.number || '+966 55 314 8820',
      simSlot: 1,
      isVideo: false,
      startedAt: Date.now(),
      isMuted: false,
      isSpeaker: false,
      isOnHold: false,
      isRecording: false,
      showKeypad: false,
    });
  };

  const handleEndCall = (durationSeconds: number) => {
    if (isNativeAndroid) {
      const action = activeCall?.status === 'incoming' ? NativeDialer.reject() : NativeDialer.disconnect();
      action.catch(console.error);
      return;
    }
    if (activeCall) {
      const logEntry: CallLogEntry = {
        id: `rec-${Date.now()}`,
        contactId: activeCall.contact?.id,
        name: activeCall.name,
        number: activeCall.number,
        label: activeCall.contact
          ? activeCall.isVideo
            ? t.common.video
            : t.common.mobile
          : t.common.unknown,
        type:
          activeCall.status === 'incoming'
            ? 'missed'
            : activeCall.startedAt
              ? 'outgoing'
              : 'outgoing',
        timestamp: new Date().toISOString(),
        durationSeconds,
        simSlot: activeCall.simSlot,
        isVideo: activeCall.isVideo,
      };
      setRecents((prev) => [logEntry, ...prev]);
    }
    setActiveCall(null);
  };

  const handleSaveContact = (saved: Contact) => {
    setContacts((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      if (exists) {
        return prev.map((c) => (c.id === saved.id ? saved : c));
      }
      return [saved, ...prev];
    });
  };

  const handleDeleteContact = (contactId: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== contactId));
  };

  const handleToggleFavorite = (contactId: string) => {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId ? { ...c, isFavorite: !c.isFavorite } : c
      )
    );
  };

  const handleToggleBlock = (contactId: string) => {
    setContacts((prev) =>
      prev.map((c) =>
        c.id === contactId ? { ...c, isBlocked: !c.isBlocked } : c
      )
    );
  };

  const handleImportContacts = (imported: Contact[]) => {
    setContacts((prev) => [...imported, ...prev]);
  };

  const rootThemeStyle = {
    '--gd-bg': activeTheme.vars.bg,
    '--gd-bg-gradient': activeTheme.vars.bgGradient,
    '--gd-surface': activeTheme.vars.surface,
    '--gd-surface-elevated': activeTheme.vars.surfaceElevated,
    '--gd-dock': activeTheme.vars.dock,
    '--gd-border': activeTheme.vars.border,
    '--gd-specular': activeTheme.vars.specular,
    '--gd-text': activeTheme.vars.text,
    '--gd-text-muted': activeTheme.vars.textMuted,
    '--gd-accent': activeTheme.vars.accent,
    '--gd-accent-text': activeTheme.vars.accentText,
    '--gd-call': activeTheme.vars.call,
    '--gd-danger': activeTheme.vars.danger,
    '--gd-key-bg': activeTheme.vars.keyBg,
    '--gd-key-active': activeTheme.vars.keyActive,
    '--gd-font': activeFont.family,
    fontFamily: activeFont.family,
    background: activeTheme.vars.bgGradient,
    color: activeTheme.vars.text,
  } as React.CSSProperties;

  return (
    <div
      style={rootThemeStyle}
      className="min-h-screen w-full transition-colors duration-300"
    >
      {isNativeAndroid && !isDefaultDialer && (
        <div className="fixed top-2 inset-x-3 z-[100] flex items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-zinc-950/95 p-3 text-white shadow-2xl">
          <div className="text-xs leading-5">اجعل RAE Connect تطبيق الهاتف الافتراضي لتفعيل استقبال المكالمات والتحكم الكامل بها.</div>
          <button onClick={handleRequestDefaultDialer} className="shrink-0 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-black">تفعيل</button>
        </div>
      )}
      {/* Mobile Full-Screen Native Experience (< 1024px) */}
      <div className="lg:hidden w-full h-[100dvh] overflow-hidden">
        <DialerShell
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          contacts={contacts}
          recents={recents}
          voicemails={voicemails}
          settings={settings}
          theme={activeTheme}
          font={activeFont}
          skin={activeSkin}
          deviceCutout={activeFrame.cutout}
          activeCall={activeCall}
          nativeMode={isNativeAndroid}
          onUpdateSettings={handleUpdateSettings}
          onStartCall={handleStartCall}
          onSimulateIncomingCall={handleSimulateIncomingCall}
          onSimulateActiveCall={handleSimulateActiveCall}
          onUpdateCall={handleCallUpdate}
          onAcceptIncoming={handleAcceptIncoming}
          onEndCall={handleEndCall}
          onSaveContact={handleSaveContact}
          onDeleteContact={handleDeleteContact}
          onToggleFavorite={handleToggleFavorite}
          onToggleBlock={handleToggleBlock}
          onImportContacts={handleImportContacts}
          onDeleteRecent={(id) =>
            setRecents((prev) => prev.filter((r) => r.id !== id))
          }
          onClearRecents={() => setRecents([])}
          onMarkVoicemailRead={(id) =>
            setVoicemails((prev) =>
              prev.map((v) => (v.id === id ? { ...v, isRead: true } : v))
            )
          }
          onDeleteVoicemail={(id) =>
            setVoicemails((prev) => prev.filter((v) => v.id !== id))
          }
        />
      </div>

      {/* Desktop Studio Workspace (>= 1024px) — Live Android Device + Customization Studio */}
      <div className="hidden lg:flex flex-col min-h-screen max-w-[1440px] mx-auto px-8 py-5 gap-5">
        {/* Clean 3-Zone Top Bar */}
        <header className="flex items-center justify-between gap-8 pb-3 border-b border-white/10 shrink-0">
          <div className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            GlassDial 27
          </div>

          <div
            className="flex items-center gap-5 text-xs font-medium whitespace-nowrap"
            style={{ color: 'var(--gd-text-muted)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" style={{ color: 'var(--gd-accent)' }} />
              {settings.language === 'ar' ? activeSkin.nameAr : activeSkin.nameEn}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" style={{ color: 'var(--gd-accent)' }} />
              {settings.language === 'ar' ? activeTheme.nameAr : activeTheme.nameEn}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {settings.language === 'ar' ? activeFont.nameAr : activeFont.nameEn}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton language={settings.language} />
            <button
              onClick={handleSimulateIncomingCall}
              className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 shadow-md transition-transform active:scale-95"
              style={{ background: 'var(--gd-call)', color: '#fff' }}
            >
              <PhoneIncoming className="w-4 h-4" />
              <span>{t.common.simulateCall}</span>
            </button>
          </div>
        </header>

        {/* Main Dual-Column Interactive Studio */}
        <main className="flex-1 grid grid-cols-12 gap-7 items-center min-h-0">
          {/* Interactive Android Device Preview Column */}
          <div className="col-span-12 xl:col-span-5 flex items-center justify-center">
            <div
              className={`${activeFrame.widthClass} h-[760px] ${activeFrame.cornerClass} p-2.5 bg-zinc-900/90 border-[3px] border-white/15 shadow-2xl relative transition-all duration-300`}
            >
              <div
                className={`w-full h-full overflow-hidden ${
                  activeFrame.id === 'tablet' ? 'rounded-[22px]' : 'rounded-[28px]'
                } relative`}
              >
                <DialerShell
                  activeTab={activeTab}
                  setActiveTab={setActiveTab}
                  contacts={contacts}
                  recents={recents}
                  voicemails={voicemails}
                  settings={settings}
                  theme={activeTheme}
                  font={activeFont}
                  skin={activeSkin}
                  deviceCutout={activeFrame.cutout}
                  activeCall={activeCall}
                  onUpdateSettings={handleUpdateSettings}
                  onStartCall={handleStartCall}
                  onSimulateIncomingCall={handleSimulateIncomingCall}
                  onSimulateActiveCall={handleSimulateActiveCall}
                  onUpdateCall={(patch) =>
                    setActiveCall((prev) => (prev ? { ...prev, ...patch } : null))
                  }
                  onAcceptIncoming={() =>
                    setActiveCall((prev) =>
                      prev ? { ...prev, status: 'connected', startedAt: Date.now() } : null
                    )
                  }
                  onEndCall={handleEndCall}
                  onSaveContact={handleSaveContact}
                  onDeleteContact={handleDeleteContact}
                  onToggleFavorite={handleToggleFavorite}
                  onToggleBlock={handleToggleBlock}
                  onImportContacts={handleImportContacts}
                  onDeleteRecent={(id) =>
                    setRecents((prev) => prev.filter((r) => r.id !== id))
                  }
                  onClearRecents={() => setRecents([])}
                  onMarkVoicemailRead={(id) =>
                    setVoicemails((prev) =>
                      prev.map((v) => (v.id === id ? { ...v, isRead: true } : v))
                    )
                  }
                  onDeleteVoicemail={(id) =>
                    setVoicemails((prev) => prev.filter((v) => v.id !== id))
                  }
                />
              </div>
            </div>
          </div>

          {/* Live Android Compatibility, Themes & Fonts Studio Column */}
          <div className="col-span-12 xl:col-span-7 h-[760px]">
            <CustomizationStudio
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onSimulateIncomingCall={handleSimulateIncomingCall}
              onSimulateActiveCall={handleSimulateActiveCall}
            />
          </div>
        </main>
      </div>
      <OfflineBanner language={settings.language} />
    </div>
  );
}
