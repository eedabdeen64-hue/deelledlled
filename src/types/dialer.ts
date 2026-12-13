export type DialerTab = 'favorites' | 'recents' | 'contacts' | 'keypad' | 'voicemail';

export type ContactGroup = 'family' | 'work' | 'vip' | 'friends' | 'other';

export type LanguageCode = 'ar' | 'en';

export type AndroidSkinId =
  | 'ios27'
  | 'oneui'
  | 'hyperos'
  | 'pixel'
  | 'coloros'
  | 'harmony'
  | 'oxygenos'
  | 'nothing'
  | 'realme'
  | 'originos'
  | 'xperia'
  | 'helloui';

export type DeviceFrameId = 's25' | 'pixel9' | 'xiaomi15' | 'tablet';

export type AndroidNavMode = 'gesture' | 'three-button' | 'hidden';

export type KeypadWeight = 'light' | 'regular' | 'semibold';

export type FontSizeScale = 'sm' | 'md' | 'lg' | 'xl';

export type IncomingCallStyle =
  | 'ios27-poster'
  | 'ios-slide'
  | 'ios-dynamic-island'
  | 'ios-banner'
  | 'ios-minimal'
  | 'ios-classic-grid'
  | 'android-edge-card'
  | 'nothing-dot';

export type InCallStyle =
  | 'ios27-grid'
  | 'ios18-lower'
  | 'ios-split-card'
  | 'ios-dynamic-bar'
  | 'ios-large-focus'
  | 'oneui-sheet'
  | 'nothing-matrix'
  | 'compact-dock';

export interface PhoneNumberItem {
  id: string;
  label: 'mobile' | 'work' | 'home' | 'main';
  number: string;
  isPrimary?: boolean;
}

export interface PosterStyle {
  gradient: string;
  imageUrl?: string;
  accentColor: string;
  typographyStyle: 'modern' | 'classic' | 'bold' | 'editorial';
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  company?: string;
  role?: string;
  phones: PhoneNumberItem[];
  email?: string;
  birthday?: string;
  address?: string;
  notes?: string;
  group: ContactGroup;
  isFavorite: boolean;
  isBlocked?: boolean;
  isMyCard?: boolean;
  avatarUrl?: string;
  posterStyle: PosterStyle;
  ringtone?: string;
  speedDialSlot?: number;
}

export interface CallLogEntry {
  id: string;
  contactId?: string;
  name: string;
  number: string;
  label: string;
  type: 'incoming' | 'outgoing' | 'missed';
  timestamp: string;
  durationSeconds: number;
  simSlot: 1 | 2;
  isVideo?: boolean;
}

export interface VoicemailItem {
  id: string;
  contactId?: string;
  name: string;
  number: string;
  timestamp: string;
  durationSeconds: number;
  isRead: boolean;
  transcriptAr: string;
  transcriptEn: string;
}

export interface ThemeConfig {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: 'dark' | 'light';
  category: 'liquid' | 'amoled' | 'metallic' | 'android';
  previewSwatch: [string, string, string];
  vars: {
    bg: string;
    bgGradient: string;
    surface: string;
    surfaceElevated: string;
    dock: string;
    border: string;
    specular: string;
    text: string;
    textMuted: string;
    accent: string;
    accentText: string;
    call: string;
    danger: string;
    keyBg: string;
    keyActive: string;
  };
}

export interface FontOption {
  id: string;
  nameAr: string;
  nameEn: string;
  family: string;
  categoryAr: string;
  categoryEn: string;
}

export interface AndroidSkinConfig {
  id: AndroidSkinId;
  nameAr: string;
  nameEn: string;
  brandTag: string;
  descriptionAr: string;
  descriptionEn: string;
  headerStyle: 'ios-large' | 'oneui-reach' | 'hyper-compact' | 'pixel-tonal' | 'color-airy' | 'harmony-clean';
  keyShape: 'circle' | 'squircle' | 'pill' | 'soft-square';
  dockShape: 'floating-pill' | 'full-bar' | 'tonal-capsule';
  cardRadius: string;
}

export interface DialerSettings {
  themeId: string;
  fontId: string;
  androidSkin: AndroidSkinId;
  deviceFrame: DeviceFrameId;
  navMode: AndroidNavMode;
  language: LanguageCode;
  dtmfSound: boolean;
  haptics: boolean;
  arabicKeypadLetters: boolean;
  dualSimEnabled: boolean;
  sim1Label: string;
  sim2Label: string;
  defaultSim: 1 | 2;
  keypadWeight: KeypadWeight;
  fontSizeScale: FontSizeScale;
  oneHandedMode: boolean;
  nativeTelCalls?: boolean;
  incomingStyle: IncomingCallStyle;
  inCallStyle: InCallStyle;
}

export interface ActiveCallState {
  status: 'incoming' | 'dialing' | 'ringing' | 'connected' | 'ended';
  contact?: Contact;
  name: string;
  number: string;
  simSlot: 1 | 2;
  isVideo: boolean;
  startedAt?: number;
  isMuted: boolean;
  isSpeaker: boolean;
  isOnHold: boolean;
  isRecording: boolean;
  showKeypad: boolean;
}
