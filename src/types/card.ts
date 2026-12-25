export type ThemeId =
  | 'pine-gold'
  | 'burgundy-velvet'
  | 'winter-night'
  | 'champagne-ivory'
  | 'emerald-holly'
  | 'crimson-ribbon'
  | 'frost-silver';

export interface CardTheme {
  id: ThemeId;
  name: string;
  motif: 'tree' | 'wreath' | 'stars' | 'ornament' | 'holly' | 'ribbon' | 'snowflake';
  envelopeColor: string;
  envelopeLiner: string;
  waxSealColor: string;
  ribbonColor: string;
  coverBg: string;
  coverBgSecondary: string;
  foilColor: string;
  coverTextColor: string;
  insidePaperBg: string;
  insideInkColor: string;
  insideAccentColor: string;
  ambientGlow: string;
}

export interface DecryptedCardPayload {
  v: 1;
  id: string;
  recipientName: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  signatureDataUrl?: string;
  date: string;
  themeId: ThemeId;
  backNote: string;
}

export interface EncryptedCardEnvelope {
  v: 1;
  id: string;
  iv: string;
  ct: string;
}

export type CardStage = 'sealed' | 'opening' | 'presenting' | 'opened';

export type PageViewMode = 'both' | 'left' | 'right';
