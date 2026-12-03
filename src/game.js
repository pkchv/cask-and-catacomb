import { createAchievementState, recordAchievementEvent, tickAchievementTimers, getRunAchievementPoints, getHighScore } from './achievements.js?v=26';
import { createAchievementUI } from './ui.js?v=26';
import { SFX } from './audio.js?v=26';
import { createCombat } from './combat.js?v=26';
import {
  WEAPONS, HEADGEAR, SHOES, MAGIC_BONUSES, MAX_ITEM_LEVEL, MAX_CROWN_JEWELS, MAX_BONUS_DEPTH, CROWN_VAULT_FLOORS, isWearingLegendaryCrown, CROWN_MESSAGES, TAVERN_NPC_LINES, hasCollectedSnail, consumeSnailForShrine,
  rollPotionColors, rollScrollQuest, rollDungeonTheme, activeWeapon, dashCooldown, getWeaponStats, goldMultiplier, itemLevel, tierColor, tierName
} from './content.js?v=26';
import { bindInputs } from './input.js?v=26';
import { createRenderer } from './render.js?v=26';
import { buildAllSprites } from './sprites.js?v=26';
import { TILE, FINAL_DEPTH, clamp, dist, pick, rand, randInt } from './util.js?v=26';
import {
  createTavernFloor, generateDungeonFloor, hasLineOfSight, makeEnemy, moveWithCollision, pickEnemyTypeForDepth, resolveWallStuck, isPointOnIce, updateFloorIce
} from './world.js?v=26';

const hasDOM = typeof document !== 'undefined';
const ui = Object.fromEntries([
  'gameCanvas', 'hud', 'touchControls', 'titleOverlay', 'endOverlay',
  'hpText', 'hpBarFill', 'floorBadge', 'floorTitle', 'floorSub',
  'coinText', 'bestText', 'titleBestScore', 'weaponNameHud', 'weaponMeterWrap',
  'weaponMeterFill', 'weaponAmmoText', 'lampPill', 'headPill', 'shoePill', 'crownPill', 'jewelPill', 'sovereignBadge', 'buffBanner', 'buffName',
  'buffFill', 'toastBanner', 'toastTitle', 'toastDesc', 'groundPrompt', 'btnInteract', 'btnAttack',
  'btnMute', 'dashCooldownOverlay', 'endTitle', 'endSubtitle', 'endScore', 'endBest',
  'endDepth', 'endKills', 'endNote', 'btnStartGame', 'btnPlayAgain', 'btn-pause', 'pause-overlay', 'btn-resume', 'pause-title', 'pause-hint', 'shrine-confirm', 'btn-shrine-accept', 'btn-shrine-cancel'
].map(id => [id, hasDOM ? document.getElementById(id) : null]));

const game = {
  achievements: createAchievementState(), mode: 'title', paused: false, setPaused, togglePause, tavernSpeechIdx: 0, time: 0, hitStop: 0, shake: 0,
  maxDepth: 0, escapeMode: false, coins: 0, kills: 0, highScore: getHighScore(),
  toastTimer: 0, horrorFlicker: 0, nextInteraction: 0,
  floors: [], curFloor: null, player: null,
  camX: 0, camY: 0,
  potionColors: rollPotionColors(), scrollQuest: rollScrollQuest(), dungeonTheme: rollDungeonTheme(), snailFloor: randInt(1, FINAL_DEPTH), snailFound: false,
  gravelordRun: Math.random() < 0.25, gravelordFloor: randInt(2, 9),
  gravelordDefeated: false, gravelordAwakened: false, snailConsumed: false, pendingShrine: null,
  crownVaultUnlocked: false, sovereignConquered: false, crownGateToastAt: 0,
  crownTributeLevel: 0,
  floatingTexts: [], particles: [], slashes: [], beams: [], projectiles: [],
  puddles: [], hexes: [], iceBursts: [], vines: [], explosions: [], mines: [], spawners: [], horrorEyes: []
};

const achievementUI = createAchievementUI(game);
game.onAchievementUnlock = () => achievementUI.notify();

const combat = createCombat(game, {
  particles: spawnParticles, floatText, toast, refreshHud, syncMaxHp, gameOver: killer => finishRun(false, killer)
});
const input = bindInputs({
  playing: () => game.mode === 'play' && !game.paused,
  paused: () => game.mode === 'play' && game.paused, togglePause, resume: () => setPaused(false),
  confirming: () => Boolean(game.pendingShrine), cancelConfirmation: cancelShrineConfirmation,
  attack: combat.attack, dash: () => combat.dash(input.movement()), interact, swap: swapWeapon,
  enableSound: () => SFX.init()
});
const renderer = hasDOM ? createRenderer(ui.gameCanvas) : null;

function syncPauseUi() {
  const active = game.mode === 'play';
  const confirming = active && game.paused && Boolean(game.pendingShrine);
  if (ui['pause-title']) ui['pause-title'].textContent = confirming ? 'GRAVELORD ASYLUM' : 'PAUSED';
  ui['pause-hint']?.classList.toggle('hidden', confirming);
  ui['btn-resume']?.classList.toggle('hidden', confirming);
  ui['shrine-confirm']?.classList.toggle('hidden', !confirming);
  ui['btn-pause']?.classList.toggle('hidden', !active);
  ui['btn-pause']?.setAttribute('aria-pressed', String(game.paused));
  ui['pause-overlay']?.classList.toggle('hidden', !active || !game.paused);
  if (ui.touchControls) ui.touchControls.inert = game.paused;
  if (ui.hud) ui.hud.inert = game.paused;
  ui.gameCanvas?.parentElement?.classList.toggle('game-paused', game.paused);
}

function setPaused(next) {
  if (game.mode !== 'play') return;
  const paused = Boolean(next);
  if (!paused && hasDOM && document.hidden) return;
  if (paused === game.paused) return;
  if (paused && !game.pendingShrine) recordAchievementEvent(game, 'pause');
  game.paused = paused;
  if (!paused) game.pendingShrine = null;
  input.reset();
  accumulator = 0;
  previousTime = typeof performance !== 'undefined' ? performance.now() : 0;
  syncPauseUi();
  if (paused) (game.pendingShrine ? ui['btn-shrine-accept'] : ui['btn-resume'])?.focus({ preventScroll: true });
  else if (hasDOM) document.activeElement?.blur();
}

function togglePause() {
  setPaused(!game.paused);
}

function cancelShrineConfirmation() {
  game.pendingShrine = null;
  setPaused(false);
}

function acceptShrineConfirmation() {
  const shrine = game.pendingShrine;
  if (!shrine || shrine !== game.curFloor?.gravelordShrine || shrine.state !== 'idle' || !consumeSnailForShrine(game)) {
    cancelShrineConfirmation();
    return;
  }
  shrine.state = 'awakening';
  shrine.animT = 0;
  game.gravelordAwakened = true;
  game.pendingShrine = null;
  setPaused(false);
  SFX.gravelordChime();
  updatePrompt();
}

const BASE_HP = 12;
const BASE_SPEED = 108;
const PLAYER_RADIUS = 6.2;
const TREASURE_BOUNTY = 5000;
const EQUIPMENT_KINDS = new Set(['weapon', 'gear', 'shoes', 'lamp', 'crown', 'scroll', 'reliquary']);

function createPlayer() {
  return {
    x: 0, y: 0, vx: 0, vy: 0, fx: 1, fy: 0,
    hp: BASE_HP, maxHp: BASE_HP,
    weapons: ['sword', null], activeSlot: 0,
    itemLevels: { sword: 1 },
    atkCd: 0, dashCd: 0, dashTime: 0, dashVx: 0, dashVy: 0,
    poisonGroundT: 0, invuln: 0, stun: 0, freezeTimer: 0, glitchTimer: 0, grabbedBy: null, slowTimer: 0,
    lampLevel: 1, crownLevel: 0, crownJewels: 0, crownShowTimer: 0, headgear: null, shoes: null, poisonTimer: 0, heat: 0, instability: 0,
    coltAmmo: WEAPONS.colt.maxAmmo, reloadTimer: 0,
    buff: null, catOrbAngle: 0, walkAnim: 0, swingAnim: 0
  };
}

function syncMaxHp(p) {
  const prevMax = p.maxHp;
  let bonus = 0;
  if (p.headgear === 'helmet') {
    const hl = itemLevel(p, 'helmet');
    bonus += hl >= 6 ? 4 : hl >= 4 ? 3 : hl >= 2 ? 2 : 1;
  }
  if (p.shoes === 'hazmat') {
    const sl = itemLevel(p, 'hazmat');
    bonus += sl >= 6 ? 2 : sl >= 3 ? 1 : 0;
  }
  if (p.shoes === 'nokia3310') {
    const sl = itemLevel(p, 'nokia3310');
    bonus += sl >= 5 ? 3 : sl >= 3 ? 2 : 1;
  }
  bonus += Math.min(MAX_CROWN_JEWELS,p.crownJewels||0);
  p.maxHp = BASE_HP + bonus;
  if (p.maxHp > prevMax) p.hp += (p.maxHp - prevMax);
  p.hp = Math.min(p.maxHp, p.hp);
}

function spawnParticles(x, y, color, count, speed) {
  const cap = 140;
  if (game.particles.length >= cap) return;
  const actual = Math.min(count, cap - game.particles.length);
  for (let i = 0; i < actual; i++) {
    const angle = rand(0, 2 * Math.PI), velocity = rand(speed * 0.3, speed);
    const life = rand(0.22, 0.55);
    game.particles.push({
      x, y, color, size: randInt(2, 3), life, maxLife: life,
      vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity
    });
  }
}

function floatText(x, y, text, color) {
  if (game.floatingTexts.length >= 28) game.floatingTexts.shift();
  game.floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
}

function toast(title, desc) {
  ui.toastTitle.textContent = title;
  ui.toastDesc.textContent = desc;
  ui.toastBanner.classList.add('show');
  game.toastTimer = 3.2;
}

function positionPlayer(position) {
  game.player.x = game.camX = position.x;
  game.player.y = game.camY = position.y;
  game.player.dashTime = 0;
  game.player.vx = 0;
  game.player.vy = 0;
}

function enterFloor(depth, ascending) {
  if(depth<0||depth>MAX_BONUS_DEPTH)return;
  if(game.curFloor?.vaultMines)game.curFloor.vaultMines=game.mines;
  const from = game.curFloor?.depth;
  const p = game.player;
  if (p.grabbedBy) p.grabbedBy.grabbing = false;
  p.grabbedBy = null;
  p.glitchTimer = 0;
  p.poisonGroundT = 0;
  game.maxDepth = Math.max(game.maxDepth, depth);
  game.floors[depth] ??= depth === 0 ? createTavernFloor() : generateDungeonFloor(depth, p, game.scrollQuest?.targetFloor, game.snailFound ? null : game.snailFloor, game.gravelordRun ? game.gravelordFloor : null);
  const f = game.curFloor = game.floors[depth];
  for (const group of ['projectiles', 'puddles', 'hexes', 'iceBursts', 'vines', 'explosions', 'slashes', 'beams', 'spawners', 'particles', 'floatingTexts', 'horrorEyes']) {
    game[group].length = 0;
  }
  game.mines=f.vaultMines || [];
  game.hitStop = 0;
  game.horrorFlicker = 0;
  game.nextInteraction = game.time + 0.18;
  positionPlayer(ascending && depth===10 && f.crownReturnPos ? f.crownReturnPos : ascending ? f.spawnDown : f.spawnUp);

  recordAchievementEvent(game, 'floorChange', {from, to: depth});

  if (depth === 0 && game.escapeMode) {
    finishRun(true);
    return;
  }
  if (depth === 0) {
    game.tavernSpeechIdx = randInt(0, TAVERN_NPC_LINES.length - 1);
    if (game.maxDepth > 0) {
      if (p.crownLevel > game.crownTributeLevel) {
        const tribute = (p.crownLevel - game.crownTributeLevel) * 150;
        game.crownTributeLevel = p.crownLevel;
        game.coins += tribute;
        SFX.coin();
        floatText(p.x, p.y - 26, 'ROYAL TRIBUTE +' + tribute + 'g!', '#ffd84d');
      }
      const healed = Math.min(4, p.maxHp - p.hp);
      p.hp += healed;
      if (healed > 0) floatText(p.x, p.y - 14, '+' + healed + ' HP', '#59ff88');
      toast('THE TAVERN', 'The barkeep pours a tonic. The Reliquary awaits in the depths.');
    } else toast('THE TAVERN', 'The barkeep offers healing. The trapdoor leads below.');
  } else if (CROWN_VAULT_FLOORS[depth]) {
    toast('FLOOR -'+depth+': '+CROWN_VAULT_FLOORS[depth].name,depth===15?'Defeat the Sovereign Court. Claim the royal fortune.':'Clear the vault to open the royal descent.');
  } else if (game.escapeMode) {
    f.respawnTimer = 2.6;
    toast('THE ASCENT · FLOOR -' + depth, 'Return to the Tavern. The dead follow.');
    SFX.horror();
  } else if (depth === FINAL_DEPTH) {
    toast('THE ASTRAL VAULT', 'Claim the Reliquary, then climb back to the living.');
    SFX.horror();
  } else if (f.stairsOpen) {
    toast('FLOOR -' + depth, 'The stairs down are open.');
  } else {
    toast('FLOOR -' + depth, 'Clear ' + f.initialFoes + ' defenders to unlock the stairs down.');
  }
  refreshHud();
  updatePrompt();
}

function finishRun(victory, killer) {
  if (game.mode !== 'play') return;
  game.mode = victory ? 'victory' : 'gameover';
  game.paused = false;
  game.pendingShrine = null;
  syncPauseUi();
  const vitality = game.player.hp * 50;
  const crownLv = game.player.crownLevel || 0;
  const crownBonus = crownLv ? (crownLv >= MAX_ITEM_LEVEL ? 2500 : crownLv * 350) : 0;
  let scrollBonus = 0;
  if (victory && game.scrollQuest?.found && !game.scrollQuest.delivered) {
    game.scrollQuest.delivered = true;
    scrollBonus = game.scrollQuest.reward;
  }
  if (victory) game.coins += TREASURE_BOUNTY + vitality + crownBonus + scrollBonus;
  if (victory) recordAchievementEvent(game, 'victory');
  recordAchievementEvent(game, 'coinsChange');
  if (victory) SFX.victory();
  else SFX.horror();

  input.reset();
  ui.hud.classList.add('hidden');
  ui.touchControls.classList.add('hidden');
  ui.toastBanner.classList.remove('show');
  ui.groundPrompt.style.display = 'none';
  ui.endTitle.textContent = victory ? 'THE DEBT IS PAID' : 'YOU PERISHED';
  ui.endTitle.style.color = victory ? '#c6ad74' : '#b85d55';
  ui.endSubtitle.textContent = victory
    ? 'You returned to the Tavern with the Clockwork Astral Reliquary!'
    : 'Slain by ' + killer + ' on Floor ' + (game.curFloor.depth === 0 ? '0' : '-' + game.curFloor.depth);
  achievementUI.showEnd();
  ui.endBest.textContent = game.highScore;
  ui.endDepth.textContent = game.maxDepth ? 'FLOOR -' + game.maxDepth : 'TAVERN';
  ui.endKills.textContent = game.kills;
  ui.endNote.textContent = victory
    ? 'Reliquary bounty +' + TREASURE_BOUNTY.toLocaleString('en') + ' coins • Vitality +' + vitality + ' coins' +
      (crownBonus ? ' • Crown bonus +' + crownBonus.toLocaleString('en') + ' coins' : '') +
      (scrollBonus ? ' • ' + game.scrollQuest.itemName + ' +' + scrollBonus.toLocaleString('en') + ' coins' : '')
    : 'Coins carried home only in memory. Achievement points are added to your final score.';
  ui.sovereignBadge?.classList.toggle('hidden',!victory||!game.sovereignConquered);
  ui.endOverlay.classList.remove('hidden');
  ui.btnPlayAgain.focus({ preventScroll: true });
}

function startNewRun() {
  if (game.mode === 'play') return;
  SFX.init();
  input.reset();
  achievementUI.reset();
  Object.assign(game, {
    achievements: createAchievementState(),
    crownVaultUnlocked: false, sovereignConquered: false, crownGateToastAt: 0,
    gravelordRun: Math.random() < 0.25, gravelordFloor: randInt(2, 9), gravelordDefeated: false, gravelordAwakened: false, snailConsumed: false, pendingShrine: null,
    mode: 'play', paused: false, tavernSpeechIdx: randInt(0, TAVERN_NPC_LINES.length - 1), time: 0, hitStop: 0, shake: 0, maxDepth: 0, escapeMode: false,
    coins: 0, kills: 0, crownTributeLevel: 0, potionColors: rollPotionColors(), scrollQuest: rollScrollQuest(), dungeonTheme: rollDungeonTheme(), snailFloor: randInt(1, FINAL_DEPTH), snailFound: false, floors: [], player: createPlayer()
  });
  ui.titleOverlay.classList.add('hidden');
  ui.endOverlay.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  ui.touchControls.classList.remove('hidden');
  if (hasDOM) document.activeElement?.blur();
  syncPauseUi();
  enterFloor(0, false);
}

function findInteraction() {
  const f = game.curFloor, p = game.player;
  let best = null;
  let distance = Infinity;
  function consider(type, point, range, label) {
    if (!point) return;
    const d = dist(p.x, p.y, point.x, point.y);
    if (d < range && d < distance && hasLineOfSight(f, p.x, p.y, point.x, point.y)) {
      best = { type, ref: point, label };
      distance = d;
    }
  }
  const downLabel = f.stairsOpen
    ? (f.depth === 0 ? 'Descend through the trapdoor' : 'Descend to Floor -' + (f.depth + 1))
    : 'Locked. Defeat ' + f.initialFoes + ' defenders';
  consider('down', f.stairsDownPos, 26, downLabel);
  if(f.crownStairs)consider('crownStairs',f.crownStairs,32,isWearingLegendaryCrown(p)?'Descend into the Crown Vaults':'Sealed by royal oath. Wear the Legendary Crown to descend.');
  if(f.royalPortal?.active)consider('royalPortal',f.royalPortal,30,'Return to the Tavern through the Royal Portal');
  consider('up', f.stairsUpPos, 26, f.depth === 1 ? 'Climb up to the Tavern' : 'Climb up to Floor -' + (f.depth - 1));
  for (const pickup of f.pickups) {
    if (!EQUIPMENT_KINDS.has(pickup.kind)) continue;
    let label;
    if (pickup.kind === 'weapon') {
      const w = WEAPONS[pickup.weaponId];
      const owned = p.weapons.includes(pickup.weaponId);
      const lvl = itemLevel(p, pickup.weaponId);
      if (owned) label = lvl < MAX_ITEM_LEVEL ? 'Upgrade to ' + tierName(w.name, lvl + 1) : 'Salvage ' + tierName(w.name, lvl) + ' +35g';
      else label = 'Equip ' + tierName(w.name, lvl);
    } else if (pickup.kind === 'gear') {
      const g = HEADGEAR[pickup.gearId];
      const owned = p.headgear === pickup.gearId;
      const lvl = itemLevel(p, pickup.gearId);
      if (owned) label = lvl < MAX_ITEM_LEVEL ? 'Upgrade to ' + tierName(g.name, lvl + 1) : 'Salvage ' + tierName(g.name, lvl) + ' +35g';
      else label = 'Wear ' + tierName(g.name, lvl);
    } else if (pickup.kind === 'shoes') {
      const s = SHOES[pickup.shoeId];
      const owned = p.shoes === pickup.shoeId;
      const lvl = itemLevel(p, pickup.shoeId);
      if (owned) label = lvl < MAX_ITEM_LEVEL ? 'Upgrade to ' + tierName(s.name, lvl + 1) : 'Salvage ' + tierName(s.name, lvl) + ' +35g';
      else label = 'Wear ' + tierName(s.name, lvl);
    } else if (pickup.kind === 'lamp') {
      label = p.lampLevel < MAX_ITEM_LEVEL ? 'Upgrade to ' + tierName('BRASS LAMP', p.lampLevel + 1) : 'Salvage ' + tierName('BRASS LAMP', p.lampLevel) + ' +35g';
    } else if (pickup.kind === 'crown') {
      label = p.crownLevel < MAX_ITEM_LEVEL
        ? 'Claim ' + tierName('CROWN', p.crownLevel + 1)
        : 'Salvage ' + tierName('CROWN', MAX_ITEM_LEVEL) + ' +150g';
    } else if (pickup.kind === 'scroll') {
      label = 'Take ' + (pickup.name || game.scrollQuest?.itemName || 'Ancient Scroll');
    } else if (pickup.kind === 'reliquary') {
      label = 'Take the Clockwork Astral Reliquary';
    }
    consider('pickup', pickup, 30, label);
  }
  consider('barkeep', f.barkeep, 38, 'Talk to the barkeep');
  if (f.merchant) {
    const mLabel = f.merchant.sold
      ? 'Speak with Vampire Merchant'
      : 'Blood Bargain: Pay ' + f.merchant.offer.cost + ' HP for ' + f.merchant.offer.name;
    consider('merchant', f.merchant, 38, mLabel);
  }
  if (f.scholar && game.scrollQuest) {
    const q = game.scrollQuest;
    const sLabel = q.delivered
      ? 'Speak with the Archivist'
      : q.found
        ? 'Deliver ' + q.itemName + ' (+' + q.reward + 'g)'
        : 'Talk to the Archivist';
    consider('scholar', f.scholar, 38, sLabel);
  }
  if (f.gravelordShrine?.state === 'idle' && hasCollectedSnail(game)) {
    consider('gravelordShrine', f.gravelordShrine, 56, 'Gravelord Asylum — Snail wants to go in. Let him?');
  }
  for (const cat of f.cats) {
    if (cat.petCd <= 0) consider('cat', cat, 26, 'Pet ' + cat.name);
  }
  return best;
}

function updatePrompt() {
  const label = findInteraction()?.label || '';
  if (ui.groundPrompt.textContent === label && ui.groundPrompt.style.display === (label ? 'block' : 'none')) return;
  ui.groundPrompt.textContent = label;
  ui.groundPrompt.style.display = label ? 'block' : 'none';
  ui.btnInteract.style.display = label ? 'grid' : 'none';
  ui.btnInteract.setAttribute('aria-label', label || 'Interact');
}

function petCat(cat) {
  if (cat.petCd > 0) return;
  const p = game.player;
  recordAchievementEvent(game, 'catPet', {cat});
  cat.petCd = 4;
  SFX.catPurr();
  spawnParticles(cat.x, cat.y - 6, '#ff94b8', 8, 50);
  if (p.hp < p.maxHp) {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    floatText(cat.x, cat.y - 14, cat.name + ' purrs! +1 HP', '#ff9ec2');
  } else {
    const luck = randInt(5, 15);
    game.coins += luck;
    floatText(cat.x, cat.y - 14, cat.name + ' purrs! +' + luck + 'g', '#ffd859');
  }
  refreshHud();
}

function swapWeapon() {
  const p = game.player;
  if (!p.weapons[1]) {
    floatText(p.x, p.y - 16, '1 WEAPON ONLY', '#b8a8c9');
    return;
  }
  p.activeSlot = 1 - p.activeSlot;
  SFX.pickup();
  const w = activeWeapon(p);
  floatText(p.x, p.y - 18, tierName(w.name, w.level), tierColor(w.level) || '#ffe38f');
  refreshHud();
}

function upgradeOwnedItem(p, id, def, f, index) {
  const cur = itemLevel(p, id);
  f.pickups.splice(index, 1);
  if (cur >= MAX_ITEM_LEVEL) {
    game.coins += 35;
    SFX.coin();
    floatText(p.x, p.y - 16, 'LEGENDARY +35g', '#ffd452');
    toast(tierName(def.name, cur), 'Already Legendary! Salvaged duplicate for +35 gold.');
    return;
  }
  const next = cur + 1;
  p.itemLevels[id] = next;
  recordAchievementEvent(game, 'upgrade', {id});
  syncMaxHp(p);
  if (id === 'colt') p.coltAmmo = getWeaponStats(p, 'colt').maxAmmo;
  const upgradedName = tierName(def.name, next);
  const color = tierColor(next) || '#ffd859';
  SFX.unlock();
  spawnParticles(p.x, p.y, color, 16, 100);
  floatText(p.x, p.y - 18, upgradedName + '!', color);
  toast(upgradedName, def.upgrades[next - 2]);
}

function usePickup(pickup) {
  const f = game.curFloor, p = game.player;
  const index = f.pickups.indexOf(pickup);
  if (pickup.kind === 'weapon') {
    const w = WEAPONS[pickup.weaponId];
    if (p.weapons.includes(pickup.weaponId)) {
      upgradeOwnedItem(p, pickup.weaponId, w, f, index);
    } else {
      if (!p.weapons[1]) {
        p.weapons[1] = pickup.weaponId;
        p.activeSlot = 1;
        f.pickups.splice(index, 1);
      } else {
        const previous = p.weapons[p.activeSlot];
        p.weapons[p.activeSlot] = pickup.weaponId;
        pickup.weaponId = previous;
        if (previous === 'flame') p.heat = 0;
        if (previous === 'laser') p.instability = 0;
        if (previous === 'colt') {
          p.coltAmmo = getWeaponStats(p, 'colt').maxAmmo;
          p.reloadTimer = 0;
        }
      }
      if (w.id === 'colt') p.coltAmmo = getWeaponStats(p, 'colt').maxAmmo;
      SFX.pickup();
      recordAchievementEvent(game, 'equip', {kind:'weapon'});
      const lvl = itemLevel(p, w.id);
      toast('EQUIPPED: ' + tierName(w.name, lvl), w.desc);
    }
  } else if (pickup.kind === 'gear') {
    const gear = HEADGEAR[pickup.gearId];
    if (p.headgear === gear.id) {
      upgradeOwnedItem(p, gear.id, gear, f, index);
    } else {
      const prev = p.headgear;
      p.headgear = gear.id;
      recordAchievementEvent(game, 'equip', {kind:'gear'});
      syncMaxHp(p);
      if (prev) pickup.gearId = prev;
      else f.pickups.splice(index, 1);
      SFX.pickup();
      const lvl = itemLevel(p, gear.id);
      toast('WORE: ' + tierName(gear.name, lvl), gear.desc);
    }
  } else if (pickup.kind === 'shoes') {
    const shoe = SHOES[pickup.shoeId];
    if (p.shoes === shoe.id) {
      upgradeOwnedItem(p, shoe.id, shoe, f, index);
    } else {
      const prev = p.shoes;
      p.shoes = shoe.id;
      recordAchievementEvent(game, 'equip', {kind:'shoes'});
      syncMaxHp(p);
      if (shoe.id === 'hazmat') {
        p.poisonTimer = 0;
        p.freezeTimer = 0;
      }
      if (prev) pickup.shoeId = prev;
      else f.pickups.splice(index, 1);
      SFX.pickup();
      const lvl = itemLevel(p, shoe.id);
      toast('WORE: ' + tierName(shoe.name, lvl), shoe.desc);
    }
  } else if (pickup.kind === 'lamp') {
    f.pickups.splice(index, 1);
    if (p.lampLevel >= MAX_ITEM_LEVEL) {
      game.coins += 35;
      SFX.coin();
      floatText(p.x, p.y - 16, 'LEGENDARY +35g', '#ffd452');
      toast('LEGENDARY BRASS LAMP', 'Already Legendary! Salvaged spare lamp for +35 gold.');
    } else {
      p.lampLevel++;
      recordAchievementEvent(game, 'upgrade', {id:'lamp'});
      const lampTitle = tierName('BRASS LAMP', p.lampLevel);
      const color = tierColor(p.lampLevel) || '#ffd859';
      SFX.unlock();
      spawnParticles(p.x, p.y, color, 14, 95);
      floatText(p.x, p.y - 18, lampTitle + '!', color);
      toast(lampTitle, 'A wider glow against the abyss.');
    }
  } else if (pickup.kind === 'crown') {
    f.pickups.splice(index, 1);
    if (p.crownLevel >= MAX_ITEM_LEVEL) {
      game.coins += 150;
      SFX.coin();
      floatText(p.x, p.y - 16, 'LEGENDARY +150g', '#ffd452');
      toast('LEGENDARY CROWN', 'Already Legendary! Salvaged spare boss crown for +150 gold.');
    } else {
      p.crownLevel++;
      recordAchievementEvent(game, 'upgrade', {id:'crown'});
      const title = tierName('CROWN', p.crownLevel);
      const color = tierColor(p.crownLevel) || '#ffd84d';
      if (p.crownLevel < MAX_ITEM_LEVEL) p.crownShowTimer = 4.5;
      else p.crownShowTimer = 0;
      SFX.unlock();
      spawnParticles(p.x, p.y, color, 18, 110);
      floatText(p.x, p.y - 18, title + '!', color);
      toast(title, CROWN_MESSAGES[p.crownLevel - 1]);
    }
  } else if (pickup.kind === 'scroll') {
    f.pickups.splice(index, 1);
    if (game.scrollQuest) game.scrollQuest.found = true;
    SFX.unlock();
    spawnParticles(p.x, p.y, '#6be8ff', 18, 110);
    floatText(p.x, p.y - 18, 'FOUND RELIC!', '#6be8ff');
    const q = game.scrollQuest;
    toast((q?.itemName || pickup.name || 'Ancient Scroll').toUpperCase(),
      q ? 'Bring this back to the Archivist in the Tavern for ' + q.reward + ' coins!' : 'An ancient relic from the catacomb.');
    game.toastTimer = 4.5;
  } else if (pickup.kind === 'reliquary') {
    f.pickups.splice(index, 1);
    game.escapeMode = true;
    game.shake = 10;
    f.respawnTimer = 2.6;
    SFX.unlock();
    SFX.horror();
    spawnParticles(p.x, p.y, '#ffd452', 32, 160);
    spawnParticles(p.x, p.y, '#48f5ff', 24, 140);
    toast('THE RELIQUARY IS YOURS', 'Climb back to the Tavern. Every floor lies between you and daylight.');
  }
  refreshHud();
  updatePrompt();
}

function interact() {
  if (game.time < game.nextInteraction) return;
  const interaction = findInteraction();
  if (!interaction) return;
  const f = game.curFloor, p = game.player;
  if (['barkeep','merchant','scholar'].includes(interaction.type)) recordAchievementEvent(game, 'npcTalk');
  if (interaction.type === 'down') {
    if (!f.stairsOpen) {
      SFX.hit();
      toast('GRATE LOCKED!', 'Defeat ' + f.initialFoes + ' remaining defenders to descend.');
      return;
    }
    SFX.stairs();
    enterFloor(f.depth + 1, false);
  } else if (interaction.type === 'crownStairs') {
    if(!isWearingLegendaryCrown(p)) {
      if(game.time>=game.crownGateToastAt){game.crownGateToastAt=game.time+1.6;toast('SEALED BY ROYAL OATH','Sealed by royal oath. Wear the Legendary Crown to descend.');floatText(p.x,p.y-20,'LEGENDARY CROWN REQUIRED','#ffe38a');}
      return;
    }
    const first=!game.crownVaultUnlocked;game.crownVaultUnlocked=true;SFX.royalChord();enterFloor(11,false);
    if(first)toast('THE CROWN VAULTS OPEN!','FLOOR -11: '+CROWN_VAULT_FLOORS[11].name);
  } else if (interaction.type === 'royalPortal') {
    game.sovereignConquered=true;SFX.royalChord();enterFloor(0,false);
  } else if (interaction.type === 'up') {
    SFX.stairs();
    enterFloor(f.depth - 1, true);
  } else if (interaction.type === 'gravelordShrine') {
    if (!hasCollectedSnail(game) || interaction.ref.state !== 'idle') return;
    game.pendingShrine = interaction.ref;
    setPaused(true);
  } else if (interaction.type === 'barkeep') {
    SFX.pickup();
    const rumor = f.barkeep.rumor || 'The Reliquary waits where the dead keep their finest secrets.';
    if (p.hp < p.maxHp) {
      p.hp = p.maxHp;
      floatText(p.x, p.y - 16, 'FULL HP!', '#52ff88');
      toast('BARKEEP', '"Drink up. ' + rumor + '"');
    } else {
      toast('BARKEEP', '"' + rumor + '"');
    }
    game.toastTimer = 4.8;
    refreshHud();
  } else if (interaction.type === 'merchant') {
    const m = f.merchant;
    if (m.sold) {
      SFX.pickup();
      toast('VAMPIRE MERCHANT', '"Our pact is sealed, mortal. Spend that blood well."');
      return;
    }
    const offer = m.offer;
    if (p.hp <= offer.cost) {
      SFX.hit();
      toast('NOT ENOUGH BLOOD', 'You need more than ' + offer.cost + ' HP to survive this pact.');
      return;
    }
    p.hp -= offer.cost;
    m.sold = true;
    SFX.hurt();
    floatText(p.x, p.y - 16, '-' + offer.cost + ' HP', '#ff3d5c');
    spawnParticles(p.x, p.y, '#b81d38', 14, 95);
    if (offer.kind === 'elixir') {
      applyMagicBonus();
    } else {
      const traded = { kind: offer.kind, x: p.x, y: p.y + 10, bob: 0 };
      if (offer.kind === 'weapon') traded.weaponId = offer.id;
      if (offer.kind === 'gear') traded.gearId = offer.id;
      if (offer.kind === 'shoes') traded.shoeId = offer.id;
      f.pickups.push(traded);
      usePickup(traded);
    }
    refreshHud();
    updatePrompt();
  } else if (interaction.type === 'scholar') {
    const q = game.scrollQuest;
    if (!q || q.delivered) {
      SFX.pickup();
      toast('ARCHIVIST', '"Ah, the ' + (q?.itemName || 'tome') + '! Fascinating margins. Safe travels below."');
      game.toastTimer = 4.2;
    } else if (q.found) {
      q.delivered = true;
      game.coins += q.reward;
      SFX.victory();
      spawnParticles(p.x, p.y, '#ffd84d', 24, 130);
      floatText(p.x, p.y - 20, '+' + q.reward + 'g!', '#ffd84d');
      toast('ARCHIVIST REWARD: +' + q.reward + ' COINS', '"You actually found the ' + q.itemName + '! Take every coin I promised!"');
      game.toastTimer = 4.8;
      refreshHud();
      updatePrompt();
    } else {
      SFX.pickup();
      const need = q.itemName || 'the ancient tome';
      const pay = (q.reward ?? 0) + ' coins';
      const line = TAVERN_NPC_LINES[game.tavernSpeechIdx] || TAVERN_NPC_LINES[0];
      const speech = line(need, pay);
      toast('ARCHIVIST', '"' + speech + '"');
      game.toastTimer = Math.max(5.2, speech.length / 22);
    }
    if (game.gravelordRun) {
      ui.toastDesc.textContent += "\nHmm, I'm feelin' snaily today...";
      game.toastTimer += 1.8;
    }
  } else if (interaction.type === 'cat') {
    petCat(interaction.ref);
    updatePrompt();
  } else if (interaction.type === 'pickup') usePickup(interaction.ref);
}

function applyMagicBonus(bonusId = null) {
  const bonus = (bonusId && MAGIC_BONUSES.find(b => b.id === bonusId)) || pick(MAGIC_BONUSES);
  const p = game.player;
  recordAchievementEvent(game, 'elixirDrink', {hadActiveBuff: Boolean(p.buff?.timer > 0)});
  const color = game.potionColors?.[bonus.id]?.body || bonus.color;

  if (bonus.instant) {
    const before = p.hp;
    if (bonus.healFull) p.hp = p.maxHp;
    else p.hp = Math.min(p.maxHp, p.hp + (bonus.heal || 2));
    const healed = Math.ceil(p.hp - before);
    SFX.pickup();
    spawnParticles(p.x, p.y, color, 16, 110);
    floatText(p.x, p.y - 16, healed > 0 ? '+' + healed + ' HP' : 'FULL HP!', '#59ff88');
    toast(bonus.name, bonus.desc);
    refreshHud();
    return;
  }

  const durMult = p.headgear === 'hat' && itemLevel(p, 'hat') >= 4 ? 1.35 : 1;
  const dur = bonus.dur * durMult;
  p.buff = { ...bonus, dur, timer: dur };
  if (bonus.id === 'phase' && p.grabbedBy) {
    recordAchievementEvent(game, 'bearhugEscape');
    p.grabbedBy.grabbing = false;
    p.grabbedBy = null;
  }
  if (bonus.horror) {
    SFX.horror();
    game.horrorFlicker = 0.8;
  } else SFX.pickup();
  toast(bonus.name, bonus.desc);
  spawnParticles(p.x, p.y, color, 18, 120);
  refreshHud();
}

function updatePlayer(dt) {
  const f = game.curFloor, p = game.player;
  if (resolveWallStuck(f, p, PLAYER_RADIUS)) {
    p.vx = 0;
    p.vy = 0;
    p.dashTime = 0;
  }
  p.atkCd = Math.max(0, p.atkCd - dt);
  p.dashCd = Math.max(0, p.dashCd - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.freezeTimer = Math.max(0, p.freezeTimer - dt);
  p.glitchTimer = Math.max(0, (p.glitchTimer || 0) - dt);
  p.slowTimer = Math.max(0, p.slowTimer - dt);
  if (p.poisonTimer > 0) {
    p.poisonTimer = Math.max(0, p.poisonTimer - dt);
    if (Math.random() < 0.1) spawnParticles(p.x, p.y - 2, '#6eff54', 1, 22);
    if (p.poisonTimer === 0 && p.shoes !== 'hazmat') {
      floatText(p.x, p.y - 22, 'POISON -1', '#6eff54');
      combat.damagePlayer(1, 'Toxic Sludge Poison', true);
      if (game.mode !== 'play') return;
    }
  }
  p.swingAnim = Math.max(0, p.swingAnim - dt);
  p.crownShowTimer = Math.max(0, p.crownShowTimer - dt);
  p.heat = Math.max(0, p.heat - dt * 24);
  p.instability = Math.max(0, p.instability - dt * 28);

  if (p.reloadTimer > 0) {
    p.reloadTimer = Math.max(0, p.reloadTimer - dt);
    if (p.reloadTimer === 0) {
      const maxAmmo = getWeaponStats(p, 'colt').maxAmmo;
      p.coltAmmo = maxAmmo;
      SFX.reload();
      floatText(p.x, p.y - 16, 'LOADED ' + p.coltAmmo + '/' + maxAmmo, WEAPONS.colt.color);
    }
  }
  if (p.buff) {
    p.buff.timer -= dt;
    if (p.buff.id === 'catward') {
      p.catOrbAngle += dt * 4.4;
      const x = p.x + Math.cos(p.catOrbAngle) * 28, y = p.y + Math.sin(p.catOrbAngle) * 28;
      for (const e of [...f.enemies]) {
        if (e.hp > 0 && e.hurtFlash <= 0 && dist(x, y, e.x, e.y) < 16 &&
            hasLineOfSight(f, p.x, p.y, e.x, e.y)) combat.damageEnemy(e, 2.5, (e.x - p.x) * 2, (e.y - p.y) * 2, false, 0, false, true, 'other', null);
      }
    }
    if (p.buff.timer <= 0) {
      p.buff = null;
      refreshHud();
    }
  }

  input.consumeDash();
  const rawMove = input.movement();
  const drunk = p.buff?.id === 'drunk';
  const x = drunk ? -rawMove.x : rawMove.x;
  const y = drunk ? -rawMove.y : rawMove.y;
  const moving = Math.hypot(x, y) > 0.08;
  if (moving && p.dashTime <= 0 && p.stun <= 0 && p.freezeTimer <= 0) {
    p.fx = x;
    p.fy = y;
  }
  if (p.freezeTimer <= 0 && input.attacking() && activeWeapon(p).level >= MAX_ITEM_LEVEL) combat.attack();
  if (game.mode !== 'play') return;

  const rollerLv = p.shoes === 'rollers' ? itemLevel(p, 'rollers') : 0;
  const onIce = p.shoes !== 'hazmat' && rollerLv < 5 && isPointOnIce(f, p.x, p.y);
  const hasRollers = p.shoes === 'rollers';
  if (p.freezeTimer > 0 || p.grabbedBy) {
    p.vx = 0;
    p.vy = 0;
    p.dashTime = 0;
  } else if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.vx = p.dashVx;
    p.vy = p.dashVy;
    moveWithCollision(f, p, p.dashVx * dt, p.dashVy * dt, PLAYER_RADIUS);
    if (Math.random() < 0.55) {
      const trailColor = p.shoes === 'jordans' ? (Math.random() < 0.5 ? '#ff3b4f' : '#ffffff') : '#6be8ff';
      spawnParticles(p.x, p.y, trailColor, 1, 24);
    }
  } else if (p.stun <= 0) {
    let speed = BASE_SPEED;
    if (p.headgear === 'hood') {
      const hl = itemLevel(p, 'hood');
      speed *= hl >= 6 ? 1.26 : hl >= 3 ? 1.18 : 1.14;
    }
    if (p.crownLevel >= MAX_ITEM_LEVEL) speed *= 2.0;
    if (p.shoes === 'hazmat') {
      const sl = itemLevel(p, 'hazmat');
      if (sl >= 4) speed *= 1.12;
      else if (sl >= 2) speed *= 1.06;
    }
    if (p.shoes === 'jordans') {
      const sl = itemLevel(p, 'jordans');
      speed *= sl >= 6 ? 1.20 : sl >= 5 ? 1.15 : 1.08;
    }
    if (p.shoes === 'rollers') {
      speed *= rollerLv >= 6 ? 2.2 : rollerLv >= 5 ? 2.0 : rollerLv >= 3 ? 1.85 : 1.65;
    }
    const activeWpn = activeWeapon(p);
    if (activeWpn.moveBonus) speed *= activeWpn.moveBonus;
    if (p.buff?.id === 'fast') speed *= 1.55;
    if (p.buff?.id === 'slow') speed *= 0.52;
    if (p.buff?.id === 'phase') speed *= 1.3;
    if (p.slowTimer > 0) speed *= 0.58;
    if (p.poisonTimer > 0) speed *= 0.6;

    const targetVx = moving ? x * speed : 0;
    const targetVy = moving ? y * speed : 0;
    if (onIce || hasRollers) {
      const gripRate = onIce ? 2.4 : (rollerLv >= 2 ? 8.5 : 5.8);
      const decayBase = onIce ? 0.955 : (rollerLv >= 2 ? 0.85 : 0.89);
      if (moving) {
        const grip = Math.min(1, dt * gripRate);
        p.vx += (targetVx - p.vx) * grip;
        p.vy += (targetVy - p.vy) * grip;
      } else {
        const slideDecay = Math.pow(decayBase, dt * 60);
        p.vx *= slideDecay;
        p.vy *= slideDecay;
        if (Math.hypot(p.vx, p.vy) < 4) p.vx = p.vy = 0;
      }
      const curSpeed = Math.hypot(p.vx, p.vy);
      if (curSpeed > 4) {
        p.walkAnim += dt * curSpeed / 12;
        const prevX = p.x, prevY = p.y;
        const wantDx = p.vx * dt, wantDy = p.vy * dt;
        moveWithCollision(f, p, wantDx, wantDy, PLAYER_RADIUS);
        if (Math.abs(wantDx) > 0.01 && Math.abs((p.x - prevX) - wantDx) > 0.05) p.vx = 0;
        if (Math.abs(wantDy) > 0.01 && Math.abs((p.y - prevY) - wantDy) > 0.05) p.vy = 0;
      }
    } else if (moving) {
      p.vx = targetVx;
      p.vy = targetVy;
      p.walkAnim += dt * speed / 12;
      moveWithCollision(f, p, p.vx * dt, p.vy * dt, PLAYER_RADIUS);
    } else {
      p.vx = 0;
      p.vy = 0;
    }
  }

  if (resolveWallStuck(f, p, PLAYER_RADIUS)) {
    p.vx = 0;
    p.vy = 0;
    p.dashTime = 0;
  }

  game.camX += (p.x - game.camX) * Math.min(1, dt * 10);
  game.camY += (p.y - game.camY) * Math.min(1, dt * 10);
  if(f.royalPortal?.active&&dist(p.x,p.y,f.royalPortal.x,f.royalPortal.y)<16) {
    game.sovereignConquered=true;SFX.royalChord();enterFloor(0,false);
  }
}

function updateAmbience(dt) {
  const f = game.curFloor, p = game.player;
  if (f.depth > 0) {
    f.respawnTimer -= dt * (game.escapeMode ? 1.85 : 1);
    const cap = f.depth>=11 ? 32 : game.escapeMode ? 16 : 12;
    if (f.respawnTimer <= 0 && f.enemies.length + game.spawners.length < cap) {
      f.respawnTimer = game.escapeMode ? rand(3.5, 5.5) : Math.max(5.5, 11 - f.depth * 0.45);
      const candidates = f.spawnTiles.filter(point => {
        const d = dist(p.x, p.y, point.x, point.y);
        if(f.depth>=11) {
          const room=f.rooms.find(r=>point.x/TILE>=r.x&&point.x/TILE<r.x+r.w&&point.y/TILE>=r.y&&point.y/TILE<r.y+r.h);
          if(room&&[...f.enemies,...game.spawners].filter(e=>e.hp!==0&&e.x/TILE>=room.x&&e.x/TILE<room.x+room.w&&e.y/TILE>=room.y&&e.y/TILE<room.y+room.h).length>=8)return false;
        }
        return d > TILE * 4.5 && d < TILE * 15;
      });
      if (candidates.length) {
        game.spawners.push({ ...pick(candidates), t: 1.5, type: pickEnemyTypeForDepth(f.depth) });
      }
    }
  }
  for (let i = game.spawners.length - 1; i >= 0; i--) {
    const spawner = game.spawners[i];
    if (Math.random() < 0.35) spawnParticles(spawner.x, spawner.y, '#9c42ff', 1, 30);
    spawner.t -= dt;
    if (spawner.t <= 0) {
      f.enemies.push(makeEnemy(spawner.type, spawner, f.depth, f.depth>=11 && Math.random()<CROWN_VAULT_FLOORS[f.depth].wardenChance));
      spawnParticles(spawner.x, spawner.y, '#c56bff', 12, 85);
      game.spawners.splice(i, 1);
    }
  }

  if (f.depth >= 3 || p.buff?.id === 'eclipse' || game.escapeMode) {
    if (game.horrorEyes.length < 4 && Math.random() < dt * (game.escapeMode ? 0.35 : 0.14)) {
      const angle = rand(0, Math.PI * 2), distance = rand(95, 145);
      game.horrorEyes.push({
        x: p.x + Math.cos(angle) * distance, y: p.y + Math.sin(angle) * distance,
        life: rand(2.2, 4.5), color: Math.random() < 0.5 ? '#ff3b4f' : '#ffe866'
      });
    }
    if (f.depth >= 4 && Math.random() < dt * 0.055) game.horrorFlicker = rand(0.25, 0.55);
  }

  for (const cat of f.cats) {
    cat.petCd -= dt;
    cat.moveT -= dt;
    if (cat.moveT <= 0) {
      cat.moveT = rand(1.2, 3);
      const speed = Math.random() < 0.45 ? 0 : 24;
      const angle = rand(0, 2 * Math.PI);
      cat.vx = Math.cos(angle) * speed;
      cat.vy = Math.sin(angle) * speed;
    }
    moveWithCollision(f, cat, cat.vx * dt, cat.vy * dt, 6);
    if (cat.petCd <= 0 && dist(p.x, p.y, cat.x, cat.y) < 16 &&
        hasLineOfSight(f, p.x, p.y, cat.x, cat.y)) petCat(cat);
  }
}

function updatePickups(dt) {
  const f = game.curFloor, p = game.player;
  const hatMagnet = p.headgear === 'hat' ? (itemLevel(p, 'hat') >= 4 ? 115 : 72) : 48;
  const magnet = hatMagnet + (p.buff?.id === 'catward' ? 40 : 0);
  for (let i = f.pickups.length - 1; i >= 0; i--) {
    const item = f.pickups[i];
    item.bob = (item.bob || 0) + dt * 4;
    if (item.arcT !== undefined) item.arcT = Math.min(item.arcDuration, item.arcT + dt);
    if (item.vx || item.vy) {
      const decay = Math.pow(0.88, dt * 60);
      moveWithCollision(f, item, item.vx * dt, item.vy * dt, 4);
      item.vx *= decay;
      item.vy *= decay;
      if (Math.abs(item.vx) < 0.1) item.vx = 0;
      if (Math.abs(item.vy) < 0.1) item.vy = 0;
    }

    const d = dist(p.x, p.y, item.x, item.y);
    if(item.kind==='crownJewel') {
      if(d<15&&hasLineOfSight(f,p.x,p.y,item.x,item.y)) {
        f.pickups.splice(i,1);
        if((p.crownJewels||0)>=MAX_CROWN_JEWELS) {game.coins+=500;SFX.diamond();floatText(p.x,p.y-20,'MAX JEWELS! +500g','#b8f4ff');}
        else {
          p.crownJewels=(p.crownJewels||0)+1;recordAchievementEvent(game,'crownJewel');syncMaxHp(p);SFX.royalChord();
          spawnParticles(p.x,p.y,'#ff85a2',10,95);spawnParticles(p.x,p.y,'#ffe38a',8,80);
          floatText(p.x,p.y-20,'CROWN JEWEL! +1 MAX HP, +1 ATK ('+p.crownJewels+'/10)','#ff85a2');
        }
        refreshHud();
      }
      continue;
    }
    if (item.kind === 'snail') {
      if (d < 13 && hasLineOfSight(f, p.x, p.y, item.x, item.y)) {
        game.snailFound = true;
        recordAchievementEvent(game, 'snailCollect');
        game.coins += 100;
        SFX.unlock();
        spawnParticles(item.x, item.y, '#9cff6b', 14, 85);
        floatText(item.x, item.y - 12, 'YOU FOUND THE SNAIL! +100g', '#9cff6b');
        toast('YOU FOUND THE SNAIL!', '+100 coins!');
        f.pickups.splice(i, 1);
        refreshHud();
      }
      continue;
    }
    if (d >= magnet || !hasLineOfSight(f, p.x, p.y, item.x, item.y)) continue;
    if (item.kind === 'coin' || item.kind === 'gem' || item.kind === 'diamond') {
      if (d < 13) {
        const gained = item.kind === 'diamond' ? item.val : Math.max(1, Math.round(item.val * goldMultiplier(p)));
        game.coins += gained;
        if (item.kind === 'diamond') {
          if (item.sprite === 'item_diamond') {
            SFX.diamond();
            spawnParticles(item.x, item.y, '#b8f4ff', 10, 95);
            spawnParticles(item.x, item.y, '#ffffff', 4, 65);
            floatText(item.x, item.y - 12, '+' + gained + 'g', '#b8f4ff');
          } else {
            SFX.unlock();
            spawnParticles(item.x, item.y, '#7ef2ff', 14, 95);
            floatText(item.x, item.y - 12, 'DIAMOND +' + gained + '!', '#7ef2ff');
          }
        } else {
          SFX.coin();
          floatText(item.x, item.y - 8, '+' + gained, '#ffd452');
        }
        f.pickups.splice(i, 1);
        refreshHud();
      } else {
        const pull = Math.min(190 * dt, d) / d;
        moveWithCollision(f, item, (p.x - item.x) * pull, (p.y - item.y) * pull, 4);
      }
    } else if (item.kind === 'heart' && d < 16 && p.hp < p.maxHp) {
      const healing = Math.min(3, p.maxHp - p.hp);
      p.hp += healing;
      SFX.pickup();
      floatText(p.x, p.y - 14, '+' + healing + ' HP', '#59ff88');
      f.pickups.splice(i, 1);
      refreshHud();
    } else if (item.kind === 'vial' && d < 15) {
      f.pickups.splice(i, 1);
      applyMagicBonus(item.bonusId);
    }
  }
}

function updateEffects(dt) {
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.92;
    particle.vy *= 0.92;
  }
  for (const item of game.floatingTexts) item.y -= 24 * dt;
  for (const name of ['particles', 'floatingTexts', 'slashes', 'beams', 'explosions', 'iceBursts', 'horrorEyes']) {
    game[name] = game[name].filter(item => (item.life -= dt) > 0);
  }
  const p = game.player;
  game.horrorEyes = game.horrorEyes.filter(eye => dist(p.x, p.y, eye.x, eye.y) >= 58);
}

const MAX_SKULL_SVG = '<svg class="skull-flame-svg" viewBox="0 0 32 32" aria-hidden="true">' +
  '<path fill="#ff4d1a" d="M16 1c3 5 9 7 9 14 0 5-4 9-9 9s-9-4-9-9c0-5 4-8 6-11 0 3 2 4 3 4 0-3 0-5 0-7z"/>' +
  '<path fill="#ffbe2e" d="M16 5c2 4 6 6 6 11 0 4-3 7-6 7s-6-3-6-7c0-4 3-6 4-8 0 2 1 3 2 3 0-2 0-4 0-6z"/>' +
  '<path fill="#fff4d6" d="M10 15c0-3.5 2.7-6 6-6s6 2.5 6 6c0 2.3-1.2 4-2.5 4.8V23h-7v-3.2C11.2 19 10 17.3 10 15z"/>' +
  '<rect fill="#14090d" x="12" y="14" width="2.8" height="2.8" rx="0.6"/>' +
  '<rect fill="#14090d" x="17.2" y="14" width="2.8" height="2.8" rx="0.6"/>' +
  '<rect fill="#14090d" x="15.2" y="17.5" width="1.6" height="1.8"/>' +
  '<rect fill="#14090d" x="13.5" y="21" width="1.2" height="2"/><rect fill="#14090d" x="15.4" y="21" width="1.2" height="2"/><rect fill="#14090d" x="17.3" y="21" width="1.2" height="2"/>' +
  '</svg><span class="auto-tag">AUTO</span>';

function refreshHud() {
  const f = game.curFloor, p = game.player;
  ui.hpText.textContent = Math.ceil(p.hp) + '/' + p.maxHp;
  ui.hpBarFill.style.width = (p.hp / p.maxHp * 100) + '%';
  if (game.achievements && game.achievements.lastCoins !== game.coins) {
    game.achievements.lastCoins = game.coins; recordAchievementEvent(game, 'coinsChange');
  }
  ui.coinText.textContent = game.coins;
  ui.bestText.textContent = Math.max(game.highScore, game.coins + getRunAchievementPoints(game));

  ui.floorBadge.classList.toggle('escape-pulse', game.escapeMode);
  ui.floorTitle.textContent = f.depth === 0 ? 'TAVERN (0)' : (game.escapeMode ? 'ESCAPE -' : 'FLOOR -') + f.depth;
  if (CROWN_VAULT_FLOORS[f.depth]) ui.floorSub.textContent=CROWN_VAULT_FLOORS[f.depth].name;
  else if (game.escapeMode) ui.floorSub.textContent = 'RETURN TO THE TAVERN';
  else if (f.depth === 0) ui.floorSub.textContent = 'SANCTUARY';
  else if (f.depth === FINAL_DEPTH) ui.floorSub.textContent = 'CLAIM THE RELIQUARY';
  else ui.floorSub.textContent = f.stairsOpen ? 'STAIRS UNSEALED' : 'WARDENS LEFT · ' + f.initialFoes;

  const w = activeWeapon(p);
  ui.weaponNameHud.textContent = tierName(w.name, w.level);
  ui.weaponNameHud.style.color = tierColor(w.level);
  const isMaxWeapon = w.level >= MAX_ITEM_LEVEL;
  ui.weaponNameHud.parentElement?.classList.toggle('max-overdrive', isMaxWeapon);
  if (ui.btnAttack) {
    const wasMax = ui.btnAttack.classList.contains('max-overdrive');
    if (isMaxWeapon !== wasMax) {
      ui.btnAttack.classList.toggle('max-overdrive', isMaxWeapon);
      if (isMaxWeapon) ui.btnAttack.innerHTML = MAX_SKULL_SVG;
      else ui.btnAttack.textContent = 'STRIKE';
    }
  }

  ui.lampPill.textContent = tierName('LAMP', p.lampLevel);
  ui.lampPill.style.color = tierColor(p.lampLevel);

  const hLvl = p.headgear ? itemLevel(p, p.headgear) : 1;
  ui.headPill.textContent = p.headgear ? tierName(HEADGEAR[p.headgear].name.split(' ').at(-1), hLvl) : 'NO HAT';
  ui.headPill.style.color = p.headgear ? tierColor(hLvl) : '';

  const sLvl = p.shoes ? itemLevel(p, p.shoes) : 1;
  ui.shoePill.textContent = p.shoes ? tierName(SHOES[p.shoes].short, sLvl) : 'NO SHOES';
  ui.shoePill.style.color = p.shoes ? tierColor(sLvl) : '';
  if (ui.crownPill) {
    if (p.crownLevel > 0) {
      ui.crownPill.style.display = '';
      ui.crownPill.textContent = tierName('CROWN', p.crownLevel);
      ui.crownPill.style.color = tierColor(p.crownLevel) || '#ffd84d';
    } else {
      ui.crownPill.style.display = 'none';
    }
  }
  if(ui.jewelPill) {
    ui.jewelPill.style.display=p.crownJewels>0?'':'none';ui.jewelPill.textContent='♦ '+(p.crownJewels||0)+'/10';
    const label='Crown Jewels: +'+(p.crownJewels||0)+' Max HP, +'+(p.crownJewels||0)+' Attack';
    ui.jewelPill.title=label;ui.jewelPill.setAttribute('aria-label',label);
  }
  ui.buffBanner.style.display = p.buff ? 'flex' : 'none';
  if (p.buff) ui.buffName.textContent = p.buff.name;
  updateMeters();
}

function updateMeters() {
  const p = game.player, w = activeWeapon(p);
  const cool = clamp(p.dashCd / dashCooldown(p), 0, 1);
  ui.dashCooldownOverlay.style.transform = 'scaleY(' + cool + ')';
  const flame = w.id === 'flame', laser = w.id === 'laser';
  ui.weaponMeterWrap.style.display = flame || laser ? 'block' : 'none';
  ui.weaponAmmoText.style.display = w.id === 'colt' ? 'inline' : 'none';
  if (flame || laser) {
    const meter = flame ? p.heat : p.instability;
    ui.weaponMeterFill.style.width = meter + '%';
    ui.weaponMeterFill.style.background = meter > 72 ? (flame ? '#ff293b' : '#ff3bff') : w.color;
  } else if (w.id === 'colt') {
    const ammo = p.reloadTimer > 0 ? 'RLD' : p.coltAmmo + '/' + w.maxAmmo;
    if (ammo !== ui.weaponAmmoText.textContent) ui.weaponAmmoText.textContent = ammo;
  }
  if (p.buff) ui.buffFill.style.width = clamp(p.buff.timer / p.buff.dur * 100, 0, 100) + '%';
}

function update(dt) {
  if (game.paused) return;
  game.time += dt;
  if (game.mode !== 'play') return;
  if (game.hitStop > 0) {
    tickAchievementTimers(game, dt);
    game.hitStop -= dt;
    return;
  }
  if (game.toastTimer > 0 && (game.toastTimer -= dt) <= 0) ui.toastBanner.classList.remove('show');
  game.shake = Math.max(0, game.shake - dt * 24);
  game.horrorFlicker = Math.max(0, game.horrorFlicker - dt);

  updatePlayer(dt);
  tickAchievementTimers(game, dt);
  if (game.mode !== 'play') return;
  updateAmbience(dt);
  combat.updateGravelord(dt);
  combat.updateEnemies(dt);
  if (game.mode !== 'play') return;
  combat.updateProjectiles(dt);
  if (game.mode !== 'play') return;
  combat.updateHexes(dt);
  if (game.mode !== 'play') return;
  combat.updateMines(dt);
  if (game.mode !== 'play') return;
  combat.updateVines(dt);
  combat.updateBlightTiles(dt);
  combat.updateEmberVents(dt);
  if (game.mode !== 'play') return;

  const p = game.player;
  game.puddles = game.puddles.filter(puddle => (puddle.life -= dt) > 0);
  updateFloorIce(game.curFloor, dt);
  for (const puddle of game.puddles) {
    if (p.buff?.id !== 'phase' && p.shoes !== 'hazmat' && p.dashTime <= 0 &&
        dist(p.x, p.y, puddle.x, puddle.y) < puddle.r + 4 &&
        hasLineOfSight(game.curFloor, p.x, p.y, puddle.x, puddle.y)) {
      if (p.poisonTimer <= 0) {
        p.poisonTimer = 4;
        floatText(p.x, p.y - 24, 'POISONED!', '#6eff54');
        combat.damagePlayer(1, 'Toxic Sludge Poison', true);
        if (game.mode !== 'play') return;
      }
    }
  }
  updatePickups(dt);
  updatePrompt();
  updateEffects(dt);
  updateMeters();
}

ui.btnStartGame?.addEventListener('click', startNewRun);
ui.btnPlayAgain?.addEventListener('click', startNewRun);
ui.btnMute?.addEventListener('click', event => {
  SFX.init();
  SFX.muted = !SFX.muted;
  ui.btnMute.textContent = SFX.muted ? 'SFX OFF' : 'SFX ON';
  ui.btnMute.setAttribute('aria-pressed', String(!SFX.muted));
  if (event.detail > 0) ui.btnMute.blur();
});

if (hasDOM) {
  buildAllSprites();
  ui.titleBestScore.textContent = game.highScore + ' POINTS';
  game.player = createPlayer();
  game.curFloor = game.floors[0] = createTavernFloor();
  positionPlayer(game.curFloor.spawnUp);
}

const STEP = 1 / 60;
let previousTime = 0;
let accumulator = 0;
function frame(timestamp) {
  const hidden = hasDOM && document.hidden;
  if (!game.paused && !hidden) {
    if (previousTime) accumulator += clamp((timestamp - previousTime) / 1000, 0, 0.05);
    previousTime = timestamp;
    while (accumulator >= STEP) {
      update(STEP);
      accumulator -= STEP;
    }
    renderer?.draw(game);
  } else {
    previousTime = timestamp;
    accumulator = 0;
  }
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frame);
}
if (hasDOM) {
  const stop = event => event.stopPropagation();
  ui['btn-pause']?.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    togglePause();
  });
  // Keyboard/assistive clicks have no preceding pointerdown.
  ui['btn-pause']?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    if (event.detail === 0) togglePause();
  });
  ui['btn-shrine-accept']?.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation(); acceptShrineConfirmation();
  });
  ui['btn-shrine-cancel']?.addEventListener('click', event => {
    event.preventDefault(); event.stopPropagation(); cancelShrineConfirmation();
  });
  ui['btn-resume']?.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    setPaused(false);
  });
  ui['pause-overlay']?.addEventListener('pointerdown', stop);
  ui['pause-overlay']?.addEventListener('click', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'play') setPaused(true);
    previousTime = 0;
    accumulator = 0;
  });
}
if (typeof window !== 'undefined') window.addEventListener('blur', () => {
  if (game.mode === 'play') setPaused(true);
});
if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frame);
