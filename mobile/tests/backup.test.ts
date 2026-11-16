import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { decryptBackup, encryptBackup } from '../src/domain/backup.ts';
import { append, newBook, replay, today } from '../src/domain/engine.ts';

test('a portable backup preserves the ledger and rejects wrong passphrases or modified contents', async () => {
  const date = today();
  const book = append(newBook({ cash: 275000 }), {
    type: 'expense',
    date,
    id: 'payment',
    recordedAt: new Date().toISOString(),
    amount: 25000,
    source: 'flexible',
    category: 'Food',
    note: 'Kape ☕',
  });
  const passphrase = 'bintana mangga tulay';
  const encoded = await encryptBackup(book, passphrase, async (size) =>
    randomBytes(size),
  );
  assert.equal(encoded.includes('Kape'), false);
  const restored = await decryptBackup(encoded, passphrase);
  assert.deepEqual(restored, book);
  assert.deepEqual(replay(restored, date), replay(book, date));
  await assert.rejects(
    decryptBackup(encoded, 'different passphrase'),
    /could not be restored/,
  );
  const altered = JSON.parse(encoded);
  altered.data = (altered.data[0] === 'A' ? 'B' : 'A') + altered.data.slice(1);
  await assert.rejects(
    decryptBackup(JSON.stringify(altered), passphrase),
    /could not be restored/,
  );
});
