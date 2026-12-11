import React, { useEffect, useState } from 'react';
import { Play, Pause, Phone, Trash2, Volume2 } from 'lucide-react';
import {
  AndroidSkinConfig,
  Contact,
  DialerSettings,
  VoicemailItem,
} from '../types/dialer';
import { getStrings } from '../data/translations';
import { ContactAvatar } from './ContactAvatar';

interface VoicemailViewProps {
  voicemails: VoicemailItem[];
  contacts: Contact[];
  settings: DialerSettings;
  skin: AndroidSkinConfig;
  onStartCall: (number: string, contact?: Contact) => void;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}

export const VoicemailView: React.FC<VoicemailViewProps> = ({
  voicemails,
  contacts,
  settings,
  skin,
  onStartCall,
  onMarkRead,
  onDelete,
}) => {
  const t = getStrings(settings.language);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!playingId) return;
    const item = voicemails.find((v) => v.id === playingId);
    if (!item) return;

    const interval = window.setInterval(() => {
      setProgress((prev) => {
        const current = prev[playingId] || 0;
        if (current >= item.durationSeconds) {
          setPlayingId(null);
          return { ...prev, [playingId]: 0 };
        }
        return { ...prev, [playingId]: current + 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [playingId, voicemails]);

  const togglePlay = (item: VoicemailItem) => {
    onMarkRead(item.id);
    if (playingId === item.id) {
      setPlayingId(null);
    } else {
      setPlayingId(item.id);
    }
  };

  return (
    <div className="flex flex-col h-full px-4 pt-2 pb-4 overflow-hidden">
      <div className="pt-2 pb-3 flex items-center justify-between">
        <h1 className="text-[26px] font-bold tracking-tight">{t.voicemail.title}</h1>
        <span className="text-xs font-medium" style={{ color: 'var(--gd-accent)' }}>
          {t.voicemail.greeting}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar space-y-2.5 pb-20">
        {voicemails.length === 0 ? (
          <div
            className="py-16 text-center text-sm"
            style={{ color: 'var(--gd-text-muted)' }}
          >
            {t.voicemail.empty}
          </div>
        ) : (
          voicemails.map((vm) => {
            const contact = contacts.find((c) => c.id === vm.contactId);
            const isPlaying = playingId === vm.id;
            const currentSec = progress[vm.id] || 0;
            const pct = Math.min(100, Math.round((currentSec / vm.durationSeconds) * 100));

            return (
              <div
                key={vm.id}
                className={`${skin.cardRadius} liquid-glass p-3.5 space-y-3`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <ContactAvatar contact={contact} name={vm.name} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate flex items-center gap-2">
                        <span>{vm.name}</span>
                        {!vm.isRead && (
                          <span
                            className="text-[11px] font-bold"
                            style={{ color: 'var(--gd-accent)' }}
                          >
                            · {t.voicemail.newTag}
                          </span>
                        )}
                      </div>
                      <div
                        className="text-[11px] tabular-nums"
                        style={{ color: 'var(--gd-text-muted)' }}
                      >
                        <span dir="ltr">{vm.number}</span> · 00:{String(vm.durationSeconds).padStart(2, '0')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onStartCall(vm.number, contact)}
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={{ background: 'var(--gd-call)', color: '#fff' }}
                      aria-label={t.common.call}
                    >
                      <Phone className="w-4 h-4 fill-current" />
                    </button>
                    <button
                      onClick={() => onDelete(vm.id)}
                      className="w-9 h-9 rounded-full liquid-glass flex items-center justify-center"
                      style={{ color: 'var(--gd-danger)' }}
                      aria-label={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Audio Scrubber */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => togglePlay(vm)}
                    className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--gd-accent)',
                      color: 'var(--gd-accent-text)',
                    }}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                  >
                    {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>

                  <div className="flex-1 space-y-1">
                    <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, background: 'var(--gd-accent)' }}
                      />
                    </div>
                    <div
                      className="flex items-center justify-between text-[10px] tabular-nums"
                      style={{ color: 'var(--gd-text-muted)' }}
                    >
                      <span>00:{String(currentSec).padStart(2, '0')}</span>
                      <span className="inline-flex items-center gap-1">
                        <Volume2 className="w-3 h-3" />
                        {t.voicemail.transcript}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Transcript */}
                <p
                  className="text-xs leading-relaxed pt-1 border-t border-white/10"
                  style={{ color: 'var(--gd-text-muted)' }}
                >
                  {settings.language === 'ar' ? vm.transcriptAr : vm.transcriptEn}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
