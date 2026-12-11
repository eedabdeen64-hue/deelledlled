import React, { useState } from 'react';
import { Plus, Trash2, X, Check } from 'lucide-react';
import { Contact, ContactGroup, DialerSettings, PhoneNumberItem } from '../types/dialer';
import { getStrings } from '../data/translations';
import { POSTER_GRADIENTS } from '../data/themesAndFonts';
import { ContactAvatar } from './ContactAvatar';

interface ContactEditorModalProps {
  initialContact?: Partial<Contact>;
  settings: DialerSettings;
  onSave: (contact: Contact) => void;
  onClose: () => void;
}

const GROUPS: ContactGroup[] = ['family', 'work', 'vip', 'friends', 'other'];

export const ContactEditorModal: React.FC<ContactEditorModalProps> = ({
  initialContact,
  settings,
  onSave,
  onClose,
}) => {
  const t = getStrings(settings.language);
  const isEditing = Boolean(initialContact?.id);

  const [firstName, setFirstName] = useState(initialContact?.firstName || '');
  const [lastName, setLastName] = useState(initialContact?.lastName || '');
  const [company, setCompany] = useState(initialContact?.company || '');
  const [role, setRole] = useState(initialContact?.role || '');
  const [email, setEmail] = useState(initialContact?.email || '');
  const [address, setAddress] = useState(initialContact?.address || '');
  const [notes, setNotes] = useState(initialContact?.notes || '');
  const [group, setGroup] = useState<ContactGroup>(initialContact?.group || 'other');
  const [isFavorite, setIsFavorite] = useState(Boolean(initialContact?.isFavorite));
  const [posterGradient, setPosterGradient] = useState(
    initialContact?.posterStyle?.gradient || POSTER_GRADIENTS[0]
  );
  const [useArtPoster, setUseArtPoster] = useState(
    Boolean(initialContact?.posterStyle?.imageUrl)
  );
  const [phones, setPhones] = useState<PhoneNumberItem[]>(
    initialContact?.phones && initialContact.phones.length > 0
      ? initialContact.phones
      : [{ id: `ph-${Date.now()}`, label: 'mobile', number: '', isPrimary: true }]
  );

  const handleAddPhone = () => {
    setPhones((prev) => [
      ...prev,
      { id: `ph-${Date.now()}-${prev.length}`, label: 'work', number: '' },
    ]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPhones = phones.filter((p) => p.number.trim().length > 0);
    if (!firstName.trim() && cleanedPhones.length === 0) return;

    const contact: Contact = {
      id: initialContact?.id || `c-${Date.now()}`,
      firstName: firstName.trim() || cleanedPhones[0]?.number || 'جهة اتصال',
      lastName: lastName.trim(),
      company: company.trim() || undefined,
      role: role.trim() || undefined,
      email: email.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
      group,
      isFavorite,
      isMyCard: initialContact?.isMyCard,
      avatarUrl: initialContact?.avatarUrl,
      phones:
        cleanedPhones.length > 0
          ? cleanedPhones
          : [{ id: `ph-${Date.now()}`, label: 'mobile', number: '0500000000', isPrimary: true }],
      posterStyle: {
        gradient: posterGradient,
        imageUrl: useArtPoster
          ? '/src/assets/images/poster_desert_titanium_1796987531401.jpg'
          : undefined,
        accentColor: '#38bdf8',
        typographyStyle: 'modern',
      },
    };
    onSave(contact);
  };

  const previewName = `${firstName} ${lastName}`.trim() || t.contacts.newContact;

  return (
    <div
      className="absolute inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background: 'var(--gd-bg)', color: 'var(--gd-text)' }}
    >
      {/* Top Modal Bar */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold px-2 py-1 min-h-[36px]"
          style={{ color: 'var(--gd-danger)' }}
        >
          {t.common.cancel}
        </button>
        <h3 className="text-sm font-bold">
          {isEditing ? t.contacts.editContact : t.contacts.newContact}
        </h3>
        <button
          type="button"
          onClick={handleSave}
          className="text-xs font-bold px-3 py-1.5 rounded-xl min-h-[36px]"
          style={{ background: 'var(--gd-accent)', color: 'var(--gd-accent-text)' }}
        >
          {t.common.save}
        </button>
      </div>

      {/* Form Body */}
      <form onSubmit={handleSave} className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-4 pb-16">
        {/* Live Contact Poster Preview & Selector */}
        <div
          className="rounded-3xl p-4 text-white relative overflow-hidden flex flex-col items-center text-center"
          style={{ background: posterGradient }}
        >
          {useArtPoster && (
            <img
              src="/src/assets/images/poster_desert_titanium_1796987531401.jpg"
              alt="Poster Preview"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
          <div className="relative z-10 flex flex-col items-center">
            <ContactAvatar
              contact={{
                ...(initialContact as Contact),
                posterStyle: {
                  gradient: posterGradient,
                  accentColor: '#38bdf8',
                  typographyStyle: 'modern',
                },
              }}
              name={previewName}
              size="lg"
            />
            <div className="mt-2 text-base font-bold">{previewName}</div>
            <div className="text-[11px] text-white/75 mt-0.5">{t.contacts.posterTitle}</div>

            {/* Poster Swatches */}
            <div className="flex items-center gap-2 mt-3">
              {POSTER_GRADIENTS.map((grad) => (
                <button
                  key={grad}
                  type="button"
                  onClick={() => {
                    setPosterGradient(grad);
                    setUseArtPoster(false);
                  }}
                  className="w-7 h-7 rounded-full border-2 flex items-center justify-center"
                  style={{
                    background: grad,
                    borderColor: !useArtPoster && posterGradient === grad ? '#fff' : 'rgba(255,255,255,0.3)',
                  }}
                >
                  {!useArtPoster && posterGradient === grad && (
                    <Check className="w-3.5 h-3.5 text-white" />
                  )}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setUseArtPoster((v) => !v)}
                className="px-2.5 h-7 rounded-full text-[10px] font-semibold border"
                style={{
                  background: useArtPoster ? '#fff' : 'rgba(0,0,0,0.4)',
                  color: useArtPoster ? '#000' : '#fff',
                  borderColor: 'rgba(255,255,255,0.4)',
                }}
              >
                Silk Art
              </button>
            </div>
          </div>
        </div>

        {/* Name & Company Inputs */}
        <div className="rounded-2xl liquid-glass divide-y divide-white/10">
          <input
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder={t.contacts.firstName}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
          <input
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder={t.contacts.lastName}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
          <input
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder={t.contacts.company}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder={t.contacts.role}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
        </div>

        {/* Phone Numbers */}
        <div className="rounded-2xl liquid-glass p-3 space-y-2.5">
          {phones.map((ph, idx) => (
            <div key={ph.id} className="flex items-center gap-2">
              <select
                value={ph.label}
                onChange={(e) => {
                  const val = e.target.value as PhoneNumberItem['label'];
                  setPhones((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                  );
                }}
                className="h-10 px-2 rounded-xl text-xs font-medium liquid-glass focus:outline-none"
                style={{ color: 'var(--gd-accent)' }}
              >
                <option value="mobile" className="text-slate-900">
                  {t.common.mobile}
                </option>
                <option value="work" className="text-slate-900">
                  {t.common.work}
                </option>
                <option value="home" className="text-slate-900">
                  {t.common.home}
                </option>
              </select>

              <input
                type="tel"
                dir="ltr"
                value={ph.number}
                onChange={(e) => {
                  const val = e.target.value;
                  setPhones((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, number: val } : item))
                  );
                }}
                placeholder="+966 50 000 0000"
                className="flex-1 h-10 px-3 rounded-xl liquid-glass text-sm tabular-nums focus:outline-none"
              />

              {phones.length > 1 && (
                <button
                  type="button"
                  onClick={() => setPhones((prev) => prev.filter((_, i) => i !== idx))}
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{ color: 'var(--gd-danger)' }}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddPhone}
            className="inline-flex items-center gap-1.5 text-xs font-semibold pt-1"
            style={{ color: 'var(--gd-accent)' }}
          >
            <Plus className="w-4 h-4" />
            <span>{t.keypad.addNumber}</span>
          </button>
        </div>

        {/* Group Selector & Favorite Toggle */}
        <div className="rounded-2xl liquid-glass p-3 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                style={{
                  background: group === g ? 'var(--gd-accent)' : 'var(--gd-surface)',
                  color: group === g ? 'var(--gd-accent-text)' : 'var(--gd-text-muted)',
                }}
              >
                {t.contacts.groups[g]}
              </button>
            ))}
          </div>

          {!initialContact?.isMyCard && (
            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <span className="text-xs font-semibold">{t.contacts.addToFavorites}</span>
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(e) => setIsFavorite(e.target.checked)}
                className="w-4 h-4 accent-sky-500"
              />
            </label>
          )}
        </div>

        {/* Email, Address, Notes */}
        <div className="rounded-2xl liquid-glass divide-y divide-white/10">
          <input
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.contacts.email}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.contacts.address}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.contacts.notes}
            rows={2}
            className="w-full px-3.5 py-3 bg-transparent text-sm focus:outline-none resize-none"
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl liquid-glass text-xs font-semibold flex items-center justify-center gap-1"
        >
          <X className="w-4 h-4" />
          <span>{t.common.close}</span>
        </button>
      </form>
    </div>
  );
};
