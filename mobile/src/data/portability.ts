import { File, Paths } from 'expo-file-system';
import { getDocumentAsync } from 'expo-document-picker';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { getRandomBytesAsync } from 'expo-crypto';
import {
  BACKUP_LIMIT,
  decryptBackup,
  encryptBackup,
} from '../domain/backup.ts';
import { reportCsv } from '../domain/journal.ts';
import type { Book, Budget } from '../domain/types.ts';

async function share(name: string, contents: string, mimeType: string) {
  if (!(await isAvailableAsync())) throw Error('File sharing is unavailable.');
  const file = new File(Paths.cache, name);
  try {
    file.create({ overwrite: true });
    file.write(contents);
    await shareAsync(file.uri, { mimeType });
  } finally {
    if (file.exists) file.delete();
  }
}

export async function exportBackup(
  book: Book,
  date: string,
  passphrase: string,
) {
  await share(
    `clarity-${date}.claritybackup`,
    await encryptBackup(book, passphrase, getRandomBytesAsync),
    'application/octet-stream',
  );
}

export async function importBackup(passphrase: string) {
  const picked = await getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
  });
  if (picked.canceled) return null;
  const file = new File(picked.assets[0].uri);
  try {
    if (file.size > BACKUP_LIMIT) throw Error('Choose a backup under 3 MiB.');
    return await decryptBackup(await file.text(), passphrase);
  } finally {
    if (file.exists) file.delete();
  }
}

export const exportCsv = (budget: Budget) =>
  share(`clarity-${budget.date}.csv`, reportCsv(budget), 'text/csv');
