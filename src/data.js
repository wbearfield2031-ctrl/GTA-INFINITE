export const WORLD = Object.freeze({ width: 2400, height: 1200 });

export const CITIES = [
  {
    id: 'port-mercy',
    name: 'Port Mercy',
    startX: 0,
    endX: 1100,
    color: '#17242b',
    accent: '#f0b35a'
  },
  {
    id: 'neon-heights',
    name: 'Neon Heights',
    startX: 1300,
    endX: 2400,
    color: '#241a2d',
    accent: '#d56cff'
  }
];

export const BUILDINGS = [
  { x: 80, y: 80, w: 360, h: 300, color: '#26363d' },
  { x: 700, y: 80, w: 320, h: 300, color: '#2b3b42' },
  { x: 80, y: 780, w: 360, h: 320, color: '#223239' },
  { x: 700, y: 780, w: 320, h: 320, color: '#30414a' },
  { x: 1360, y: 80, w: 360, h: 300, color: '#382b46' },
  { x: 1980, y: 80, w: 340, h: 300, color: '#42304f' },
  { x: 1360, y: 780, w: 360, h: 320, color: '#312440' },
  { x: 1980, y: 780, w: 340, h: 320, color: '#3b2b49' }
];

export const MISSIONS = [
  {
    id: 'safehouse',
    title: 'A Way In',
    description: 'Reach the safehouse marker in Port Mercy.',
    type: 'reach',
    target: { x: 950, y: 600 },
    reward: 500
  },
  {
    id: 'exchange',
    title: 'The Exchange',
    description: 'Cross the connector and reach the Neon Heights drop.',
    type: 'reach',
    target: { x: 1650, y: 600 },
    reward: 750
  },
  {
    id: 'collectors',
    title: 'Heat on Heights',
    description: 'Eliminate the three collectors in Neon Heights.',
    type: 'eliminate',
    targetCount: 3,
    reward: 1000,
    enemies: [
      { x: 1880, y: 200 },
      { x: 2100, y: 600 },
      { x: 1880, y: 1000 }
    ]
  },
  {
    id: 'return',
    title: 'No Way Back',
    description: 'Return to the Port Mercy safehouse.',
    type: 'reach',
    target: { x: 250, y: 600 },
    reward: 1250
  },
  {
    id: 'boss',
    title: 'The Collector',
    description: 'Eliminate the boss and his guards in Port Mercy.',
    type: 'eliminate',
    targetCount: 3,
    reward: 2000,
    enemies: [
      { x: 580, y: 200, boss: true },
      { x: 580, y: 600 },
      { x: 580, y: 1000 }
    ]
  }
];

const FAMILIES = [
  { id: 'pistol', name: 'Pistol', category: 'Pistols', damage: 24, fireRate: 5, magazine: 12, reloadTime: 1.1, spread: 0.025, recoil: 0.25, range: 700, pellets: 1, automatic: false, speed: 1200 },
  { id: 'heavy-pistol', name: 'Heavy Pistol', category: 'Pistols', damage: 38, fireRate: 3.5, magazine: 8, reloadTime: 1.4, spread: 0.03, recoil: 0.45, range: 750, pellets: 1, automatic: false, speed: 1250 },
  { id: 'smg', name: 'SMG', category: 'Automatic', damage: 14, fireRate: 12, magazine: 30, reloadTime: 1.6, spread: 0.045, recoil: 0.18, range: 550, pellets: 1, automatic: true, speed: 1100 },
  { id: 'machine-pistol', name: 'Machine Pistol', category: 'Automatic', damage: 11, fireRate: 14, magazine: 20, reloadTime: 1.3, spread: 0.06, recoil: 0.16, range: 450, pellets: 1, automatic: true, speed: 1050 },
  { id: 'carbine', name: 'Carbine', category: 'Rifles', damage: 20, fireRate: 8, magazine: 30, reloadTime: 1.7, spread: 0.03, recoil: 0.22, range: 800, pellets: 1, automatic: true, speed: 1400 },
  { id: 'rifle', name: 'Rifle', category: 'Rifles', damage: 32, fireRate: 6, magazine: 25, reloadTime: 2, spread: 0.022, recoil: 0.35, range: 1000, pellets: 1, automatic: true, speed: 1500 },
  { id: 'shotgun', name: 'Shotgun', category: 'Shotguns', damage: 12, fireRate: 1.4, magazine: 6, reloadTime: 2.2, spread: 0.12, recoil: 0.7, range: 420, pellets: 8, automatic: false, speed: 1000 },
  { id: 'sniper', name: 'Sniper', category: 'Precision', damage: 85, fireRate: 0.8, magazine: 5, reloadTime: 2.4, spread: 0.008, recoil: 0.9, range: 1500, pellets: 1, automatic: false, speed: 1800 },
  { id: 'lmg', name: 'LMG', category: 'Automatic', damage: 22, fireRate: 10, magazine: 60, reloadTime: 3.2, spread: 0.05, recoil: 0.3, range: 850, pellets: 1, automatic: true, speed: 1350 },
  { id: 'revolver', name: 'Revolver', category: 'Pistols', damage: 45, fireRate: 2.2, magazine: 6, reloadTime: 2, spread: 0.035, recoil: 0.55, range: 800, pellets: 1, automatic: false, speed: 1300 }
];

export const WEAPONS = FAMILIES.flatMap((family) =>
  Array.from({ length: 50 }, (_, variant) => {
    const tier = Math.floor(variant / 10);
    const step = variant % 10;
    const mark = String(variant + 1).padStart(2, '0');
    const scale = 1 + tier * 0.06 + step * 0.008;
    return {
      id: `${family.id}-${mark}`,
      name: `${family.name} Mk ${mark}`,
      category: family.category,
      damage: Number((family.damage * scale).toFixed(1)),
      fireRate: Number((family.fireRate * (1 + step * 0.01)).toFixed(2)),
      magazine: Math.round(family.magazine * (1 + tier * 0.04)),
      reloadTime: Number((family.reloadTime * (1 - tier * 0.025)).toFixed(2)),
      spread: Number((family.spread * (1 - step * 0.015)).toFixed(4)),
      recoil: Number((family.recoil * (1 + tier * 0.04)).toFixed(2)),
      range: Math.round(family.range * (1 + tier * 0.03)),
      pellets: family.pellets,
      automatic: family.automatic,
      speed: family.speed
    };
  })
);

export const WEAPON_BY_ID = new Map(WEAPONS.map((weapon) => [weapon.id, weapon]));
export const DEFAULT_WEAPON_ID = 'pistol-01';
export const QUICK_WEAPON_IDS = ['pistol-01', 'smg-01', 'carbine-01', 'shotgun-01', 'sniper-01'];
