import { BUILDINGS, CITIES, DEFAULT_WEAPON_ID, MISSIONS, QUICK_WEAPON_IDS, WEAPONS, WEAPON_BY_ID, WORLD } from './data.js';
import { getDamageAtDistance, getSpread, isPositionBlocked } from './mechanics.js';

const canvas = document.querySelector('#game-canvas');
const context = canvas.getContext('2d');
const menu = document.querySelector('#menu');
const startButton = document.querySelector('#start-button');
const arsenal = document.querySelector('#arsenal');
const closeArsenalButton = document.querySelector('#close-arsenal');
const weaponSearch = document.querySelector('#weapon-search');
const weaponCount = document.querySelector('#weapon-count');
const weaponList = document.querySelector('#weapon-list');
const toast = document.querySelector('#toast');
const cityLabel = document.querySelector('#city-label');
const missionTitle = document.querySelector('#mission-title');
const missionObjective = document.querySelector('#mission-objective');
const healthLabel = document.querySelector('#health-label');
const healthFill = document.querySelector('#health-fill');
const cashLabel = document.querySelector('#cash-label');
const weaponLabel = document.querySelector('#weapon-label');
const ammoLabel = document.querySelector('#ammo-label');

const view = { width: window.innerWidth, height: window.innerHeight, dpr: 1 };
const input = { keys: new Set(), mouseX: view.width / 2, mouseY: view.height / 2, down: false, pressed: false };
let toastTimeout;
let state = createInitialState();

function createInitialState() {
  return {
    mode: 'menu',
    time: 0,
    player: { x: 250, y: 600, radius: 16, health: 100, angle: 0 },
    camera: { x: 0, y: 0 },
    currentWeaponId: DEFAULT_WEAPON_ID,
    runtimes: new Map(),
    missionIndex: 0,
    missionKills: 0,
    cash: 0,
    enemies: [],
    bullets: [],
    particles: [],
    moving: false,
    damageFlash: 0
  };
}

function resize() {
  view.width = window.innerWidth;
  view.height = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(view.width * view.dpr);
  canvas.height = Math.floor(view.height * view.dpr);
  canvas.style.width = `${view.width}px`;
  canvas.style.height = `${view.height}px`;
  context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  updateCamera();
}

function getWeapon() {
  return WEAPON_BY_ID.get(state.currentWeaponId);
}

function getRuntime(id = state.currentWeaponId) {
  if (!state.runtimes.has(id)) {
    const weapon = WEAPON_BY_ID.get(id);
    state.runtimes.set(id, {
      ammo: weapon.magazine,
      reloading: false,
      reloadEnd: 0,
      lastShot: -Infinity,
      recoil: 0
    });
  }
  return state.runtimes.get(id);
}

function showToast(message, duration = 2) {
  clearTimeout(toastTimeout);
  toast.textContent = message;
  toast.classList.remove('hidden');
  toastTimeout = setTimeout(() => toast.classList.add('hidden'), duration * 1000);
}

function getCityName() {
  if (state.player.x < 1100) {
    return CITIES[0].name;
  }
  if (state.player.x > 1300) {
    return CITIES[1].name;
  }
  return 'The Connector';
}

function updateHUD() {
  const mission = MISSIONS[state.missionIndex];
  const weapon = getWeapon();
  const runtime = getRuntime();
  cityLabel.textContent = getCityName();
  missionTitle.textContent = mission ? `Mission ${state.missionIndex + 1}/${MISSIONS.length} · ${mission.title}` : 'Story complete';
  if (!mission) {
    missionObjective.textContent = 'Extraction reached.';
  } else if (mission.type === 'eliminate') {
    missionObjective.textContent = `${mission.description} ${Math.min(state.missionKills, mission.targetCount)}/${mission.targetCount}`;
  } else {
    missionObjective.textContent = mission.description;
  }
  healthLabel.textContent = `${Math.ceil(state.player.health)} HP`;
  healthFill.style.width = `${state.player.health}%`;
  healthFill.style.background = state.player.health < 35 ? '#ff7b7b' : '#72d6a0';
  cashLabel.textContent = `$${state.cash}`;
  weaponLabel.textContent = `${weapon.name} · ${weapon.category}`;
  ammoLabel.textContent = runtime.reloading ? 'Reloading…' : `${runtime.ammo} / ∞`;
}

function startMission(index) {
  state.missionIndex = index;
  state.missionKills = 0;
  state.enemies = [];
  state.bullets = [];
  const mission = MISSIONS[index];
  if (mission.enemies) {
    state.enemies = mission.enemies.map((enemy, id) => ({
      id,
      x: enemy.x,
      y: enemy.y,
      radius: enemy.boss ? 22 : 16,
      health: enemy.boss ? 180 : 70,
      maxHealth: enemy.boss ? 180 : 70,
      speed: enemy.boss ? 105 : 85,
      boss: Boolean(enemy.boss),
      alive: true,
      lastShot: state.time + Math.random() * 0.5,
      missionId: mission.id
    }));
  }
  showToast(`Mission ${index + 1}: ${mission.title}`, 3);
  updateHUD();
}

function resetGame() {
  state = createInitialState();
  state.mode = 'playing';
  input.keys.clear();
  input.down = false;
  input.pressed = false;
  menu.classList.add('hidden');
  arsenal.classList.add('hidden');
  updateCamera();
  startMission(0);
}

function endGame(title, message) {
  state.mode = 'ended';
  input.down = false;
  input.keys.clear();
  menu.querySelector('h1').textContent = title;
  menu.querySelector('.muted').textContent = message;
  startButton.textContent = 'Play again';
  menu.classList.remove('hidden');
}

function completeMission() {
  const mission = MISSIONS[state.missionIndex];
  state.cash += mission.reward;
  state.player.health = Math.min(100, state.player.health + 25);
  if (state.missionIndex + 1 >= MISSIONS.length) {
    endGame('Story complete', `You finished all five missions and earned $${state.cash}. Try another weapon loadout or replay for a cleaner run.`);
    return;
  }
  showToast(`Mission complete · +$${mission.reward}`, 3);
  startMission(state.missionIndex + 1);
}

function updateMission() {
  const mission = MISSIONS[state.missionIndex];
  if (!mission) {
    return;
  }
  if (mission.type === 'reach') {
    const distance = Math.hypot(state.player.x - mission.target.x, state.player.y - mission.target.y);
    if (distance < 50) {
      completeMission();
    }
  } else if (state.missionKills >= mission.targetCount) {
    completeMission();
  }
}

function openArsenal() {
  if (state.mode !== 'playing') {
    return;
  }
  state.mode = 'arsenal';
  input.down = false;
  input.keys.clear();
  weaponSearch.value = '';
  renderWeaponList('');
  arsenal.classList.remove('hidden');
  weaponSearch.focus();
}

function closeArsenal() {
  if (state.mode !== 'arsenal') {
    return;
  }
  arsenal.classList.add('hidden');
  state.mode = 'playing';
}

function renderWeaponList(filter) {
  const query = filter.trim().toLowerCase();
  const filtered = WEAPONS.filter((weapon) => `${weapon.name} ${weapon.category}`.toLowerCase().includes(query));
  weaponCount.textContent = `${filtered.length} of 500 weapons`;
  weaponList.replaceChildren();
  for (const weapon of filtered) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'weapon-option';
    const name = document.createElement('strong');
    name.textContent = weapon.name;
    const stats = document.createElement('small');
    stats.textContent = `${weapon.category} · ${weapon.damage} dmg · ${weapon.fireRate}/s · ${weapon.magazine} rounds`;
    button.append(name, stats);
    button.addEventListener('click', () => equipWeapon(weapon.id));
    weaponList.append(button);
  }
}

function equipWeapon(id) {
  if (!WEAPON_BY_ID.has(id)) {
    return;
  }
  state.currentWeaponId = id;
  getRuntime(id);
  closeArsenal();
  showToast(WEAPON_BY_ID.get(id).name);
  updateHUD();
}

function startReload() {
  if (state.mode !== 'playing') {
    return;
  }
  const weapon = getWeapon();
  const runtime = getRuntime();
  if (runtime.reloading || runtime.ammo >= weapon.magazine) {
    return;
  }
  runtime.reloading = true;
  runtime.reloadEnd = state.time + weapon.reloadTime;
  updateHUD();
}

function shoot() {
  const weapon = getWeapon();
  const runtime = getRuntime();
  if (runtime.reloading) {
    return;
  }
  if (runtime.ammo <= 0) {
    startReload();
    return;
  }
  if (state.time - runtime.lastShot < 1 / weapon.fireRate) {
    return;
  }
  runtime.ammo -= 1;
  runtime.lastShot = state.time;
  runtime.recoil = Math.min(1.5, runtime.recoil + weapon.recoil * 0.12);
  const spread = getSpread(weapon, state.moving, runtime.recoil);
  for (let pellet = 0; pellet < weapon.pellets; pellet += 1) {
    const angle = state.player.angle + (Math.random() - 0.5) * spread * 2;
    const speed = weapon.speed * (0.92 + Math.random() * 0.16);
    state.bullets.push({
      x: state.player.x + Math.cos(angle) * 22,
      y: state.player.y + Math.sin(angle) * 22,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      owner: 'player',
      weapon,
      damage: weapon.damage,
      traveled: 0,
      range: weapon.range
    });
  }
  state.particles.push({
    x: state.player.x + Math.cos(state.player.angle) * 28,
    y: state.player.y + Math.sin(state.player.angle) * 28,
    vx: 0,
    vy: 0,
    life: 0.07,
    maxLife: 0.07,
    color: '#ffd18a',
    size: 10
  });
  if (runtime.ammo === 0) {
    startReload();
  }
}

function moveEntity(entity, dx, dy, radius) {
  const nextX = Math.max(radius, Math.min(WORLD.width - radius, entity.x + dx));
  if (!isPositionBlocked(nextX, entity.y, radius, BUILDINGS)) {
    entity.x = nextX;
  }
  const nextY = Math.max(radius, Math.min(WORLD.height - radius, entity.y + dy));
  if (!isPositionBlocked(entity.x, nextY, radius, BUILDINGS)) {
    entity.y = nextY;
  }
}

function hasLineOfSight(x1, y1, x2, y2) {
  const distance = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.ceil(distance / 24);
  for (let step = 1; step < steps; step += 1) {
    const progress = step / steps;
    const x = x1 + (x2 - x1) * progress;
    const y = y1 + (y2 - y1) * progress;
    if (isPositionBlocked(x, y, 1, BUILDINGS)) {
      return false;
    }
  }
  return true;
}

function updatePlayer(dt) {
  const horizontal = Number(input.keys.has('KeyD')) - Number(input.keys.has('KeyA'));
  const vertical = Number(input.keys.has('KeyS')) - Number(input.keys.has('KeyW'));
  state.moving = horizontal !== 0 || vertical !== 0;
  if (state.moving) {
    const length = Math.hypot(horizontal, vertical);
    const speed = 220 * (input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') ? 1.35 : 1);
    moveEntity(state.player, (horizontal / length) * speed * dt, (vertical / length) * speed * dt, state.player.radius);
  }
  const aimX = input.mouseX + state.camera.x;
  const aimY = input.mouseY + state.camera.y;
  state.player.angle = Math.atan2(aimY - state.player.y, aimX - state.player.x);
  for (const [id, runtime] of state.runtimes) {
    const weapon = WEAPON_BY_ID.get(id);
    if (runtime.reloading && state.time >= runtime.reloadEnd) {
      runtime.ammo = weapon.magazine;
      runtime.reloading = false;
    }
    runtime.recoil = Math.max(0, runtime.recoil - dt * 0.9);
  }
  const weapon = getWeapon();
  if (input.down && (weapon.automatic || input.pressed)) {
    shoot();
  }
  input.pressed = false;
}

function updateEnemies(dt) {
  for (const enemy of state.enemies) {
    if (!enemy.alive) {
      continue;
    }
    const dx = state.player.x - enemy.x;
    const dy = state.player.y - enemy.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 700) {
      continue;
    }
    if (distance > 240) {
      moveEntity(enemy, (dx / distance) * enemy.speed * dt, (dy / distance) * enemy.speed * dt, enemy.radius);
    }
    const cooldown = enemy.boss ? 0.65 : 1.1;
    if (distance < 600 && state.time - enemy.lastShot > cooldown && hasLineOfSight(enemy.x, enemy.y, state.player.x, state.player.y)) {
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.16;
      const speed = 650;
      state.bullets.push({
        x: enemy.x + Math.cos(angle) * 20,
        y: enemy.y + Math.sin(angle) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        owner: 'enemy',
        damage: enemy.boss ? 14 : 9,
        traveled: 0,
        range: 800
      });
      enemy.lastShot = state.time;
    }
  }
}

function updateBullets(dt) {
  const remaining = [];
  for (const bullet of state.bullets) {
    let remove = false;
    const speed = Math.hypot(bullet.vx, bullet.vy);
    const totalDistance = speed * dt;
    const steps = Math.max(1, Math.ceil(totalDistance / 10));
    const stepTime = dt / steps;
    const stepDistance = totalDistance / steps;
    for (let step = 0; step < steps; step += 1) {
      bullet.x += bullet.vx * stepTime;
      bullet.y += bullet.vy * stepTime;
      bullet.traveled += stepDistance;
      if (bullet.x < 0 || bullet.y < 0 || bullet.x > WORLD.width || bullet.y > WORLD.height || isPositionBlocked(bullet.x, bullet.y, 2, BUILDINGS) || bullet.traveled >= bullet.range) {
        remove = true;
        break;
      }
      if (bullet.owner === 'player') {
        for (const enemy of state.enemies) {
          if (!enemy.alive || Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y) > enemy.radius + 4) {
            continue;
          }
          enemy.health -= getDamageAtDistance(bullet.weapon, bullet.traveled);
          state.particles.push({ x: bullet.x, y: bullet.y, vx: 0, vy: 0, life: 0.15, maxLife: 0.15, color: '#ff9b9b', size: 5 });
          if (enemy.health <= 0) {
            enemy.alive = false;
            state.cash += 100;
            if (enemy.missionId === MISSIONS[state.missionIndex]?.id) {
              state.missionKills += 1;
            }
          }
          remove = true;
          break;
        }
      } else if (Math.hypot(bullet.x - state.player.x, bullet.y - state.player.y) <= state.player.radius + 4) {
        state.player.health = Math.max(0, state.player.health - bullet.damage);
        state.damageFlash = 0.25;
        remove = true;
        break;
      }
      if (remove) {
        break;
      }
    }
    if (!remove) {
      remaining.push(bullet);
    }
  }
  state.bullets = remaining;
  if (state.player.health <= 0) {
    endGame('Game over', 'You were defeated. Use buildings as cover, reload behind them, and try a different weapon.');
  }
}

function updateParticles(dt) {
  for (const particle of state.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
}

function updateCamera() {
  state.camera.x = Math.max(0, Math.min(Math.max(0, WORLD.width - view.width), state.player.x - view.width / 2));
  state.camera.y = Math.max(0, Math.min(Math.max(0, WORLD.height - view.height), state.player.y - view.height / 2));
}

function update(dt) {
  state.time += dt;
  state.damageFlash = Math.max(0, state.damageFlash - dt);
  updatePlayer(dt);
  updateEnemies(dt);
  updateBullets(dt);
  if (state.mode !== 'playing') {
    return;
  }
  updateMission();
  updateParticles(dt);
  updateCamera();
  updateHUD();
}

function drawWorld() {
  context.fillStyle = '#0b1116';
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  for (const city of CITIES) {
    context.fillStyle = city.color;
    context.fillRect(city.startX, 0, city.endX - city.startX, WORLD.height);
    context.fillStyle = city.accent;
    context.font = '800 28px system-ui';
    context.fillText(city.name.toUpperCase(), city.startX + 40, 460);
  }
  context.fillStyle = '#20262c';
  context.fillRect(0, 500, WORLD.width, 200);
  context.fillRect(500, 0, 160, WORLD.height);
  context.fillRect(1800, 0, 160, WORLD.height);
  context.fillStyle = '#2b3036';
  context.fillRect(1100, 500, 200, 200);
  context.strokeStyle = '#d8c58a66';
  context.lineWidth = 3;
  context.setLineDash([30, 24]);
  context.beginPath();
  context.moveTo(0, 600);
  context.lineTo(WORLD.width, 600);
  context.moveTo(580, 0);
  context.lineTo(580, WORLD.height);
  context.moveTo(1880, 0);
  context.lineTo(1880, WORLD.height);
  context.stroke();
  context.setLineDash([]);
  context.fillStyle = '#f0b35a';
  context.font = '800 16px system-ui';
  context.textAlign = 'center';
  context.fillText('THE CONNECTOR', 1200, 480);
  context.textAlign = 'start';
  for (const building of BUILDINGS) {
    context.fillStyle = building.color;
    context.fillRect(building.x, building.y, building.w, building.h);
    context.strokeStyle = '#ffffff24';
    context.lineWidth = 2;
    context.strokeRect(building.x, building.y, building.w, building.h);
    context.fillStyle = '#ffffff12';
    for (let x = building.x + 20; x < building.x + building.w - 20; x += 42) {
      for (let y = building.y + 20; y < building.y + building.h - 20; y += 42) {
        context.fillRect(x, y, 18, 10);
      }
    }
  }
  context.strokeStyle = '#ffffff18';
  context.lineWidth = 4;
  context.strokeRect(2, 2, WORLD.width - 4, WORLD.height - 4);
}

function drawMissionMarker() {
  const mission = MISSIONS[state.missionIndex];
  if (!mission || mission.type !== 'reach') {
    return;
  }
  const pulse = 28 + Math.sin(state.time * 4) * 7;
  context.strokeStyle = '#f0b35a';
  context.fillStyle = '#f0b35a22';
  context.lineWidth = 4;
  context.beginPath();
  context.arc(mission.target.x, mission.target.y, pulse, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = '#f0b35a';
  context.font = '800 14px system-ui';
  context.textAlign = 'center';
  context.fillText('OBJECTIVE', mission.target.x, mission.target.y - pulse - 12);
  context.textAlign = 'start';
}

function drawEnemies() {
  for (const enemy of state.enemies) {
    if (!enemy.alive) {
      continue;
    }
    context.fillStyle = enemy.boss ? '#ff5c5c' : '#d95c6a';
    context.beginPath();
    context.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#fff8';
    context.lineWidth = 2;
    context.stroke();
    if (enemy.boss || enemy.health < enemy.maxHealth) {
      context.fillStyle = '#080b0f';
      context.fillRect(enemy.x - 20, enemy.y - enemy.radius - 14, 40, 5);
      context.fillStyle = '#ff7b7b';
      context.fillRect(enemy.x - 20, enemy.y - enemy.radius - 14, 40 * Math.max(0, enemy.health / enemy.maxHealth), 5);
    }
  }
}

function drawPlayer() {
  context.save();
  context.translate(state.player.x, state.player.y);
  context.rotate(state.player.angle);
  context.fillStyle = '#f4f1ea';
  context.beginPath();
  context.arc(0, 0, state.player.radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#f0b35a';
  context.beginPath();
  context.moveTo(24, 0);
  context.lineTo(8, -7);
  context.lineTo(8, 7);
  context.closePath();
  context.fill();
  context.restore();
}

function drawBullets() {
  context.lineWidth = 2;
  for (const bullet of state.bullets) {
    context.strokeStyle = bullet.owner === 'player' ? '#ffe0ad' : '#ff7b7b';
    context.beginPath();
    context.moveTo(bullet.x - bullet.vx * 0.02, bullet.y - bullet.vy * 0.02);
    context.lineTo(bullet.x, bullet.y);
    context.stroke();
  }
}

function drawParticles() {
  for (const particle of state.particles) {
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
  }
  context.globalAlpha = 1;
}

function drawCrosshair() {
  if (state.mode !== 'playing') {
    return;
  }
  const runtime = getRuntime();
  const radius = 8 + runtime.recoil * 6;
  context.strokeStyle = '#ffffff';
  context.lineWidth = 1.5;
  context.beginPath();
  context.arc(input.mouseX, input.mouseY, radius, 0, Math.PI * 2);
  context.moveTo(input.mouseX - radius - 6, input.mouseY);
  context.lineTo(input.mouseX - radius + 2, input.mouseY);
  context.moveTo(input.mouseX + radius - 2, input.mouseY);
  context.lineTo(input.mouseX + radius + 6, input.mouseY);
  context.moveTo(input.mouseX, input.mouseY - radius - 6);
  context.lineTo(input.mouseX, input.mouseY - radius + 2);
  context.moveTo(input.mouseX, input.mouseY + radius - 2);
  context.lineTo(input.mouseX, input.mouseY + radius + 6);
  context.stroke();
}

function render() {
  context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  context.fillStyle = '#080b0f';
  context.fillRect(0, 0, view.width, view.height);
  context.save();
  context.translate(-state.camera.x, -state.camera.y);
  drawWorld();
  drawMissionMarker();
  drawParticles();
  drawEnemies();
  drawBullets();
  drawPlayer();
  context.restore();
  drawCrosshair();
  if (state.damageFlash > 0) {
    context.fillStyle = `rgba(255, 60, 60, ${state.damageFlash * 0.45})`;
    context.fillRect(0, 0, view.width, view.height);
  }
}

window.addEventListener('resize', resize);
window.addEventListener('blur', () => {
  input.keys.clear();
  input.down = false;
});
window.addEventListener('keyup', (event) => input.keys.delete(event.code));
window.addEventListener('keydown', (event) => {
  if (event.code === 'Tab' && (state.mode === 'playing' || state.mode === 'arsenal')) {
    event.preventDefault();
    if (state.mode === 'playing') {
      openArsenal();
    } else {
      closeArsenal();
    }
    return;
  }
  if (event.code === 'Escape' && state.mode === 'arsenal') {
    closeArsenal();
    return;
  }
  if (state.mode !== 'playing' || event.repeat) {
    return;
  }
  input.keys.add(event.code);
  if (event.code === 'KeyR') {
    startReload();
  }
  const quickIndex = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(event.code);
  if (quickIndex >= 0) {
    equipWeapon(QUICK_WEAPON_IDS[quickIndex]);
  }
});
window.addEventListener('mouseup', (event) => {
  if (event.button === 0) {
    input.down = false;
    input.pressed = false;
  }
});
canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = event.clientX - rect.left;
  input.mouseY = event.clientY - rect.top;
});
canvas.addEventListener('mousedown', (event) => {
  if (event.button === 0 && state.mode === 'playing') {
    input.down = true;
    input.pressed = true;
  }
});
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
startButton.addEventListener('click', resetGame);
closeArsenalButton.addEventListener('click', closeArsenal);
weaponSearch.addEventListener('input', (event) => renderWeaponList(event.target.value));

let lastTime = performance.now();
function frame(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.033);
  lastTime = timestamp;
  if (state.mode === 'playing') {
    update(dt);
  }
  render();
  requestAnimationFrame(frame);
}

resize();
updateHUD();
requestAnimationFrame(frame);
