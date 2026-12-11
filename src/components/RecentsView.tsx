import React, { useMemo, useState } from 'react';
import {
  PhoneIncoming,
  PhoneOutgoing,
  PhoneMissed,
  Info,
  Trash2,
  Search,
  Video,
  X,
} from 'lucide-react';
import {
  AndroidSkinConfig,
  CallLogEntry,
  Contact,
  DialerSettings,
} from '../types/dialer';
import { getStrings } from '../data/translations';
import { ContactAvatar } from './ContactAvatar';

interface RecentsViewProps {
  recents: CallLogEntry[];
  contacts: Contact[];
  settings: DialerSettings;
  skin: AndroidSkinConfig;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2, isVideo?: boolean) => void;
  onOpenContactInfo: (entry: CallLogEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export const RecentsView: React.FC<RecentsViewProps> = ({
  recents,
  contacts,
  settings,
  skin,
  onStartCall,
  onOpenContactInfo,
  onDeleteEntry,
  onClearAll,
}) => {
  const t = getStrings(settings.language);
  const [filter, setFilter] = useState<'all' | 'missed'>('all');
  const [editMode, setEditMode] = useState(false);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return recents.filter((r) => {
      if (filter === 'missed' && r.type !== 'missed') return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.number.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
        );
      }
      return true;
    });
  }, [recents, filter, query]);

  const formatTime = (iso: string) => {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) {
      return settings.language === 'ar' ? `منذ ${Math.max(1, mins)} د` : `${Math.max(1, mins)}m ago`;
    }
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) {
      return settings.language === 'ar' ? `منذ ${hrs} س` : `${hrs}h ago`;
    }
    const d = new Date(iso);
    return d.toLocaleDateString(settings.language === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const isOneUiReach = skin.headerStyle === 'oneui-reach';

  return (
    <div className="flex flex-col h-full px-4 pt-2 pb-4 overflow-hidden">
      {/* Header Zone (adapts to One UI reachability vs iOS 27 Large Title) */}
      <div className={isOneUiReach ? 'pt-6 pb-3' : 'pt-1 pb-2'}>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <button
            onClick={() => setEditMode((v) => !v)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-lg min-h-[36px] whitespace-nowrap"
            style={{ color: 'var(--gd-accent)' }}
          >
            {editMode ? t.common.done : t.common.edit}
          </button>

          {/* Segmented Control: All | Missed */}
          <div
            className="inline-flex items-center gap-1 p-1 rounded-xl liquid-glass"
            role="tablist"
          >
            <button
              role="tab"
              aria-selected={filter === 'all'}
              onClick={() => setFilter('all')}
              className="px-3.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap"
              style={{
                background: filter === 'all' ? 'var(--gd-surface-elevated)' : 'transparent',
                color: filter === 'all' ? 'var(--gd-text)' : 'var(--gd-text-muted)',
              }}
            >
              {t.common.all}
            </button>
            <button
              role="tab"
              aria-selected={filter === 'missed'}
              onClick={() => setFilter('missed')}
              className="px-3.5 py-1 rounded-lg text-xs font-semibold transition-all whitespace-nowrap"
              style={{
                background: filter === 'missed' ? 'var(--gd-surface-elevated)' : 'transparent',
                color: filter === 'missed' ? 'var(--gd-danger)' : 'var(--gd-text-muted)',
              }}
            >
              {t.common.missed}
            </button>
          </div>

          {editMode && recents.length > 0 ? (
            <button
              onClick={() => {
                onClearAll();
                setEditMode(false);
              }}
              className="text-xs font-semibold px-2 py-1.5 rounded-lg whitespace-nowrap"
              style={{ color: 'var(--gd-danger)' }}
            >
              {t.recents.clearAll}
            </button>
          ) : (
            <div className="w-12" />
          )}
        </div>

        <h1
          className={`font-bold tracking-tight ${
            isOneUiReach ? 'text-2xl text-center pb-2' : 'text-[26px]'
          }`}
        >
          {t.recents.title}
        </h1>

        {/* Search Bar */}
        <div className="mt-2 relative flex items-center">
          <Search
            className="w-4 h-4 absolute start-3 pointer-events-none"
            style={{ color: 'var(--gd-text-muted)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.common.search}
            className="w-full h-9 ps-9 pe-8 rounded-xl text-xs liquid-glass focus:outline-none"
            style={{ color: 'var(--gd-text)' }}
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute end-2.5 p-1"
              style={{ color: 'var(--gd-text-muted)' }}
              aria-label={t.common.clear}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Recents List */}
      <div className="flex-1 overflow-y-auto no-scrollbar space-y-1.5 pb-20">
        {filtered.length === 0 ? (
          <div
            className="py-16 text-center text-sm"
            style={{ color: 'var(--gd-text-muted)' }}
          >
            {filter === 'missed' ? t.recents.emptyMissed : t.recents.empty}
          </div>
        ) : (
          filtered.map((entry) => {
            const linkedContact = contacts.find((c) => c.id === entry.contactId);
            const isMissed = entry.type === 'missed';

            const TypeIcon = isMissed
              ? PhoneMissed
              : entry.type === 'incoming'
                ? PhoneIncoming
                : PhoneOutgoing;

            const typeText = isMissed
              ? t.recents.missed
              : entry.type === 'incoming'
                ? t.recents.incoming
                : t.recents.outgoing;

            return (
              <div
                key={entry.id}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 ${skin.cardRadius} liquid-glass min-h-[60px]`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {editMode && (
                    <button
                      onClick={() => onDeleteEntry(entry.id)}
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: 'var(--gd-danger)', color: '#fff' }}
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    onClick={() =>
                      onStartCall(entry.number, linkedContact, entry.simSlot, entry.isVideo)
                    }
                    className="flex items-center gap-3 min-w-0 flex-1 text-start"
                  >
                    <ContactAvatar
                      contact={linkedContact}
                      name={entry.name}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-sm font-semibold truncate flex items-center gap-1.5"
                        style={{
                          color: isMissed ? 'var(--gd-danger)' : 'var(--gd-text)',
                        }}
                      >
                        <span className="truncate" dir="auto">
                          {entry.name}
                        </span>
                        {entry.isVideo && (
                          <Video
                            className="w-3.5 h-3.5 shrink-0 opacity-75"
                            style={{ color: 'var(--gd-accent)' }}
                          />
                        )}
                      </div>

                      {/* Zero-pill clean metadata row with typographic separators */}
                      <div
                        className="flex items-center gap-1.5 text-[11px] truncate mt-0.5"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        <TypeIcon
                          className="w-3 h-3 shrink-0"
                          style={{
                            color: isMissed ? 'var(--gd-danger)' : 'var(--gd-text-muted)',
                          }}
                        />
                        <span>{typeText}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.label}</span>
                        {settings.dualSimEnabled && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">SIM {entry.simSlot}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-[11px] tabular-nums whitespace-nowrap"
                    style={{ color: 'var(--gd-text-muted)' }}
                  >
                    {formatTime(entry.timestamp)}
                  </span>
                  <button
                    onClick={() => onOpenContactInfo(entry)}
                    className="w-9 h-9 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                    style={{ color: 'var(--gd-accent)' }}
                    aria-label="Details"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
