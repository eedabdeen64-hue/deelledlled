import React, { useState } from 'react';
import {
  Star,
  Clock,
  Users,
  Grid3X3,
  Voicemail,
  Palette,
  Wifi,
  Signal,
  Battery,
  ChevronLeft,
  Circle,
  Square,
} from 'lucide-react';
import {
  ActiveCallState,
  AndroidSkinConfig,
  CallLogEntry,
  Contact,
  DialerSettings,
  DialerTab,
  FontOption,
  ThemeConfig,
  VoicemailItem,
} from '../types/dialer';
import { getStrings } from '../data/translations';
import { FavoritesView } from './FavoritesView';
import { RecentsView } from './RecentsView';
import { ContactsView } from './ContactsView';
import { KeypadView } from './KeypadView';
import { VoicemailView } from './VoicemailView';
import { ContactDetailModal } from './ContactDetailModal';
import { ContactEditorModal } from './ContactEditorModal';
import { CallScreenOverlay } from './CallScreenOverlay';
import { CustomizationStudio } from './CustomizationStudio';
import { PWAInstallButton } from './PWAInstallModal';

interface DialerShellProps {
  activeTab: DialerTab;
  setActiveTab: (tab: DialerTab) => void;
  contacts: Contact[];
  recents: CallLogEntry[];
  voicemails: VoicemailItem[];
  settings: DialerSettings;
  theme: ThemeConfig;
  font: FontOption;
  skin: AndroidSkinConfig;
  deviceCutout: 'punch-center' | 'pill-island' | 'tablet';
  activeCall: ActiveCallState | null;
  nativeMode?: boolean;
  onUpdateSettings: (patch: Partial<DialerSettings>) => void;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2, isVideo?: boolean) => void;
  onSimulateIncomingCall: () => void;
  onSimulateActiveCall: () => void;
  onUpdateCall: (patch: Partial<ActiveCallState>) => void;
  onAcceptIncoming: () => void;
  onEndCall: (durationSeconds: number) => void;
  onSaveContact: (contact: Contact) => void;
  onDeleteContact: (contactId: string) => void;
  onToggleFavorite: (contactId: string) => void;
  onToggleBlock: (contactId: string) => void;
  onImportContacts: (imported: Contact[]) => void;
  onDeleteRecent: (id: string) => void;
  onClearRecents: () => void;
  onMarkVoicemailRead: (id: string) => void;
  onDeleteVoicemail: (id: string) => void;
}

export const DialerShell: React.FC<DialerShellProps> = ({
  activeTab,
  setActiveTab,
  contacts,
  recents,
  voicemails,
  settings,
  theme,
  font,
  skin,
  deviceCutout,
  activeCall,
  nativeMode = false,
  onUpdateSettings,
  onStartCall,
  onSimulateIncomingCall,
  onSimulateActiveCall,
  onUpdateCall,
  onAcceptIncoming,
  onEndCall,
  onSaveContact,
  onDeleteContact,
  onToggleFavorite,
  onToggleBlock,
  onImportContacts,
  onDeleteRecent,
  onClearRecents,
  onMarkVoicemailRead,
  onDeleteVoicemail,
}) => {
  const t = getStrings(settings.language);
  const [dialValue, setDialValue] = useState('');
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [editorContact, setEditorContact] = useState<Partial<Contact> | null>(null);
  const [showMobileStudio, setShowMobileStudio] = useState(false);

  const missedCount = recents.filter((r) => r.type === 'missed').length;
  const unreadVmCount = voicemails.filter((v) => !v.isRead).length;

  const fontSizeClass = {
    sm: 'text-[13px]',
    md: 'text-[14px]',
    lg: 'text-[15px]',
    xl: 'text-[16px]',
  }[settings.fontSizeScale];

  const themeVarsStyle = {
    '--gd-bg': theme.vars.bg,
    '--gd-bg-gradient': theme.vars.bgGradient,
    '--gd-surface': theme.vars.surface,
    '--gd-surface-elevated': theme.vars.surfaceElevated,
    '--gd-dock': theme.vars.dock,
    '--gd-border': theme.vars.border,
    '--gd-specular': theme.vars.specular,
    '--gd-text': theme.vars.text,
    '--gd-text-muted': theme.vars.textMuted,
    '--gd-accent': theme.vars.accent,
    '--gd-accent-text': theme.vars.accentText,
    '--gd-call': theme.vars.call,
    '--gd-danger': theme.vars.danger,
    '--gd-key-bg': theme.vars.keyBg,
    '--gd-key-active': theme.vars.keyActive,
    '--gd-font': font.family,
    fontFamily: font.family,
    background: theme.vars.bgGradient,
    color: theme.vars.text,
  } as React.CSSProperties;

  const navItems: {
    id: DialerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'favorites', label: t.tabs.favorites, icon: Star },
    { id: 'recents', label: t.tabs.recents, icon: Clock, badge: missedCount },
    { id: 'contacts', label: t.tabs.contacts, icon: Users },
    { id: 'keypad', label: t.tabs.keypad, icon: Grid3X3 },
    { id: 'voicemail', label: t.tabs.voicemail, icon: Voicemail, badge: unreadVmCount },
  ];

  const handleOpenRecentInfo = (entry: CallLogEntry) => {
    const existing = contacts.find((c) => c.id === entry.contactId);
    if (existing) {
      setSelectedContact(existing);
    } else {
      setEditorContact({
        firstName: '',
        lastName: '',
        phones: [{ id: `ph-${Date.now()}`, label: 'mobile', number: entry.number, isPrimary: true }],
      });
    }
  };

  const dockContainerClass =
    skin.dockShape === 'floating-pill'
      ? 'mx-3 mb-2 rounded-[26px] liquid-dock'
      : skin.dockShape === 'tonal-capsule'
        ? 'mx-3 mb-2 rounded-3xl liquid-dock'
        : 'border-t border-white/10 liquid-dock';

  const nowTime = new Date().toLocaleTimeString(
    settings.language === 'ar' ? 'ar-SA' : 'en-US',
    { hour: '2-digit', minute: '2-digit', hour12: false }
  );

  const isTabletMode = deviceCutout === 'tablet';

  return (
    <div
      dir={settings.language === 'ar' ? 'rtl' : 'ltr'}
      style={themeVarsStyle}
      className={`relative w-full h-full flex flex-col overflow-hidden select-none ${fontSizeClass}`}
    >
      {/* Android / iOS Status Bar */}
      <div
        dir="ltr"
        className="px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[11px] font-semibold shrink-0 relative z-20"
      >
        <div className="flex items-center gap-2">
          <span className="tabular-nums">{nowTime}</span>
          <span className="opacity-65 text-[10px]">{skin.brandTag}</span>
        </div>

        {/* Android Punch-Hole or Xiaomi Pill Cutout on Desktop Preview */}
        {deviceCutout === 'punch-center' && (
          <div className="hidden lg:block w-3.5 h-3.5 rounded-full bg-black border border-white/15" />
        )}
        {deviceCutout === 'pill-island' && (
          <div className="hidden lg:flex w-20 h-5 rounded-full bg-black border border-white/15 items-center justify-end px-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-800" />
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {/* Mobile quick access to Install / APK & Customization Studio */}
          <div className="lg:hidden">
            <PWAInstallButton language={settings.language} compact />
          </div>
          <button
            onClick={() => setShowMobileStudio(true)}
            className="lg:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-lg liquid-glass text-[10px] font-semibold"
            style={{ color: 'var(--gd-accent)' }}
          >
            <Palette className="w-3 h-3" />
            <span>{t.common.customize}</span>
          </button>
          <Signal className="w-3.5 h-3.5 opacity-85" />
          <Wifi className="w-3.5 h-3.5 opacity-85" />
          <Battery className="w-4 h-4 opacity-90" />
        </div>
      </div>

      {/* Main Content Area (Split on Tablet/Fold mode, Single view on Phone) */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {isTabletMode && activeTab !== 'keypad' && (
          <div className="hidden sm:block w-[300px] border-e border-white/10 h-full shrink-0">
            <KeypadView
              contacts={contacts}
              settings={settings}
              skin={skin}
              dialValue={dialValue}
              setDialValue={setDialValue}
              onStartCall={onStartCall}
              onAddNumberToContacts={(num) =>
                setEditorContact({
                  phones: [{ id: `ph-${Date.now()}`, label: 'mobile', number: num, isPrimary: true }],
                })
              }
              onOpenVoicemail={() => setActiveTab('voicemail')}
            />
          </div>
        )}

        <div className="flex-1 min-w-0 h-full overflow-hidden">
          {activeTab === 'favorites' && (
            <FavoritesView
              contacts={contacts}
              settings={settings}
              skin={skin}
              onStartCall={onStartCall}
              onToggleFavorite={onToggleFavorite}
              onOpenContact={(c) => setSelectedContact(c)}
            />
          )}

          {activeTab === 'recents' && (
            <RecentsView
              recents={recents}
              contacts={contacts}
              settings={settings}
              skin={skin}
              onStartCall={onStartCall}
              onOpenContactInfo={handleOpenRecentInfo}
              onDeleteEntry={onDeleteRecent}
              onClearAll={onClearRecents}
            />
          )}

          {activeTab === 'contacts' && (
            <ContactsView
              contacts={contacts}
              settings={settings}
              skin={skin}
              onSelectContact={(c) => setSelectedContact(c)}
              onAddContact={() => setEditorContact({})}
              onImportContacts={onImportContacts}
              onStartCall={onStartCall}
            />
          )}

          {activeTab === 'keypad' && (
            <KeypadView
              contacts={contacts}
              settings={settings}
              skin={skin}
              dialValue={dialValue}
              setDialValue={setDialValue}
              onStartCall={onStartCall}
              onAddNumberToContacts={(num) =>
                setEditorContact({
                  phones: [{ id: `ph-${Date.now()}`, label: 'mobile', number: num, isPrimary: true }],
                })
              }
              onOpenVoicemail={() => setActiveTab('voicemail')}
            />
          )}

          {activeTab === 'voicemail' && (
            <VoicemailView
              voicemails={voicemails}
              contacts={contacts}
              settings={settings}
              skin={skin}
              onStartCall={onStartCall}
              onMarkRead={onMarkVoicemailRead}
              onDelete={onDeleteVoicemail}
            />
          )}
        </div>
      </div>

      {/* Liquid Glass Bottom Tab Bar */}
      <nav
        aria-label="Dialer Navigation"
        className={`${dockContainerClass} shrink-0 z-30`}
      >
        <div className="grid grid-cols-5 items-center h-[58px] px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className="flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] relative transition-transform active:scale-95"
                style={{
                  color: active ? 'var(--gd-accent)' : 'var(--gd-text-muted)',
                }}
              >
                <div className="relative">
                  <Icon className="w-[20px] h-[20px]" />
                  {item.badge && item.badge > 0 ? (
                    <span
                      className="absolute -top-1.5 -end-2.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center text-white tabular-nums"
                      style={{ background: 'var(--gd-danger)' }}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-[66px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Android Navigation Bar (Gesture Pill or 3-Button) */}
      {settings.navMode === 'gesture' && (
        <div className="h-4 flex items-center justify-center shrink-0 pb-1">
          <div
            className="w-28 h-1 rounded-full opacity-45"
            style={{ background: 'var(--gd-text)' }}
          />
        </div>
      )}

      {settings.navMode === 'three-button' && (
        <div
          dir="ltr"
          className="h-9 flex items-center justify-around px-10 shrink-0 opacity-75 border-t border-white/5"
        >
          <button
            onClick={() => {
              if (selectedContact) setSelectedContact(null);
              else if (editorContact) setEditorContact(null);
              else setActiveTab('keypad');
            }}
            className="p-1.5"
            aria-label="Back"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTab('keypad')}
            className="p-1.5"
            aria-label="Home"
          >
            <Circle className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setActiveTab('recents')}
            className="p-1.5"
            aria-label="Recents"
          >
            <Square className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Contact Detail Poster View */}
      {selectedContact && (
        <ContactDetailModal
          contact={
            contacts.find((c) => c.id === selectedContact.id) || selectedContact
          }
          settings={settings}
          onClose={() => setSelectedContact(null)}
          onEdit={(c) => setEditorContact(c)}
          onDelete={(id) => {
            onDeleteContact(id);
            setSelectedContact(null);
          }}
          onToggleFavorite={onToggleFavorite}
          onToggleBlock={onToggleBlock}
          onStartCall={onStartCall}
        />
      )}

      {/* Contact Create / Edit Modal */}
      {editorContact && (
        <ContactEditorModal
          initialContact={editorContact}
          settings={settings}
          onSave={(saved) => {
            onSaveContact(saved);
            setEditorContact(null);
            setSelectedContact(saved);
          }}
          onClose={() => setEditorContact(null)}
        />
      )}

      {/* Mobile In-App Customization Drawer */}
      {showMobileStudio && (
        <div className="lg:hidden absolute inset-0 z-40 bg-black/60 backdrop-blur-sm pt-8">
          <CustomizationStudio
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onSimulateIncomingCall={() => {
              setShowMobileStudio(false);
              onSimulateIncomingCall();
            }}
            onSimulateActiveCall={() => {
              setShowMobileStudio(false);
              onSimulateActiveCall();
            }}
            isModal
            onClose={() => setShowMobileStudio(false)}
          />
        </div>
      )}

      {/* Full-Screen Active / Incoming Call Overlay */}
      {activeCall && (
        <CallScreenOverlay
          callState={activeCall}
          settings={settings}
          nativeMode={nativeMode}
          onUpdateCall={onUpdateCall}
          onUpdateSettings={onUpdateSettings}
          onAcceptIncoming={onAcceptIncoming}
          onEndCall={onEndCall}
        />
      )}
    </div>
  );
};
