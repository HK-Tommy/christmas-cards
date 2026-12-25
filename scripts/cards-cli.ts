import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DecryptedCardPayload, EncryptedCardEnvelope, ThemeId } from '../src/types/card';

interface RecipientEntry {
  key: string;
  recipientName: string;
  greeting: string;
  paragraphs: string[];
  closing: string;
  date: string;
  themeId: ThemeId;
  backNote: string;
}

interface StoredKeyRecord {
  id: string;
  keyBase64Url: string;
}

const ROOT = process.cwd();
const PRIVATE_DIR = path.join(ROOT, 'private-data');
const RECIPIENTS_PATH = path.join(PRIVATE_DIR, 'recipients.json');
const KEYS_PATH = path.join(PRIVATE_DIR, 'keys.json');
const SIGNATURE_PATH = path.join(PRIVATE_DIR, 'signature-tommy-lam.png');
const SHARE_LINKS_MD = path.join(PRIVATE_DIR, 'share-links.md');
const SHARE_LINKS_JSON = path.join(PRIVATE_DIR, 'share-links.json');
const PUBLIC_CARDS_DIR = path.join(ROOT, 'public', 'cards');

const DEFAULT_BASE_URL = process.env.CARDS_BASE_URL || 'https://<username>.github.io/christmas-cards';

function toBase64Url(buf: Uint8Array): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(str: string): Buffer {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (norm.length % 4)) % 4;
  return Buffer.from(norm + '='.repeat(pad), 'base64');
}

function loadRecipients(): RecipientEntry[] {
  if (!fs.existsSync(RECIPIENTS_PATH)) {
    throw new Error(`Missing ${RECIPIENTS_PATH}. Create it first.`);
  }
  return JSON.parse(fs.readFileSync(RECIPIENTS_PATH, 'utf8')) as RecipientEntry[];
}

function loadKeys(): Record<string, StoredKeyRecord> {
  if (!fs.existsSync(KEYS_PATH)) return {};
  return JSON.parse(fs.readFileSync(KEYS_PATH, 'utf8')) as Record<string, StoredKeyRecord>;
}

function saveKeys(keys: Record<string, StoredKeyRecord>): void {
  fs.mkdirSync(PRIVATE_DIR, { recursive: true });
  fs.writeFileSync(KEYS_PATH, JSON.stringify(keys, null, 2), 'utf8');
}

function encryptPayload(
  payload: DecryptedCardPayload,
  keyBytes: Buffer,
): EncryptedCardEnvelope {
  const iv = crypto.randomBytes(12); // 96-bit AES-GCM IV
  const cipher = crypto.createCipheriv('aes-256-gcm', keyBytes, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Web Crypto API expects ciphertext + authTag concatenated
  const combined = Buffer.concat([ciphertext, authTag]);

  return {
    v: 1,
    id: payload.id,
    iv: toBase64Url(iv),
    ct: toBase64Url(combined),
  };
}

function buildAll(): void {
  const recipients = loadRecipients();
  const keys = loadKeys();

  let signatureDataUrl: string | undefined;
  if (fs.existsSync(SIGNATURE_PATH)) {
    const sigBytes = fs.readFileSync(SIGNATURE_PATH);
    signatureDataUrl = `data:image/png;base64,${sigBytes.toString('base64')}`;
    console.log(`Loaded signature PNG (${sigBytes.length} bytes) — will be encrypted inside each card.`);
  } else {
    console.warn(`Signature file not found at ${SIGNATURE_PATH}; cards will use text fallback.`);
  }

  // Clean output directory to ensure no stale cards remain
  fs.rmSync(PUBLIC_CARDS_DIR, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_CARDS_DIR, { recursive: true });

  const baseUrl = DEFAULT_BASE_URL.replace(/\/$/, '');
  const shareRows: Array<{
    key: string;
    recipientName: string;
    themeId: ThemeId;
    cardId: string;
    url: string;
    localUrl: string;
  }> = [];

  for (const entry of recipients) {
    let record = keys[entry.key];
    if (!record) {
      // 128-bit+ random card ID (16 bytes -> 22 base64url chars) + 256-bit AES key
      record = {
        id: toBase64Url(crypto.randomBytes(16)),
        keyBase64Url: toBase64Url(crypto.randomBytes(32)),
      };
      keys[entry.key] = record;
    }

    const payload: DecryptedCardPayload = {
      v: 1,
      id: record.id,
      recipientName: entry.recipientName,
      greeting: entry.greeting,
      paragraphs: entry.paragraphs,
      closing: entry.closing,
      signatureDataUrl,
      date: entry.date,
      themeId: entry.themeId,
      backNote: entry.backNote,
    };

    const envelope = encryptPayload(payload, fromBase64Url(record.keyBase64Url));
    const outFile = path.join(PUBLIC_CARDS_DIR, `${record.id}.enc.json`);
    fs.writeFileSync(outFile, JSON.stringify(envelope), 'utf8');

    const fragment = `#/card/${record.id}?k=${record.keyBase64Url}`;
    shareRows.push({
      key: entry.key,
      recipientName: entry.recipientName,
      themeId: entry.themeId,
      cardId: record.id,
      url: `${baseUrl}/${fragment}`,
      localUrl: `http://127.0.0.1:4173/${fragment}`,
    });
  }

  saveKeys(keys);

  // Save private link mapping
  fs.writeFileSync(SHARE_LINKS_JSON, JSON.stringify(shareRows, null, 2), 'utf8');

  const mdLines = [
    '# Private Christmas Card Share Links (DO NOT COMMIT)',
    '',
    '> These links contain decryption keys in the URL fragment (`#/...`).',
    '> Anyone with a full link can read that card. Share each link privately with its recipient only.',
    '',
    '| Key | Recipient | Theme | Local Preview URL | GitHub Pages URL |',
    '| --- | --- | --- | --- | --- |',
    ...shareRows.map(
      (r) =>
        `| ${r.key} | ${r.recipientName} | ${r.themeId} | ${r.localUrl} | ${r.url} |`,
    ),
    '',
  ];
  fs.writeFileSync(SHARE_LINKS_MD, mdLines.join('\n'), 'utf8');

  console.log(`Encrypted ${shareRows.length} cards into public/cards/`);
  console.log(`Private share table saved to private-data/share-links.md`);
}

function listCards(): void {
  if (!fs.existsSync(SHARE_LINKS_JSON)) {
    console.log('No generated links yet. Run: npm run cards:build');
    return;
  }
  const rows = JSON.parse(fs.readFileSync(SHARE_LINKS_JSON, 'utf8')) as Array<{
    key: string;
    recipientName: string;
    themeId: string;
    localUrl: string;
  }>;
  for (const r of rows) {
    console.log(`${r.key} | ${r.recipientName} (${r.themeId}) -> ${r.localUrl}`);
  }
}

function addCard(args: string[]): void {
  const getFlag = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : undefined;
  };
  const name = getFlag('--name');
  const message = getFlag('--message');
  const themeId = (getFlag('--theme') as ThemeId | undefined) || 'pine-gold';

  if (!name || !message) {
    console.log('Usage: npm run cards:add -- --name "Friend" --message "Merry Christmas! ..." [--theme pine-gold]');
    process.exit(1);
  }

  const recipients = loadRecipients();
  const nextNum = String(recipients.length + 1).padStart(2, '0');
  recipients.push({
    key: `card-${nextNum}`,
    recipientName: name,
    greeting: `Dear ${name},`,
    paragraphs: message.split(/\n\n+/).map((s) => s.trim()).filter(Boolean),
    closing: 'Best regards,',
    date: '25 December 2026',
    themeId,
    backNote: 'From Tommy',
  });
  fs.writeFileSync(RECIPIENTS_PATH, JSON.stringify(recipients, null, 2), 'utf8');
  console.log(`Added ${name} as card-${nextNum}. Run "npm run cards:build" to encrypt and generate link.`);
}

function verifyNoPlaintextLeaks(): void {
  const recipients = loadRecipients();
  const dirsToScan = [PUBLIC_CARDS_DIR];
  const distDir = path.join(ROOT, 'dist');
  if (fs.existsSync(distDir)) dirsToScan.push(distDir);

  let leaks = 0;

  for (const dir of dirsToScan) {
    if (!fs.existsSync(dir)) continue;
    const walk = (current: string) => {
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          walk(full);
          continue;
        }
        if (entry.name.toLowerCase().includes('signature')) {
          console.error(`LEAK: standalone signature file found at ${full}`);
          leaks++;
        }
        if (!/\.(json|js|html|css|txt|xml)$/i.test(entry.name)) continue;
        const content = fs.readFileSync(full, 'utf8');
        for (const r of recipients) {
          const isShortAscii = /^[A-Za-z0-9 ]{1,4}$/.test(r.recipientName);
          const hasGreeting = content.includes(`Dear ${r.recipientName}`);
          const hasName = isShortAscii
            ? new RegExp(`(?<![A-Za-z0-9+/=_-])${r.recipientName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![A-Za-z0-9+/=_-])`).test(content)
            : content.includes(r.recipientName);
          if (hasGreeting || (!entry.name.endsWith('.enc.json') && hasName) || (!isShortAscii && hasName)) {
            console.error(`LEAK: recipient name "${r.recipientName}" found in plaintext at ${full}`);
            leaks++;
          }
          const snippet = r.paragraphs[0]?.slice(0, 36);
          if (snippet && snippet.length > 20 && content.includes(snippet)) {
            console.error(`LEAK: message snippet for "${r.recipientName}" found in ${full}`);
            leaks++;
          }
        }
      }
    };
    walk(dir);
  }

  if (leaks > 0) {
    console.error(`Verification FAILED with ${leaks} potential leak(s).`);
    process.exit(1);
  }
  console.log('Verification PASSED: No plaintext names, messages, or standalone signature assets found in public/cards/ or dist/.');
}

const command = process.argv[2] || 'build';
if (command === 'build') {
  buildAll();
} else if (command === 'list') {
  listCards();
} else if (command === 'add') {
  addCard(process.argv.slice(3));
} else if (command === 'verify') {
  verifyNoPlaintextLeaks();
} else {
  console.log('Commands: build | list | add | verify');
  process.exit(1);
}
