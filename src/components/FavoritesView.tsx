import React, { useState } from 'react';
import { Phone, Video, Plus, StarOff, X } from 'lucide-react';
import { AndroidSkinConfig, Contact, DialerSettings } from '../types/dialer';
import { getStrings } from '../data/translations';
import { ContactAvatar } from './ContactAvatar';

interface FavoritesViewProps {
  contacts: Contact[];
  settings: DialerSettings;
  skin: AndroidSkinConfig;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2, isVideo?: boolean) => void;
  onToggleFavorite: (contactId: string) => void;
  onOpenContact: (contact: Contact) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  contacts,
  settings,
  skin,
  onStartCall,
  onToggleFavorite,
  onOpenContact,
}) => {
  const t = getStrings(settings.language);
  const [editMode, setEditMode] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const favorites = contacts.filter((c) => c.isFavorite && !c.isMyCard && !c.isBlocked);
  const nonFavorites = contacts.filter((c) => !c.isFavorite && !c.isMyCard && !c.isBlocked);

  const isOneUiReach = skin.headerStyle === 'oneui-reach';

  return (
    <div className="flex flex-col h-full px-4 pt-2 pb-4 overflow-hidden relative">
      {/* Header */}
      <div className={isOneUiReach ? 'pt-6 pb-3' : 'pt-1 pb-3'}>
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => setEditMode((v) => !v)}
            className="text-xs font-semibold px-2 py-1.5 rounded-lg whitespace-nowrap"
            style={{ color: 'var(--gd-accent)' }}
          >
            {editMode ? t.common.done : t.common.edit}
          </button>

          <button
            onClick={() => setShowPicker(true)}
            className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center"
            style={{ color: 'var(--gd-accent)' }}
            aria-label={t.favorites.addFavorite}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <h1
          className={`font-bold tracking-tight ${
            isOneUiReach ? 'text-2xl text-center' : 'text-[26px]'
          }`}
        >
          {t.favorites.title}
        </h1>
      </div>

      {/* Favorites Grid */}
      <div className="flex-1 overflow-y-auto no-scrollbar pb-20">
        {favorites.length === 0 ? (
          <div className="py-16 text-center px-6 space-y-4">
            <p className="text-sm" style={{ color: 'var(--gd-text-muted)' }}>
              {t.favorites.empty}
            </p>
            <button
              onClick={() => setShowPicker(true)}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold"
              style={{
                background: 'var(--gd-accent)',
                color: 'var(--gd-accent-text)',
              }}
            >
              {t.favorites.addFavorite}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            {favorites.map((contact) => {
              const fullName = `${contact.firstName} ${contact.lastName}`.trim();
              const primaryPhone = contact.phones[0]?.number || '';
              return (
                <div
                  key={contact.id}
                  className={`${skin.cardRadius} liquid-glass p-3 flex flex-col justify-between gap-2.5 relative overflow-hidden`}
                >
                  {editMode && (
                    <button
                      onClick={() => onToggleFavorite(contact.id)}
                      className="absolute top-2 end-2 w-7 h-7 rounded-full flex items-center justify-center z-10"
                      style={{ background: 'var(--gd-danger)', color: '#fff' }}
                      aria-label={t.contacts.removeFromFavorites}
                    >
                      <StarOff className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() => onOpenContact(contact)}
                    className="flex flex-col items-start text-start gap-2 w-full"
                  >
                    <ContactAvatar contact={contact} name={fullName} size="lg" />
                    <div className="w-full min-w-0">
                      <div className="text-sm font-semibold truncate">{fullName}</div>
                      <div
                        className="text-[11px] truncate"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        {contact.role || contact.company || t.common.mobile}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      onClick={() => onStartCall(primaryPhone, contact, settings.defaultSim, false)}
                      className="flex-1 h-9 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-transform active:scale-95"
                      style={{ background: 'var(--gd-call)', color: '#fff' }}
                    >
                      <Phone className="w-3.5 h-3.5 fill-current" />
                      <span>{t.common.call}</span>
                    </button>
                    <button
                      onClick={() => onStartCall(primaryPhone, contact, settings.defaultSim, true)}
                      className="w-9 h-9 rounded-xl liquid-glass flex items-center justify-center transition-transform active:scale-95"
                      style={{ color: 'var(--gd-accent)' }}
                      aria-label={t.common.video}
                    >
                      <Video className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Favorite Sheet */}
      {showPicker && (
        <div className="absolute inset-0 z-40 bg-black/55 backdrop-blur-sm flex items-end">
          <div
            className="w-full max-h-[75%] rounded-t-3xl p-4 flex flex-col liquid-glass-elevated"
            style={{ background: 'var(--gd-bg)' }}
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="text-sm font-bold">{t.favorites.chooseContact}</h3>
              <button
                onClick={() => setShowPicker(false)}
                className="w-8 h-8 rounded-full liquid-glass flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto no-scrollbar py-2 space-y-1.5">
              {nonFavorites.map((c) => {
                const fullName = `${c.firstName} ${c.lastName}`.trim();
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      onToggleFavorite(c.id);
                      setShowPicker(false);
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl liquid-glass min-h-[52px]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ContactAvatar contact={c} name={fullName} size="sm" />
                      <div className="text-start min-w-0">
                        <div className="text-sm font-semibold truncate">{fullName}</div>
                        <div
                          className="text-xs tabular-nums truncate"
                          dir="ltr"
                          style={{ color: 'var(--gd-text-muted)' }}
                        >
                          {c.phones[0]?.number}
                        </div>
                      </div>
                    </div>
                    <Plus className="w-4 h-4 shrink-0" style={{ color: 'var(--gd-accent)' }} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
