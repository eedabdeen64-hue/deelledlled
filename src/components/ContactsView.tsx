import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Phone,
  Upload,
  Download,
  Star,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  AndroidSkinConfig,
  Contact,
  ContactGroup,
  DialerSettings,
} from '../types/dialer';
import { getStrings } from '../data/translations';
import { ContactAvatar } from './ContactAvatar';
import { exportContactsToVcf, parseVcfText } from '../utils/vcard';

interface ContactsViewProps {
  contacts: Contact[];
  settings: DialerSettings;
  skin: AndroidSkinConfig;
  onSelectContact: (contact: Contact) => void;
  onAddContact: () => void;
  onImportContacts: (newContacts: Contact[]) => void;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2) => void;
}

const GROUP_FILTERS: ('all' | ContactGroup)[] = ['all', 'family', 'work', 'vip', 'friends'];

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  settings,
  skin,
  onSelectContact,
  onAddContact,
  onImportContacts,
  onStartCall,
}) => {
  const t = getStrings(settings.language);
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState<'all' | ContactGroup>('all');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const myCard = contacts.find((c) => c.isMyCard);
  const ChevronIcon = settings.language === 'ar' ? ChevronLeft : ChevronRight;

  const filteredContacts = useMemo(() => {
    return contacts
      .filter((c) => !c.isMyCard)
      .filter((c) => (groupFilter === 'all' ? true : c.group === groupFilter))
      .filter((c) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        const fullName = `${c.firstName} ${c.lastName}`.toLowerCase();
        const phoneMatch = c.phones.some((p) =>
          p.number.replace(/\s+/g, '').includes(q.replace(/\s+/g, ''))
        );
        return (
          fullName.includes(q) ||
          (c.company || '').toLowerCase().includes(q) ||
          phoneMatch
        );
      })
      .sort((a, b) =>
        `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`)
      );
  }, [contacts, groupFilter, query]);

  const groupedByLetter = useMemo(() => {
    const map = new Map<string, Contact[]>();
    for (const c of filteredContacts) {
      const firstChar = (c.firstName.trim()[0] || '#').toUpperCase();
      const list = map.get(firstChar) || [];
      list.push(c);
      map.set(firstChar, list);
    }
    return Array.from(map.entries());
  }, [filteredContacts]);

  const handleVcfFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseVcfText(text);
    if (parsed.length > 0) {
      onImportContacts(parsed);
    }
    e.target.value = '';
  };

  const scrollToLetter = (letter: string) => {
    setActiveLetter(letter);
    const el = document.getElementById(`contact-group-${letter}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => setActiveLetter(null), 900);
  };

  const isOneUiReach = skin.headerStyle === 'oneui-reach';

  return (
    <div className="flex flex-col h-full px-4 pt-2 pb-4 overflow-hidden relative">
      {/* Header */}
      <div className={isOneUiReach ? 'pt-6 pb-2' : 'pt-1 pb-2'}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="h-8 px-2.5 rounded-xl liquid-glass text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
              title={t.contacts.importVcf}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>VCF</span>
            </button>
            <button
              onClick={() => exportContactsToVcf(contacts)}
              className="h-8 px-2.5 rounded-xl liquid-glass text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
              title={t.contacts.exportVcf}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".vcf,text/vcard"
              onChange={handleVcfFile}
              className="hidden"
            />
          </div>

          <button
            onClick={onAddContact}
            className="w-9 h-9 rounded-full flex items-center justify-center shadow-sm"
            style={{ background: 'var(--gd-accent)', color: 'var(--gd-accent-text)' }}
            aria-label={t.contacts.newContact}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        <h1
          className={`font-bold tracking-tight ${
            isOneUiReach ? 'text-2xl text-center' : 'text-[26px]'
          }`}
        >
          {t.contacts.title}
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
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Group Filter Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5 pb-1">
          {GROUP_FILTERS.map((g) => {
            const active = groupFilter === g;
            return (
              <button
                key={g}
                onClick={() => setGroupFilter(g)}
                className="px-3 py-1 rounded-xl text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors"
                style={{
                  background: active ? 'var(--gd-accent)' : 'var(--gd-surface)',
                  color: active ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                }}
              >
                {t.contacts.groups[g]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contacts List + Alphabet Scrubber */}
      <div className="flex-1 flex min-h-0 relative">
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto no-scrollbar space-y-3 pb-20 pe-4"
        >
          {/* My Card */}
          {myCard && groupFilter === 'all' && !query && (
            <button
              onClick={() => onSelectContact(myCard)}
              className={`w-full p-3 ${skin.cardRadius} liquid-glass-elevated flex items-center justify-between gap-3 text-start`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ContactAvatar
                  contact={myCard}
                  name={`${myCard.firstName} ${myCard.lastName}`}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">
                    {myCard.firstName} {myCard.lastName}
                  </div>
                  <div
                    className="text-xs truncate"
                    style={{ color: 'var(--gd-text-muted)' }}
                  >
                    {t.contacts.myCard} · {myCard.phones[0]?.number}
                  </div>
                </div>
              </div>
              <ChevronIcon
                className="w-4 h-4 shrink-0"
                style={{ color: 'var(--gd-text-muted)' }}
              />
            </button>
          )}

          {groupedByLetter.length === 0 ? (
            <div
              className="py-12 text-center text-sm"
              style={{ color: 'var(--gd-text-muted)' }}
            >
              {t.contacts.noContacts}
            </div>
          ) : (
            groupedByLetter.map(([letter, items]) => (
              <div key={letter} id={`contact-group-${letter}`} className="space-y-1.5">
                <div
                  className="text-xs font-bold px-1.5 sticky top-0 py-0.5 backdrop-blur-md"
                  style={{ color: 'var(--gd-accent)' }}
                >
                  {letter}
                </div>
                {items.map((contact) => {
                  const fullName = `${contact.firstName} ${contact.lastName}`.trim();
                  const primaryNum = contact.phones[0]?.number || '';
                  return (
                    <div
                      key={contact.id}
                      className={`flex items-center justify-between gap-2 px-3 py-2 ${skin.cardRadius} liquid-glass min-h-[56px]`}
                    >
                      <button
                        onClick={() => onSelectContact(contact)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-start"
                      >
                        <ContactAvatar contact={contact} name={fullName} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold truncate flex items-center gap-1.5">
                            <span className="truncate">{fullName}</span>
                            {contact.isFavorite && (
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400 shrink-0" />
                            )}
                          </div>
                          <div
                            className="text-[11px] truncate"
                            style={{ color: 'var(--gd-text-muted)' }}
                          >
                            {contact.company || contact.role || primaryNum}
                          </div>
                        </div>
                      </button>

                      {primaryNum && (
                        <button
                          onClick={() => onStartCall(primaryNum, contact, settings.defaultSim)}
                          className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center shrink-0"
                          style={{ color: 'var(--gd-call)' }}
                          aria-label={t.common.call}
                        >
                          <Phone className="w-4 h-4 fill-current" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Alphabetical Index Scrubber */}
        {groupedByLetter.length > 2 && (
          <div className="flex flex-col items-center justify-center gap-0.5 py-2 select-none shrink-0">
            {groupedByLetter.map(([letter]) => (
              <button
                key={letter}
                onClick={() => scrollToLetter(letter)}
                className="w-5 h-4 text-[10px] font-bold flex items-center justify-center rounded transition-transform active:scale-125"
                style={{
                  color: activeLetter === letter ? 'var(--gd-accent)' : 'var(--gd-text-muted)',
                }}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
