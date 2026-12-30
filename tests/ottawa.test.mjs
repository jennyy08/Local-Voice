import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAddress, findWard, wardFinder } from '../src/lib/ottawa.ts';

test('search sends a single Ottawa street query and returns only usable matches', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.hostname, 'maps.ottawa.ca');
    assert.equal(url.searchParams.get('Street'), '110 Laurier Ave W');
    assert.equal(url.searchParams.get('outSR'), '4326');
    const match = { address: '110 Laurier Ave W.', location: { x: -75.69, y: 45.42 }, score: 100 };
    return Response.json({ candidates: [match, null, { ...match, score: 10 }, { ...match, location: { x: 0, y: 0 } }] });
  });
  assert.deepEqual(await searchAddress(' 110 Laurier Ave W '), [{ address: '110 Laurier Ave W.', lat: 45.42, lng: -75.69 }]);
});

test('ward lookup uses longitude first and keeps links on the City website', async t => {
  const attributes = { WARD_NUM: '14', WARD_EN: 'SOMERSET', COUNCILLOR: 'Ariel Troster', LINK_EN: 'https://ottawa.ca/ward14councillor' };
  const pin = { lat: 45.42, lng: -75.69 };
  let features = [{ attributes }];
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('geometry'), '-75.69,45.42');
    return Response.json({ features });
  });
  assert.equal((await findWard(pin)).url, attributes.LINK_EN);
  attributes.LINK_EN = 'https://example.org';
  assert.equal((await findWard(pin)).url, wardFinder);
  features = [{ attributes }, { attributes }];
  assert.equal(await findWard(pin), null);
  features = [];
  assert.equal(await findWard(pin), null);
});

test('City errors leave the manual pin and directory fallbacks available', async t => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: { code: 400 } }));
  await assert.rejects(searchAddress('Unknown'));
  await assert.rejects(findWard({ lat: 45.4, lng: -75.7 }));
});
