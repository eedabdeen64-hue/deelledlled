import { Contact } from '../types/dialer';
import { POSTER_GRADIENTS } from '../data/themesAndFonts';

export function exportContactsToVcf(contacts: Contact[], filename = 'GlassDial_Contacts.vcf') {
  const cards = contacts
    .filter((c) => !c.isMyCard)
    .map((c) => {
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${c.lastName};${c.firstName};;;`,
        `FN:${c.firstName} ${c.lastName}`.trim(),
      ];
      if (c.company) lines.push(`ORG:${c.company}`);
      if (c.role) lines.push(`TITLE:${c.role}`);
      for (const p of c.phones) {
        const type = p.label === 'work' ? 'WORK' : p.label === 'home' ? 'HOME' : 'CELL';
        lines.push(`TEL;TYPE=${type}:${p.number}`);
      }
      if (c.email) lines.push(`EMAIL:${c.email}`);
      if (c.notes) lines.push(`NOTE:${c.notes}`);
      lines.push('END:VCARD');
      return lines.join('\r\n');
    })
    .join('\r\n');

  const blob = new Blob([cards], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseVcfText(vcfText: string): Contact[] {
  const blocks = vcfText.split(/END:VCARD/i);
  const parsed: Contact[] = [];

  for (const block of blocks) {
    if (!/BEGIN:VCARD/i.test(block)) continue;
    const fnMatch = block.match(/^FN:(.*)$/im);
    const orgMatch = block.match(/^ORG:(.*)$/im);
    const emailMatch = block.match(/^EMAIL[^:]*:(.*)$/im);
    const telMatches = [...block.matchAll(/^TEL[^:]*:(.*)$/gim)];

    const fullName = fnMatch?.[1]?.trim() || 'جهة اتصال مستوردة';
    const parts = fullName.split(/\s+/);
    const firstName = parts[0] || fullName;
    const lastName = parts.slice(1).join(' ');

    const phones = telMatches.map((m, idx) => ({
      id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      label: 'mobile' as const,
      number: m[1].trim(),
      isPrimary: idx === 0,
    }));

    if (phones.length === 0) continue;

    parsed.push({
      id: `c-imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      firstName,
      lastName,
      company: orgMatch?.[1]?.trim(),
      phones,
      email: emailMatch?.[1]?.trim(),
      group: 'other',
      isFavorite: false,
      posterStyle: {
        gradient: POSTER_GRADIENTS[parsed.length % POSTER_GRADIENTS.length],
        accentColor: '#38bdf8',
        typographyStyle: 'modern',
      },
    });
  }

  return parsed;
}
