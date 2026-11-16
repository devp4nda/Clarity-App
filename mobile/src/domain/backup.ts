import { gcm } from '@noble/ciphers/aes.js';
import { argon2idAsync } from '@noble/hashes/argon2.js';
import { base64 } from '@scure/base';
import { integer, replay, today, validDate } from './engine.ts';
import type { Book } from './types.ts';

export const BACKUP_LIMIT = 3 * 1024 * 1024;
const PAYLOAD_LIMIT = 2 * 1024 * 1024;
const PROFILE = 'clarity-argon2id-aes256gcm-v1';
const utf8 = (text: string) => new TextEncoder().encode(text);
type Header = { format: typeof PROFILE; salt: string; nonce: string };

const headerBytes = (header: Header) =>
  utf8(JSON.stringify([header.format, header.salt, header.nonce]));
const derive = (passphrase: string, salt: Uint8Array) => {
  const input = utf8(passphrase.normalize('NFC'));
  if (!input.length || input.length > 1024)
    throw Error('Enter a passphrase of up to 1,024 bytes.');
  return argon2idAsync(input, salt, { m: 65536, t: 3, p: 1, dkLen: 32 });
};

export function validateBook(book: Book) {
  if (
    !book ||
    book.version !== 1 ||
    !book.initial ||
    !Array.isArray(book.operations)
  )
    throw Error('Unsupported budget format.');
  const now = today();
  if (
    !validDate(book.initial.start) ||
    book.initial.start > now ||
    book.initial.start < '2000-01-01' ||
    book.initial.timezone !== 'Asia/Manila'
  ) {
    throw Error('The backup has an invalid opening date or time zone.');
  }
  if (
    !Array.isArray(book.initial.reserves) ||
    !Array.isArray(book.initial.buckets)
  )
    throw Error('The backup is missing protected allocations.');
  for (const reserve of book.initial.reserves) {
    if (
      !validDate(reserve.due) ||
      !['bill', 'essentials'].includes(reserve.kind)
    )
      throw Error('The backup contains an invalid reserve.');
  }
  for (const bucket of book.initial.buckets) integer(bucket.target);
  const seen = new Set<string>();
  for (const op of book.operations) {
    if (
      !op ||
      typeof op.id !== 'string' ||
      !op.id ||
      !validDate(op.date) ||
      op.date > now ||
      typeof op.recordedAt !== 'string' ||
      !Number.isFinite(Date.parse(op.recordedAt)) ||
      seen.has(op.id)
    ) {
      throw Error('The backup contains an invalid or repeated entry.');
    }
    if (op.type === 'undo' && !seen.has(op.target))
      throw Error('The backup contains an invalid correction.');
    seen.add(op.id);
  }
  replay(book, now);
  return book;
}

export async function encryptBackup(
  book: Book,
  passphrase: string,
  random: (size: number) => Promise<Uint8Array>,
) {
  if (passphrase.normalize('NFC').length < 10)
    throw Error('Use a passphrase with at least 10 characters.');
  const body = utf8(JSON.stringify(book));
  if (body.length > PAYLOAD_LIMIT)
    throw Error('This budget exceeds the backup size limit.');
  const salt = await random(16);
  const nonce = await random(12);
  const header: Header = {
    format: PROFILE,
    salt: base64.encode(salt),
    nonce: base64.encode(nonce),
  };
  const key = await derive(passphrase, salt);
  try {
    return JSON.stringify({
      ...header,
      data: base64.encode(gcm(key, nonce, headerBytes(header)).encrypt(body)),
    });
  } finally {
    key.fill(0);
  }
}

export async function decryptBackup(text: string, passphrase: string) {
  if (utf8(text).length > BACKUP_LIMIT)
    throw Error('The backup exceeds the size limit.');
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw Error('Choose an encrypted Clarity backup file.');
  }
  if (
    !parsed ||
    parsed.format !== PROFILE ||
    typeof parsed.salt !== 'string' ||
    typeof parsed.nonce !== 'string' ||
    typeof parsed.data !== 'string'
  )
    throw Error('Unsupported backup format.');
  const salt = base64.decode(parsed.salt);
  const nonce = base64.decode(parsed.nonce);
  const data = base64.decode(parsed.data);
  if (
    salt.length !== 16 ||
    nonce.length !== 12 ||
    data.length < 16 ||
    data.length > PAYLOAD_LIMIT + 16
  )
    throw Error('Invalid backup structure.');
  const key = await derive(passphrase, salt);
  try {
    const body = gcm(key, nonce, headerBytes(parsed)).decrypt(data);
    return validateBook(
      JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body)),
    );
  } catch {
    throw Error(
      'Check your passphrase and backup file. The budget could not be restored.',
    );
  } finally {
    key.fill(0);
  }
}
