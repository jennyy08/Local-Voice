import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

test('existing photos stay readable but clients cannot publish or replace photos', async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-localvoice',
    storage: { host: '127.0.0.1', port: 9199, rules: readFileSync('storage.rules', 'utf8') },
  });
  try {
    const put = (context, path) => uploadBytes(ref(context.storage(), path), new Uint8Array([1]), { contentType: 'image/jpeg' });
    await env.withSecurityRulesDisabled(context => put(context, 'reports/existing.jpg'));
    await assertSucceeds(getBytes(ref(env.unauthenticatedContext().storage(), 'reports/existing.jpg')));
    for (const context of [env.unauthenticatedContext(), env.authenticatedContext('resident')]) {
      await assertFails(put(context, 'reports/existing.jpg'));
      await assertFails(put(context, 'reports/new.jpg'));
    }
  } finally {
    await env.cleanup();
  }
});
