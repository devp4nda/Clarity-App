import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import * as SQLite from 'expo-sqlite';
import { replay, today } from '../domain/engine.ts';
import type { Book } from '../domain/types.ts';

const activeKey = 'budget-active-database';
const name = (id: string) => `budget-${id}.db`;
type Connection = { id: string; db: SQLite.SQLiteDatabase };

async function open(id: string, create: boolean): Promise<Connection> {
  const keyName = `budget-key-${id}`;
  const key = create
    ? Array.from(await Crypto.getRandomBytesAsync(32), (byte) =>
        byte.toString(16).padStart(2, '0'),
      ).join('')
    : await SecureStore.getItemAsync(keyName);
  if (!key || !/^[0-9a-f]{64}$/.test(key))
    throw Error('The device encryption key is unavailable.');
  if (create) await SecureStore.setItemAsync(keyName, key);
  const db = await SQLite.openDatabaseAsync(name(id), {
    useNewConnection: true,
  });
  try {
    const cipher = await db.getFirstAsync<{ cipher_version: string }>(
      'PRAGMA cipher_version',
    );
    if (!cipher?.cipher_version)
      throw Error(
        'This build cannot open encrypted storage. Install the Android release build.',
      );
    await db.execAsync(`PRAGMA key = "x'${key}'"`);
    await db.getFirstAsync('SELECT count(*) FROM sqlite_master');
    if (create) {
      await db.execAsync(
        'CREATE TABLE budget (id INTEGER PRIMARY KEY CHECK(id=1), journal TEXT NOT NULL); PRAGMA user_version=1',
      );
    }
    const schema = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version',
    );
    if (schema?.user_version !== 1)
      throw Error('This storage version is unsupported.');
    return { id, db };
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
}

export async function openRepository() {
  const id = await SecureStore.getItemAsync(activeKey);
  if (id && !/^[a-f0-9-]{36}$/i.test(id))
    throw Error('The local budget reference is invalid.');
  let active = id ? await open(id, false) : null;
  async function read() {
    const row = await active?.db.getFirstAsync<{ journal: string }>(
      'SELECT journal FROM budget WHERE id=1',
    );
    if (active && !row) throw Error('The encrypted budget could not be read.');
    return row ? (JSON.parse(row.journal) as Book) : null;
  }
  async function replace(book: Book) {
    const id = Crypto.randomUUID();
    let staged: Connection | undefined;
    try {
      staged = await open(id, true);
      await staged.db.runAsync(
        'INSERT INTO budget(id,journal) VALUES(1,?)',
        JSON.stringify(book),
      );
      const row = await staged.db.getFirstAsync<{ journal: string }>(
        'SELECT journal FROM budget WHERE id=1',
      );
      if (!row) throw Error('The replacement budget could not be verified.');
      replay(JSON.parse(row.journal), today(book.initial.timezone));
      await SecureStore.setItemAsync(activeKey, id);
    } catch (error) {
      await staged?.db.closeAsync().catch(() => {});
      await SQLite.deleteDatabaseAsync(name(id)).catch(() => {});
      await SecureStore.deleteItemAsync(`budget-key-${id}`).catch(() => {});
      throw error;
    }
    const previous = active;
    active = staged;
    if (previous) {
      await previous.db.closeAsync().catch(() => {});
      await SQLite.deleteDatabaseAsync(name(previous.id)).catch(() => {});
      await SecureStore.deleteItemAsync(`budget-key-${previous.id}`).catch(
        () => {},
      );
    }
  }
  async function save(previous: Book, next: Book) {
    if (!active) throw Error('Set up your budget first.');
    const result = await active.db.runAsync(
      'UPDATE budget SET journal=? WHERE id=1 AND journal=?',
      JSON.stringify(next),
      JSON.stringify(previous),
    );
    if (result.changes !== 1)
      throw Error('The budget changed. Reopen the app and retry.');
  }
  return { read, replace, save };
}
