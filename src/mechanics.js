export function getDamageAtDistance(weapon, distance) {
  if (distance > weapon.range) {
    return 0;
  }
  const fullDamageRange = weapon.range * 0.45;
  if (distance <= fullDamageRange) {
    return weapon.damage;
  }
  const progress = (distance - fullDamageRange) / (weapon.range - fullDamageRange);
  return weapon.damage * (1 - progress * 0.65);
}

export function getSpread(weapon, moving, recoil) {
  return weapon.spread + (moving ? weapon.spread * 0.75 : 0) + recoil * 0.025;
}

export function circleIntersectsRect(x, y, radius, rect) {
  const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy <= radius * radius;
}

export function isPositionBlocked(x, y, radius, buildings) {
  return buildings.some((building) => circleIntersectsRect(x, y, radius, building));
}
