// Test af reglerne for streamingtjenester (supabase/functions/v2-streaming/regler.ts).
// Kør: node --experimental-strip-types --test tests/streaming.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { beregn } from '../supabase/functions/v2-streaming/regler.ts';

const IDAG = '2026-12-27', p = (...n) => n.map((provider_name) => ({ provider_name }));
const titel = (n, x = {}) => ({ id: `id${n}`, navn: `Titel ${n}`, type: 'movie', tmdb: n, andet: false, havde: true, ...x });
const item = (n, platform, set = '2026-12-25') => ({ platform, ext: `tmdb:movie:${n}`, set });
const koer = (t, i, s) => beregn(t, i, new Map(Object.entries(s)), IDAG);
const par = (l) => l.map((x) => `${x.platform}:${x.navn}`);

test('ny tjeneste tilføjes, og den gamle fjernes efter to dage', () => {
  const r = koer([titel(1)], [item(1, 'netflix')], { id1: { flatrate: p('Viaplay') } });
  assert.deepEqual(par(r.nye), ['viaplay:Titel 1']);
  assert.deepEqual(par(r.vaek), ['netflix:Titel 1']);
});
test('mangler en tjeneste kun én dag, fjernes den ikke', () => {
  const r = koer([titel(1)], [item(1, 'netflix', '2026-12-26')], { id1: { flatrate: p('Viaplay') } });
  assert.deepEqual(par(r.venter), ['netflix:Titel 1']);
  assert.equal(r.vaek.length, 0);
});
test('leje hos Viaplay, Amazon og Apple tæller ikke som abonnement', () => {
  const r = koer([titel(1)], [item(1, 'viaplay')], { id1: { rent: p('Viaplay', 'Amazon Video', 'Apple TV Store', 'SF Anytime') } });
  assert.deepEqual(par(r.findes), ['sfanytime:Titel 1']);
  assert.deepEqual(par(r.vaek), ['viaplay:Titel 1']);
});
test('leje-tjeneste oprettes ikke, når titlen kan ses et andet sted, men en gammel bevares', () => {
  const s = { id1: { flatrate: p('Netflix'), rent: p('SF Anytime') } };
  assert.deepEqual(par(koer([titel(1)], [], s).findes), ['netflix:Titel 1']);
  assert.deepEqual(par(koer([titel(1)], [item(1, 'sfanytime')], s).findes), ['netflix:Titel 1', 'sfanytime:Titel 1']);
  assert.equal(koer([titel(1, { andet: true })], [], { id1: { rent: p('SF Anytime') } }).findes.length, 0);
});
test('titel uden svar røres ikke', () => {
  const t = Array.from({ length: 20 }, (_, i) => titel(i)), s = Object.fromEntries(t.slice(1).map((x) => [x.id, { flatrate: p('Netflix') }]));
  const r = koer(t, [item(0, 'netflix')], s);
  assert.equal(r.stop, '');
  assert.ok(![...r.vaek, ...r.venter, ...r.facts].some((x) => x.navn === 'Titel 0' || x.title_id === 'id0'));
});
test('stopper ved mange fejl og ved mange titler uden data', () => {
  const t = Array.from({ length: 10 }, (_, i) => titel(i));
  assert.match(koer(t, [], { id1: {} }).stop, /fejlede/);
  assert.match(koer(t, [], Object.fromEntries(t.map((x) => [x.id, { link: 'x' }]))).stop, /ingen danske data/);
});
test('omdøbt tjeneste holdes tilbage, andre tjenester opdateres', () => {
  const t = Array.from({ length: 12 }, (_, i) => titel(i));
  const r = koer(t, [...t.map((_, i) => item(i, 'hbomax')), item(0, 'netflix')], Object.fromEntries(t.map((x) => [x.id, { flatrate: p('HBO Nyt Navn') }])));
  assert.deepEqual(r.holdt, [{ platform: 'hbomax', vaek: 12, foer: 12 }]);
  assert.deepEqual(par(r.vaek), ['netflix:Titel 0']);
});
