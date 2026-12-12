import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');

test('firestore.rules enforces global deny, Eight Pillars, and all blueprint collections', () => {
  assert.ok(fs.existsSync(rulesPath), 'firestore.rules must exist');
  const rules = fs.readFileSync(rulesPath, 'utf8');
  const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
    firestore: Record<string, unknown>;
  };

  // Global safety net
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);

  // Email spoofing guard: verified user check
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /anantisback47@gmail\.com/);
  assert.match(rules, /service\.veloxyra@gmail\.com/);

  // ID Poisoning guard
  assert.match(rules, /function isValidId\(id\)/);
  assert.match(rules, /function isValidAdminDevice\(data\)/);
  assert.match(rules, /match \/admin_devices\/\{deviceId\}/);

  // No blanket isSignedIn() list rules
  assert.doesNotMatch(rules, /allow list:\s*if\s*isSignedIn\(\)\s*;/);

  // All blueprint collections covered
  const expectedCollections = Object.keys(blueprint.firestore).map((p) => p.split('/')[1]);
  for (const col of expectedCollections) {
    assert.ok(rules.includes(`match /${col}/`), `Missing rules match block for /${col}/`);
  }
});
