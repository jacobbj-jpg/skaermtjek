// Test af aldersmærket fra App Store-siden (supabase/functions/appstore-sync/alder.ts).
// Kør: node --experimental-strip-types --test tests/appstore-alder.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { alderFraSide } from '../supabase/functions/appstore-sync/alder.ts';

// Uddrag af Brawl Stars' side 30/12-2026: andre tal på siden må ikke forveksles med appens eget mærke.
const dt = (a) => `<div><dt class="svelte-z7zy89">Age Rating</dt> <dd><details class="svelte-lyqho4"><summary class="svelte-lyqho4">${a}  <svg>`;
const js = (a) => `{"$kind":"Annotation","title":"Age Rating","summary":"${a}","items":[]}`;
const stoej = 'The IGRS Rating for this game is 15+ <span>Explore 45+ unique weapons!</span> "ageRating":"4+","productDescription":"Clash"';

test('læser appens eget mærke og ikke andre tal', () => assert.equal(alderFraSide(stoej + dt('13+') + stoej + js('13+')), 13));
test('ét af de to steder er nok', () => { assert.equal(alderFraSide(dt('9+')), 9); assert.equal(alderFraSide(js('18+')), 18); });
test('intet mærke giver null', () => assert.equal(alderFraSide(stoej), null));
test('uenighed giver null', () => assert.equal(alderFraSide(dt('9+') + js('13+')), null));
test('den gamle skala afvises', () => assert.equal(alderFraSide(dt('12+') + js('12+')), null));
