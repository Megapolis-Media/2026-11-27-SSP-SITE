import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const mediaTypes = ['image/jpeg', 'image/png', 'image/webp'];

export function openStorage(dataDir) {
  const mediaDir = join(dataDir, 'photos');
  mkdirSync(mediaDir, { mode: 0o700, recursive: true });
  const db = new DatabaseSync(join(dataDir, 'ssp.sqlite'));
  db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
  db.exec('CREATE TABLE IF NOT EXISTS ssp_migrations (name TEXT PRIMARY KEY)');
  const applied = db.prepare('SELECT 1 FROM ssp_migrations WHERE name=?');
  const record = db.prepare('INSERT INTO ssp_migrations(name) VALUES (?)');
  const journal = JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json', import.meta.url), 'utf8'));
  for (const { tag } of journal.entries) {
    if (!/^\d{4}_[a-z0-9_]+$/.test(tag)) throw new Error('Invalid migration tag');
    const sql = readFileSync(new URL('../drizzle/' + tag + '.sql', import.meta.url), 'utf8');
    db.exec('BEGIN IMMEDIATE');
    try {
      if (!applied.get(tag)) {
        db.exec(sql);
        record.run(tag);
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  const DB = {
    prepare(sql) {
      const statement = db.prepare(sql);
      const bind = (...args) => ({
        bind,
        async first() { return statement.get(...args) ?? null; },
        async all() { return { results: statement.all(...args) }; },
        async run() { return statement.run(...args); },
      });
      return bind();
    },
  };

  function photoPath(key) {
    if (!/^photos\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key)) {
      throw new Error('Invalid photo key');
    }
    return join(mediaDir, key.slice(7));
  }
  const BUCKET = {
    async put(key, bytes, { httpMetadata }) {
      const type = mediaTypes.indexOf(httpMetadata.contentType);
      if (type < 0) throw new Error('Invalid photo format');
      const destination = photoPath(key);
      const temporary = destination + '.' + randomUUID() + '.tmp';
      try {
        await writeFile(temporary, Buffer.concat([Buffer.from([type]), Buffer.from(bytes)]), { flag: 'wx', mode: 0o600 });
        await rename(temporary, destination);
      } finally {
        await rm(temporary, { force: true });
      }
    },
    async get(key) {
      let stored;
      try { stored = await readFile(photoPath(key)); }
      catch (error) {
        if (error.code === 'ENOENT') return null;
        throw error;
      }
      const contentType = mediaTypes[stored[0]];
      if (!contentType || stored.length < 2) throw new Error('Invalid stored photo');
      return { body: stored.subarray(1), httpMetadata: { contentType } };
    },
    async delete(key) { await rm(photoPath(key), { force: true }); },
  };

  return { DB, BUCKET, close: () => db.close() };
}
