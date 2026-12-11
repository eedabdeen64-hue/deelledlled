import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Phone,
  MessageSquare,
  Video,
  Star,
  Edit3,
  Trash2,
  Ban,
  Share2,
  Mail,
  MapPin,
  Briefcase,
  FileText,
} from 'lucide-react';
import { Contact, DialerSettings } from '../types/dialer';
import { getStrings } from '../data/translations';
import { ContactAvatar } from './ContactAvatar';
import { exportContactsToVcf } from '../utils/vcard';

interface ContactDetailModalProps {
  contact: Contact;
  settings: DialerSettings;
  onClose: () => void;
  onEdit: (contact: Contact) => void;
  onDelete: (contactId: string) => void;
  onToggleFavorite: (contactId: string) => void;
  onToggleBlock: (contactId: string) => void;
  onStartCall: (number: string, contact?: Contact, simSlot?: 1 | 2, isVideo?: boolean) => void;
}

export const ContactDetailModal: React.FC<ContactDetailModalProps> = ({
  contact,
  settings,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onToggleBlock,
  onStartCall,
}) => {
  const t = getStrings(settings.language);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [messageFeedback, setMessageFeedback] = useState(false);

  const fullName = `${contact.firstName} ${contact.lastName}`.trim();
  const primaryNumber = contact.phones[0]?.number || '';
  const BackIcon = settings.language === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div
      className="absolute inset-0 z-40 flex flex-col overflow-y-auto no-scrollbar"
      style={{ background: 'var(--gd-bg)', color: 'var(--gd-text)' }}
    >
      {/* iOS 27 Contact Poster Hero Header */}
      <div
        className="relative min-h-[270px] flex flex-col justify-between p-4 text-white shrink-0 overflow-hidden"
        style={{ background: contact.posterStyle?.gradient }}
      >
        {contact.posterStyle?.imageUrl && (
          <img
            src={contact.posterStyle.imageUrl}
            alt={fullName}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/40" />

        {/* Top Bar inside Poster */}
        <div className="relative z-10 flex items-center justify-between pt-4">
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md border border-white/20 flex items-center justify-center"
            aria-label={t.common.back}
          >
            <BackIcon className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2">
            {!contact.isMyCard && (
              <button
                onClick={() => onToggleFavorite(contact.id)}
                className="w-10 h-10 rounded-full bg-black/35 backdrop-blur-md border border-white/20 flex items-center justify-center"
                aria-label={t.contacts.addToFavorites}
              >
                <Star
                  className={`w-4 h-4 ${
                    contact.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-white'
                  }`}
                />
              </button>
            )}
            <button
              onClick={() => onEdit(contact)}
              className="px-3.5 h-10 rounded-full bg-black/35 backdrop-blur-md border border-white/20 text-xs font-semibold flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.common.edit}</span>
            </button>
          </div>
        </div>

        {/* Contact Identity over Measured Scrim */}
        <div className="relative z-10 flex flex-col items-center text-center pt-4 pb-2">
          <ContactAvatar contact={contact} name={fullName} size="xl" />
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
            {fullName}
          </h2>
          {(contact.role || contact.company) && (
            <p className="text-xs text-white/80 mt-0.5">
              {[contact.role, contact.company].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
      </div>

      {/* Quick Glass Action Buttons */}
      <div className="px-4 -mt-4 relative z-20 grid grid-cols-4 gap-2">
        {[
          {
            label: t.common.call,
            icon: Phone,
            onClick: () =>
              primaryNumber && onStartCall(primaryNumber, contact, settings.defaultSim, false),
          },
          {
            label: t.common.message,
            icon: MessageSquare,
            onClick: () => {
              setMessageFeedback(true);
              setTimeout(() => setMessageFeedback(false), 1800);
            },
          },
          {
            label: t.common.video,
            icon: Video,
            onClick: () =>
              primaryNumber && onStartCall(primaryNumber, contact, settings.defaultSim, true),
          },
          {
            label: 'vCard',
            icon: Share2,
            onClick: () =>
              exportContactsToVcf([contact], `${contact.firstName || 'contact'}.vcf`),
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              onClick={action.onClick}
              className="py-2.5 rounded-2xl liquid-glass-elevated flex flex-col items-center justify-center gap-1 min-h-[58px] active:scale-95 transition-transform"
            >
              <Icon className="w-4 h-4" style={{ color: 'var(--gd-accent)' }} />
              <span className="text-[11px] font-medium whitespace-nowrap">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>

      {messageFeedback && (
        <div
          className="mx-4 mt-3 px-3 py-2 rounded-xl liquid-glass text-xs text-center font-medium"
          style={{ color: 'var(--gd-accent)' }}
        >
          {settings.language === 'ar'
            ? `تم فتح محادثة الرسائل مع ${fullName}`
            : `Opened messaging thread with ${fullName}`}
        </div>
      )}

      {/* Details Body */}
      <div className="p-4 space-y-3 pb-16">
        {/* Phone Numbers Card */}
        <div className="rounded-2xl liquid-glass divide-y divide-white/10">
          {contact.phones.map((phone) => (
            <div
              key={phone.id}
              className="p-3.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div
                  className="text-[11px] font-medium"
                  style={{ color: 'var(--gd-text-muted)' }}
                >
                  {t.common[phone.label]}
                </div>
                <div
                  dir="ltr"
                  className="text-sm font-semibold tabular-nums mt-0.5"
                  style={{ color: 'var(--gd-accent)' }}
                >
                  {phone.number}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {settings.dualSimEnabled ? (
                  <>
                    <button
                      onClick={() => onStartCall(phone.number, contact, 1, false)}
                      className="px-2.5 h-8 rounded-lg text-[11px] font-bold liquid-glass"
                      style={{ color: 'var(--gd-call)' }}
                    >
                      SIM 1
                    </button>
                    <button
                      onClick={() => onStartCall(phone.number, contact, 2, false)}
                      className="px-2.5 h-8 rounded-lg text-[11px] font-bold liquid-glass"
                      style={{ color: 'var(--gd-accent)' }}
                    >
                      SIM 2
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => onStartCall(phone.number, contact, 1, false)}
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--gd-call)', color: '#fff' }}
                    aria-label={t.common.call}
                  >
                    <Phone className="w-4 h-4 fill-current" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Secondary Info Card */}
        {(contact.email || contact.address || contact.company || contact.notes) && (
          <div className="rounded-2xl liquid-glass p-3.5 space-y-3 text-xs">
            {contact.email && (
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--gd-accent)' }} />
                <div>
                  <div style={{ color: 'var(--gd-text-muted)' }}>{t.contacts.email}</div>
                  <div className="font-medium mt-0.5" dir="ltr">
                    {contact.email}
                  </div>
                </div>
              </div>
            )}
            {contact.company && (
              <div className="flex items-start gap-2.5">
                <Briefcase
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--gd-accent)' }}
                />
                <div>
                  <div style={{ color: 'var(--gd-text-muted)' }}>{t.contacts.company}</div>
                  <div className="font-medium mt-0.5">
                    {contact.company} {contact.role ? `· ${contact.role}` : ''}
                  </div>
                </div>
              </div>
            )}
            {contact.address && (
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--gd-accent)' }} />
                <div>
                  <div style={{ color: 'var(--gd-text-muted)' }}>{t.contacts.address}</div>
                  <div className="font-medium mt-0.5">{contact.address}</div>
                </div>
              </div>
            )}
            {contact.notes && (
              <div className="flex items-start gap-2.5">
                <FileText
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--gd-accent)' }}
                />
                <div>
                  <div style={{ color: 'var(--gd-text-muted)' }}>{t.contacts.notes}</div>
                  <div className="font-medium mt-0.5 leading-relaxed">{contact.notes}</div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Block & Delete Actions */}
        {!contact.isMyCard && (
          <div className="rounded-2xl liquid-glass divide-y divide-white/10">
            <button
              onClick={() => onToggleBlock(contact.id)}
              className="w-full p-3.5 text-start text-xs font-semibold flex items-center gap-2.5 min-h-[46px]"
              style={{ color: contact.isBlocked ? 'var(--gd-accent)' : 'var(--gd-danger)' }}
            >
              <Ban className="w-4 h-4" />
              <span>
                {contact.isBlocked ? t.contacts.unblockCaller : t.contacts.blockCaller}
              </span>
            </button>

            {confirmDelete ? (
              <div className="p-3 flex items-center justify-between gap-2">
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="flex-1 py-2 rounded-xl liquid-glass text-xs font-semibold"
                >
                  {t.common.cancel}
                </button>
                <button
                  onClick={() => onDelete(contact.id)}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold text-white"
                  style={{ background: 'var(--gd-danger)' }}
                >
                  {t.common.delete}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                className="w-full p-3.5 text-start text-xs font-semibold flex items-center gap-2.5 min-h-[46px]"
                style={{ color: 'var(--gd-danger)' }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.contacts.deleteContact}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
