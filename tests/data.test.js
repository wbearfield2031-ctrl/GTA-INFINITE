import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILDINGS, CITIES, MISSIONS, WEAPONS } from '../src/data.js';
import { circleIntersectsRect, getDamageAtDistance, getSpread, isPositionBlocked } from '../src/mechanics.js';

test('the arsenal contains 500 unique weapons', () => {
  assert.equal(WEAPONS.length, 500);
  assert.equal(new Set(WEAPONS.map((weapon) => weapon.id)).size, 500);
  assert.equal(new Set(WEAPONS.map((weapon) => weapon.name)).size, 500);
});

test('every weapon has playable stats', () => {
  for (const weapon of WEAPONS) {
    assert.ok(weapon.damage > 0);
    assert.ok(weapon.fireRate > 0);
    assert.ok(weapon.magazine > 0);
    assert.ok(weapon.reloadTime > 0);
    assert.ok(weapon.spread > 0);
    assert.ok(weapon.range > 0);
    assert.ok(weapon.pellets >= 1);
    assert.equal(typeof weapon.automatic, 'boolean');
  }
});

test('the story includes two cities and five missions', () => {
  assert.equal(CITIES.length, 2);
  assert.equal(MISSIONS.length, 5);
  assert.deepEqual(MISSIONS.map((mission) => mission.type), ['reach', 'reach', 'eliminate', 'reach', 'eliminate']);
});

test('mission objectives and enemy spawns are outside buildings', () => {
  for (const mission of MISSIONS) {
    if (mission.target) {
      assert.equal(isPositionBlocked(mission.target.x, mission.target.y, 20, BUILDINGS), false);
    }
    for (const enemy of mission.enemies || []) {
      assert.equal(isPositionBlocked(enemy.x, enemy.y, 22, BUILDINGS), false);
    }
  }
});

test('damage falls off beyond the effective range', () => {
  const weapon = WEAPONS[0];
  assert.equal(getDamageAtDistance(weapon, 0), weapon.damage);
  assert.ok(getDamageAtDistance(weapon, weapon.range) < weapon.damage);
  assert.equal(getDamageAtDistance(weapon, weapon.range + 1), 0);
});

test('movement and recoil increase spread', () => {
  const weapon = WEAPONS[0];
  const base = getSpread(weapon, false, 0);
  assert.ok(getSpread(weapon, true, 0) > base);
  assert.ok(getSpread(weapon, false, 1) > base);
});

test('building collision blocks positions', () => {
  const building = { x: 10, y: 10, w: 100, h: 100 };
  assert.equal(circleIntersectsRect(50, 50, 16, building), true);
  assert.equal(circleIntersectsRect(5, 50, 4, building), false);
  assert.equal(isPositionBlocked(50, 50, 16, [building]), true);
  assert.equal(isPositionBlocked(200, 200, 16, [building]), false);
});
