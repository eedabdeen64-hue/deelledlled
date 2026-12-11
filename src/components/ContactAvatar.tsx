import React from 'react';
import { Contact } from '../types/dialer';

interface ContactAvatarProps {
  contact?: Contact;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const ContactAvatar: React.FC<ContactAvatarProps> = ({
  contact,
  name,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-lg',
    xl: 'w-24 h-24 text-3xl',
  }[size];

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();

  if (contact?.avatarUrl) {
    return (
      <div
        className={`${sizeClasses} rounded-full overflow-hidden shrink-0 border border-white/20 shadow-sm relative`}
        style={{ background: contact.posterStyle?.gradient }}
      >
        <img
          src={contact.avatarUrl}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-full shrink-0 flex items-center justify-center font-semibold text-white border border-white/20 shadow-sm select-none`}
      style={{
        background:
          contact?.posterStyle?.gradient ||
          'linear-gradient(145deg, #334155 0%, #1e293b 100%)',
      }}
    >
      {initials || '#'}
    </div>
  );
};
