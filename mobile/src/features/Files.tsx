import { useState } from 'react';
import { Text } from 'react-native';
import { exportBackup, exportCsv, importBackup } from '../data/portability.ts';
import { money, replay } from '../domain/engine.ts';
import type { Book, Budget } from '../domain/types.ts';
import { Button, Field, Panel, Row, styles } from '../ui/controls.tsx';

export function Files({
  book,
  budget,
  busy,
  run,
  replace,
}: {
  book: Book | null;
  budget: Budget | null;
  busy: boolean;
  run: (action: () => Promise<void>) => Promise<boolean>;
  replace: (book: Book) => Promise<boolean>;
}) {
  const [mode, setMode] = useState<'import' | 'export'>(
    book ? 'export' : 'import',
  );
  const [passphrase, setPassphrase] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [candidate, setCandidate] = useState<Book>();
  const preview = candidate ? replay(candidate) : undefined;
  function reset(mode: 'import' | 'export') {
    setMode(mode);
    setPassphrase('');
    setConfirmation('');
    setCandidate(undefined);
  }
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>
        {book ? 'Backup & export' : 'Restore a budget'}
      </Text>
      {book && (
        <Button
          label={mode === 'import' ? 'Create a backup' : 'Restore a backup'}
          secondary
          disabled={busy}
          onPress={() => reset(mode === 'import' ? 'export' : 'import')}
        />
      )}
      {preview && candidate ? (
        <Panel>
          <Text style={styles.heading}>Review your backup</Text>
          <Row label="Recorded balance" value={money(preview.cash)} />
          <Row label="Cycle start" value={preview.cycleStart} />
          <Row label="Payday" value={preview.end} />
          <Row
            label="Journal entries"
            value={String(candidate.operations.length)}
          />
          <Text style={styles.note}>
            {book
              ? 'Restoring replaces the budget on this phone. Export a backup of your current budget first if you want to keep it.'
              : 'Restore this budget to use it on this phone.'}
          </Text>
          <Button
            label={
              book ? 'Replace budget on this phone' : 'Restore this budget'
            }
            disabled={busy}
            onPress={() => void replace(candidate)}
          />
          <Button
            label="Cancel restore"
            secondary
            disabled={busy}
            onPress={() => reset('import')}
          />
        </Panel>
      ) : (
        <Panel>
          <Text style={styles.heading}>
            {mode === 'export'
              ? 'Encrypted backup'
              : 'Choose an encrypted backup'}
          </Text>
          <Text style={styles.note}>
            {mode === 'export'
              ? 'Keep the backup and passphrase somewhere you can access on another phone. Use at least 10 characters.'
              : 'Enter the passphrase you used to create the backup, then choose the backup file.'}
          </Text>
          <Field
            label="Passphrase"
            value={passphrase}
            onChangeText={setPassphrase}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={256}
          />
          {mode === 'export' && (
            <Field
              label="Confirm passphrase"
              value={confirmation}
              onChangeText={setConfirmation}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={256}
            />
          )}
          {mode === 'export' && book && budget ? (
            <Button
              label="Share encrypted backup"
              disabled={
                busy || passphrase.length < 10 || passphrase !== confirmation
              }
              onPress={() =>
                void run(async () => {
                  await exportBackup(book, budget.date, passphrase);
                  reset('export');
                })
              }
            />
          ) : (
            <Button
              label="Choose backup file"
              disabled={busy || !passphrase}
              onPress={() =>
                void run(async () => {
                  const restored = await importBackup(passphrase);
                  if (restored) {
                    setCandidate(restored);
                    setPassphrase('');
                  }
                })
              }
            />
          )}
        </Panel>
      )}
      {book && budget && (
        <Panel>
          <Text style={styles.heading}>Spreadsheet export</Text>
          <Text style={styles.note}>
            CSV contains readable transaction details. Share it only with people
            you trust.
          </Text>
          <Button
            label="Share transactions as CSV"
            secondary
            disabled={busy}
            onPress={() => void run(() => exportCsv(budget))}
          />
        </Panel>
      )}
    </>
  );
}
