#!/usr/bin/env node
/**
 * Release signing preflight.
 *
 * The keystore that was committed in the first public commit is compromised.
 * This guard refuses to pass while that exact keystore is configured, so a
 * release build cannot silently keep using the leaked key.
 *
 * Usage:
 *   node scripts/check-release-key.mjs
 *   node scripts/check-release-key.mjs --keystore path/to/new-key.keystore
 *   node scripts/check-release-key.mjs --allow-missing
 */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const COMPROMISED_SHA256 =
  'ef955d2dd5b950d99ecf273362c319daca5482326fe20f6572878d020d0590bb';

const args = process.argv.slice(2);
const flag = name => args.includes(name);

const option = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};

const resolveConfiguredKeystore = () => {
  const explicit = option('--keystore');
  if (explicit) return path.resolve(explicit);

  const propertiesPath = path.resolve('android/keystore.properties');
  if (existsSync(propertiesPath)) {
    const properties = readFileSync(propertiesPath, 'utf8');
    const storeFileLine = properties
      .split(/\r?\n/)
      .map(line => line.trim())
      .find(line => line.startsWith('storeFile='));

    if (storeFileLine) {
      const storeFile = storeFileLine.slice('storeFile='.length).trim();
      if (path.isAbsolute(storeFile)) return storeFile;
      // Gradle resolves storeFile relative to the android/app module.
      return path.resolve('android/app', storeFile);
    }
  }

  return path.resolve('android/app/lumi-release-key.keystore');
};

const keystorePath = resolveConfiguredKeystore();

if (!existsSync(keystorePath)) {
  const message = `Release keystore not found: ${keystorePath}`;
  if (flag('--allow-missing')) {
    console.log(`SKIP: ${message}`);
    process.exit(0);
  }
  console.error(`FAIL: ${message}`);
  console.error('Configure a new upload key before building a release. See SECURITY.md.');
  process.exit(1);
}

const digest = createHash('sha256').update(readFileSync(keystorePath)).digest('hex');

console.log(`Release keystore: ${keystorePath}`);
console.log(`SHA-256: ${digest}`);

if (digest === COMPROMISED_SHA256) {
  console.error('FAIL: this is the publicly exposed release keystore.');
  console.error('Create and register a new upload key before building. See SECURITY.md.');
  process.exit(1);
}

console.log('OK: configured release keystore is not the exposed key.');
