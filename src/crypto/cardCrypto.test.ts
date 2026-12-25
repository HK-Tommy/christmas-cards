import { describe, expect, it } from 'vitest';
import { decryptCardEnvelope, parseCardHash, validateDecryptedPayload } from './cardCrypto';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

describe('cardCrypto', () => {
  it('parses valid hash routes with cardId and key', () => {
    const id = 'AbCdEf1234567890_-xy';
    const key = 'A'.repeat(43);
    const parsed = parseCardHash(`#/card/${id}?k=${key}`);
    expect(parsed).toEqual({ cardId: id, keyBase64Url: key });
  });

  it('rejects malformed or missing-key hash routes', () => {
    expect(parseCardHash('')).toBeNull();
    expect(parseCardHash('#/card/short?k=123')).toBeNull();
    expect(parseCardHash('#/card/AbCdEf1234567890_-xy')).toBeNull();
    expect(parseCardHash('#/invalid/AbCdEf1234567890_-xy?k=' + 'A'.repeat(43))).toBeNull();
  });

  it('encrypts and decrypts a card payload round-trip with Web Crypto AES-GCM', async () => {
    const rawKey = crypto.getRandomValues(new Uint8Array(32));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cardId = 'test_card_id_1234567890';

    const payload = {
      v: 1 as const,
      id: cardId,
      recipientName: '朗晴',
      greeting: 'Dear 朗晴,',
      paragraphs: ['Merry Christmas!'],
      closing: 'Best regards,',
      date: '25 December 2026',
      themeId: 'pine-gold' as const,
      backNote: 'From Tommy',
    };

    const cryptoKey = await crypto.subtle.importKey('raw', rawKey, { name: 'AES-GCM' }, false, ['encrypt']);
    const ct = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      cryptoKey,
      new TextEncoder().encode(JSON.stringify(payload)),
    );

    const envelope = {
      v: 1 as const,
      id: cardId,
      iv: toBase64Url(iv),
      ct: toBase64Url(new Uint8Array(ct)),
    };

    const decrypted = await decryptCardEnvelope(envelope, toBase64Url(rawKey));
    expect(decrypted.recipientName).toBe('朗晴');
    expect(decrypted.date).toBe('25 December 2026');

    const wrongKey = crypto.getRandomValues(new Uint8Array(32));
    await expect(decryptCardEnvelope(envelope, toBase64Url(wrongKey))).rejects.toThrow();
  });

  it('rejects mismatched card IDs in payload validation', () => {
    expect(() =>
      validateDecryptedPayload(
        {
          v: 1,
          id: 'other_id',
          recipientName: 'Test',
          greeting: 'Dear Test,',
          paragraphs: ['Hello'],
        },
        'expected_id',
      ),
    ).toThrow();
  });
});
