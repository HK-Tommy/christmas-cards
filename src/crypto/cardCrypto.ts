import type { DecryptedCardPayload, EncryptedCardEnvelope, ThemeId } from '../types/card';

export interface ParsedCardRoute {
  cardId: string;
  keyBase64Url: string;
}

const VALID_THEMES: Set<ThemeId> = new Set([
  'pine-gold',
  'burgundy-velvet',
  'winter-night',
  'champagne-ivory',
  'emerald-holly',
  'crimson-ribbon',
  'frost-silver',
]);

export function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function parseCardHash(hash: string): ParsedCardRoute | null {
  const cleaned = hash.replace(/^#/, '');
  // Expected format: /card/<cardId>?k=<key>
  const [pathPart, queryPart] = cleaned.split('?');
  if (!pathPart) return null;

  const match = pathPart.match(/^\/?card\/([A-Za-z0-9_-]{16,64})\/?$/);
  if (!match) return null;

  const cardId = match[1];
  const params = new URLSearchParams(queryPart || '');
  const keyBase64Url = params.get('k') || '';
  if (!keyBase64Url || keyBase64Url.length < 32) {
    return null;
  }

  return { cardId, keyBase64Url };
}

function sanitizeText(value: unknown, maxLength = 1200): string {
  if (typeof value !== 'string') return '';
  // Strip control characters except newlines, keep plain text only
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, maxLength);
}

export function validateDecryptedPayload(raw: unknown, expectedId: string): DecryptedCardPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid card payload structure.');
  }
  const obj = raw as Record<string, unknown>;
  if (obj.v !== 1 || obj.id !== expectedId) {
    throw new Error('Card identifier mismatch.');
  }

  const recipientName = sanitizeText(obj.recipientName, 80);
  const greeting = sanitizeText(obj.greeting, 120);
  const closing = sanitizeText(obj.closing, 80);
  const date = sanitizeText(obj.date, 60);
  const backNote = sanitizeText(obj.backNote, 80);

  if (!recipientName || !greeting || !Array.isArray(obj.paragraphs)) {
    throw new Error('Missing required card fields.');
  }

  const paragraphs = obj.paragraphs
    .map((p) => sanitizeText(p, 1000))
    .filter((p) => p.length > 0);

  if (paragraphs.length === 0) {
    throw new Error('Card message cannot be empty.');
  }

  const themeId: ThemeId = VALID_THEMES.has(obj.themeId as ThemeId)
    ? (obj.themeId as ThemeId)
    : 'pine-gold';

  let signatureDataUrl: string | undefined;
  if (typeof obj.signatureDataUrl === 'string' && obj.signatureDataUrl.startsWith('data:image/png;base64,')) {
    signatureDataUrl = obj.signatureDataUrl;
  }

  return {
    v: 1,
    id: expectedId,
    recipientName,
    greeting,
    paragraphs,
    closing: closing || 'Best regards,',
    signatureDataUrl,
    date: date || '25 December 2026',
    themeId,
    backNote: backNote || 'From Tommy',
  };
}

export async function decryptCardEnvelope(
  envelope: EncryptedCardEnvelope,
  keyBase64Url: string,
): Promise<DecryptedCardPayload> {
  if (!envelope || envelope.v !== 1 || !envelope.iv || !envelope.ct || !envelope.id) {
    throw new Error('Malformed encrypted card data.');
  }

  const keyBytes = base64UrlToBytes(keyBase64Url);
  if (keyBytes.byteLength !== 32) {
    throw new Error('Invalid decryption key length.');
  }

  const ivBytes = base64UrlToBytes(envelope.iv);
  const ctBytes = base64UrlToBytes(envelope.ct);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );

  const plaintextBuffer = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: ivBytes.buffer as ArrayBuffer,
    },
    cryptoKey,
    ctBytes.buffer as ArrayBuffer,
  );

  const jsonString = new TextDecoder().decode(plaintextBuffer);
  const parsed: unknown = JSON.parse(jsonString);
  return validateDecryptedPayload(parsed, envelope.id);
}
