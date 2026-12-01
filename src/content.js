export const MAX_ITEM_LEVEL = 4;

export const ITEM_TIERS = [
  { prefix: '', color: '' },
  { prefix: 'MYSTIC', color: '#7aefff' },
  { prefix: 'SUPER', color: '#df8aff' },
  { prefix: 'LEGENDARY', color: '#ffd84d' }
];

export function tierName(name, level = 1) {
  const idx = Math.max(0, Math.min(ITEM_TIERS.length - 1, level - 1));
  const prefix = ITEM_TIERS[idx].prefix;
  return prefix ? prefix + ' ' + name : name;
}

export function tierColor(level = 1) {
  const idx = Math.max(0, Math.min(ITEM_TIERS.length - 1, level - 1));
  return ITEM_TIERS[idx].color;
}

export const WEAPONS = {
  sword: {
    id: 'sword', name: 'IRON SWORD', type: 'melee',
    dmg: 3.5, range: 36, arc: 1.85, cooldown: 0.28, knock: 145,
    color: '#e6edf5', sprite: 'wpn_sword', desc: 'Reliable wide steel slash.',
    upgrades: ['Mystic: 15% faster swings.', 'Super: +8 reach and wider cleave arc.', 'Legendary: +1.5 damage and +12% crit chance.']
  },
  icehammer: {
    id: 'icehammer', name: 'ICE HAMMER', type: 'melee', minFloor: 2,
    dmg: 9, range: 42, arc: 1.95, cooldown: 0.58, knock: 205, breaksShield: true,
    freeze: 10, freezeRange: 64, iceDuration: 20, iceRadius: 56,
    color: '#7ef2ff', sprite: 'wpn_icehammer', sound: 'iceHammer',
    desc: 'Crushing glacial slam. Freezes nearby foes for 10s and creates an ice rink for 20s.',
    upgrades: ['Mystic: +4s freeze duration and +14 freeze range.', 'Super: +16 ice rink radius and +10s rink duration.', 'Legendary: 16% faster slams and +2 damage.']
  },
  mudmud: {
    id: 'mudmud', name: 'MUD MUD SAHUR', type: 'melee', minFloor: 1,
    dmg: 7.5, range: 40, arc: 1.9, cooldown: 0.39, knock: 180, mudSlow: 10, mudSlowFactor: 0.5,
    color: '#a8764c', sprite: 'wpn_mudmud', sound: 'hammer',
    desc: 'Heavy earthen club. Surviving foes slow to 50% speed for 10s (does not stack).',
    upgrades: ['Mystic: +2 damage and heavier knockback.', 'Super: Slow deepens to 35% speed for 14s.', 'Legendary: 18% faster swings and +10% move speed while drawn.']
  },
  vampire: {
    id: 'vampire', name: 'VAMPIRE BLADE', type: 'melee', minFloor: 3,
    dmg: 4.5, range: 40, arc: 1.95, cooldown: 0.27, knock: 125, lifesteal: 1,
    color: '#e63956', sprite: 'wpn_vampire', sound: 'sword',
    desc: 'Crimson serrated blade. Restores 1 HP on every hit.',
    upgrades: ['Mystic: Restores 2 HP per hit.', 'Super: +12% move speed and 15% faster dash recovery.', 'Legendary: +1.5 damage and +15% crit chance.']
  },
  katana: {
    id: 'katana', name: 'KATANA', type: 'melee',
    dmg: 3.5, range: 40, arc: 2.15, cooldown: 0.14, knock: 100, crit: 0.35, dashStep: 11,
    color: '#c2f0ff', sprite: 'wpn_katana', desc: 'Lightning-fast crescent cut with a dash step.',
    upgrades: ['Mystic: 18% faster swings.', 'Super: +14% movement speed while drawn.', 'Legendary: +1 damage and longer dash-step.']
  },
  flame: {
    id: 'flame', name: 'FLAME SWORD', type: 'melee',
    dmg: 5.5, range: 39, arc: 1.95, cooldown: 0.26, knock: 135, burn: 60,
    heatPerSwing: 26, color: '#ff8829', sprite: 'wpn_flame',
    desc: 'Ignites foes for 60s with rapid burn and always lights the dark. Rapid swings overheat!',
    upgrades: ['Mystic: Better heat control (-7 heat per swing).', 'Super: +35 lamp radius and +1 damage.', 'Legendary: +15% dash speed and +4 overheat nova damage.']
  },
  ghostraffe: {
    id: 'ghostraffe', name: 'GHOSTRAFFE', type: 'melee', minFloor: 2, rare: true,
    dmg: 3.5, range: 120, arc: 0.65, cooldown: 0.51, knock: 130, phasing: true,
    color: '#e8d882', sprite: 'wpn_ghostraffe', sound: 'ghostraffe',
    desc: 'Rare spectral giraffe neck (3x katana reach) that chomps straight through walls.',
    upgrades: ['Mystic: +30 extra reach (150px through walls).', 'Super: 18% faster chomp and +15% crit chance.', 'Legendary: +2 damage and +15% dash speed.']
  },
  crossbow: {
    id: 'crossbow', name: 'REPEATER', type: 'ranged', minFloor: 2,
    dmg: 3.5, speed: 395, cooldown: 0.7, pierce: 1, bounces: 0,
    shots: 3, spread: 0.17, projectile: 'bolt', sound: 'crossbow',
    color: '#d9c28e', sprite: 'wpn_crossbow',
    desc: 'Three iron bolts fan across a room. Each shot needs a moment to wind.',
    upgrades: ['Mystic: 18% faster winding between volleys.', 'Super: Fires 4 bolts per volley.', 'Legendary: Bolts pierce +1 foe and deal +1 damage.']
  },
  frost: {
    id: 'frost', name: 'RIME STAFF', type: 'ranged', minFloor: 3,
    dmg: 3, speed: 255, cooldown: 0.52, pierce: 2, bounces: 0,
    slow: 2.5, projectile: 'frost', sound: 'frost',
    color: '#9bbfc8', sprite: 'wpn_frost',
    desc: 'Piercing shards slow enemies for two and a half seconds.',
    upgrades: ['Mystic: Slow lasts 4.5s and +1 pierce.', 'Super: 18% faster casts and swifter shards.', 'Legendary: Fires twin frost shards per cast.']
  },
  bow: {
    id: 'bow', name: 'MAGIC ARROW', type: 'ranged',
    dmg: 3.5, speed: 340, cooldown: 0.36, pierce: 2, bounces: 1,
    color: '#5cf2ff', sprite: 'wpn_bow', sound: 'arrow', projectile: 'arrow',
    desc: 'Piercing arcane arrows ricochet off walls.',
    upgrades: ['Mystic: Arrows ricochet twice off walls.', 'Super: 18% faster draw and +10% move speed while drawn.', 'Legendary: +1 pierce and +1.5 damage.']
  },
  colt: {
    id: 'colt', name: 'STEAM COLT', type: 'gun',
    dmg: 6, speed: 440, cooldown: 0.26, maxAmmo: 6, reloadTime: 1.05, recoil: 6.5, sparkChance: 0.25,
    color: '#ffd65c', sprite: 'wpn_colt',
    desc: 'Six-shot brass revolver with heavy kick and wild sparks.',
    upgrades: ['Mystic: 8-shot cylinder and 25% faster reload.', 'Super: 65% wild spark chance and half recoil.', 'Legendary: +2 damage and piercing rounds.']
  },
  laser: {
    id: 'laser', name: 'STRAY LASER', type: 'laser', rare: true,
    dmg: 8.5, range: 215, cooldown: 0.22, instabilityPerShot: 24,
    color: '#3bf7ff', sprite: 'wpn_laser',
    desc: 'Piercing plasma beam. Keep an eye on its instability!',
    upgrades: ['Mystic: Stabilized core (-6 instability per shot).', 'Super: +65 beam range and 15% faster fire rate.', 'Legendary: +2.5 damage and +15% crit chance.']
  }
};

export const HEADGEAR = {
  helmet: {
    id: 'helmet', name: 'IRON HELM', desc: '+4 Max HP and 25% armor.', sprite: 'gear_helmet',
    upgrades: ['Mystic: +2 more Max HP (+6 total).', 'Super: Armor improves to 35% reduction.', 'Legendary: +2 more Max HP (+8 total) and slow-curse immunity.']
  },
  hood: {
    id: 'hood', name: 'ROGUE HOOD', desc: '+22% speed and faster dash recovery.', sprite: 'gear_hood',
    upgrades: ['Mystic: +20% dash speed.', 'Super: +12% crit chance with all weapons.', 'Legendary: 50% faster dash recovery and +30% total move speed.']
  },
  hat: {
    id: 'hat', name: 'WIZARD HAT', desc: 'Bigger coin magnet, more critical hits and better loot.', sprite: 'gear_hat',
    upgrades: ['Mystic: Higher rare loot luck and +20% gold value.', 'Super: Magic buffs last 40% longer and wider magnet.', 'Legendary: +25% total crit chance and 15% faster attacks.']
  }
};

export const SHOES = {
  hazmat: {
    id: 'hazmat', name: 'HAZMAT SHOES', short: 'HAZMAT', desc: 'Blocks toxic sludge poison and ice sliding.', sprite: 'shoe_hazmat',
    upgrades: ['Mystic: +12% movement speed.', 'Super: +2 Max HP.', 'Legendary: +20% dash speed and slow-curse immunity.']
  },
  jordans: {
    id: 'jordans', name: 'JORDANS', short: 'JORDANS', desc: '+10% speed and dash distance is doubled.', sprite: 'shoe_jordans',
    upgrades: ['Mystic: +20% dash speed.', 'Super: 20% faster dash recovery.', 'Legendary: +20% total move speed and +10% crit chance.']
  },
  rollers: {
    id: 'rollers', name: 'ROLLERS', short: 'ROLLERS', desc: 'Twice as fast with constant slight sliding.', sprite: 'shoe_rollers',
    upgrades: ['Mystic: Tighter bearing grip for sharper turns.', 'Super: +20% dash speed and 12% faster attacks.', 'Legendary: 2.25x speed and keeps roller grip on ice rinks.']
  },
  nokia3310: {
    id: 'nokia3310', name: '3310s', short: '3310s', desc: 'Indestructible classics. +1 Max HP.', sprite: 'shoe_nokia3310',
    upgrades: ['Mystic: +2 more Max HP (+3 total).', 'Super: +1 Max HP (+4 total) and longer invulnerability after hits.', 'Legendary: +1 Max HP (+5 total), +15% loot luck and +15% gold.']
  }
};

export const MAGIC_BONUSES = [
  { id: 'fast', name: 'QUICKSILVER', desc: 'Your steps and strikes quicken.', dur: 11, color: '#c2ab71' },
  { id: 'slow', name: 'LEADEN CURSE', desc: 'Your limbs grow heavy for seven seconds.', dur: 7, color: '#8f9e73' },
  { id: 'eclipse', name: 'ABYSSAL ECLIPSE', desc: 'Your lamp dims, but foes drop twice as many coins.', dur: 13, color: '#ad584b', horror: true },
  { id: 'berserk', name: 'BLOOD OATH', desc: 'Your weapons deal twice their usual damage.', dur: 12, color: '#b56b43' },
  { id: 'catward', name: 'FAMILIAR WARD', desc: 'A spectral cat circles you and strikes nearby foes.', dur: 14, color: '#a2b9b6' },
  { id: 'phase', name: 'PALE WALK', desc: 'Move swiftly through foes and acid in spectral form.', dur: 10, color: '#ad9dba' }
];

export const ENEMY_TYPES = {
  thief:    { name: 'Thief',    sprite: 'en_thief',    hp: 5,  spd: 86, dmg: 1, coins: 12, ai: 'thief',    size: 16, minFloor: 1 },
  bat:      { name: 'Bat',      sprite: 'en_bat0',     hp: 4,  spd: 76, dmg: 1, coins: 7,  ai: 'bat',      size: 15, minFloor: 1 },
  zombie:   { name: 'Zombie',   sprite: 'en_zombie',   hp: 9,  spd: 25, dmg: 2, coins: 10, ai: 'zombie',    size: 16, minFloor: 1 },
  skeleton: { name: 'Skeleton', sprite: 'en_skeleton', hp: 7,  spd: 52, dmg: 1, coins: 12, ai: 'ranged',   size: 16, minFloor: 1 },
  sludge:   { name: 'Sludge',   sprite: 'en_sludge',   hp: 8,  spd: 28, dmg: 1, coins: 11, ai: 'sludge',   size: 16, minFloor: 2 },
  wolf:     { name: 'Wolf',     sprite: 'en_wolf',     hp: 8,  spd: 68, dmg: 2, coins: 14, ai: 'wolf',     size: 16, minFloor: 2 },
  mummy:    { name: 'Mummy',    sprite: 'en_mummy',    hp: 12, spd: 36, dmg: 2, coins: 16, ai: 'mummy',    size: 16, minFloor: 3 },
  knight:   { name: 'Knight',   sprite: 'en_knight',   hp: 15, spd: 48, dmg: 2, coins: 20, ai: 'knight',   size: 17, minFloor: 3 },
  bear:     { name: 'Bear',     sprite: 'en_bear',     hp: 18, spd: 56, dmg: 3, coins: 24, ai: 'bear',     size: 19, minFloor: 4 },
  vampire:  { name: 'Vampire',  sprite: 'en_vampire',  hp: 14, spd: 66, dmg: 2, coins: 26, ai: 'vampire',  size: 16, minFloor: 5 },
  warlock:  { name: 'Warlock',  sprite: 'en_warlock',  hp: 13, spd: 46, dmg: 2, coins: 28, ai: 'warlock',  size: 16, minFloor: 5 },
  ogre:     { name: 'Ogre',     sprite: 'en_ogre',     hp: 26, spd: 38, dmg: 5, coins: 35, ai: 'ogre',     size: 22, minFloor: 6 },
  minotaur: { name: 'Minotaur', sprite: 'en_minotaur', hp: 32, spd: 56, dmg: 4, coins: 50, ai: 'minotaur', size: 22, minFloor: 7 },
  lich:     { name: 'Lich',     sprite: 'en_lich',     hp: 36, spd: 46, dmg: 3, coins: 75, ai: 'lich',     size: 24, minFloor: 9 },
  voidWarlock:   { name: 'Void Warlock',   sprite: 'en_void_warlock',   hp: 20, spd: 40,  dmg: 4, coins: 45, ai: 'voidWarlock',   size: 18, minFloor: 8 },
  dreadSkeleton: { name: 'Dread Skeleton', sprite: 'en_dread_skeleton', hp: 2,  spd: 122, dmg: 2, coins: 6,  ai: 'dreadSkeleton', size: 16, minFloor: 99 },
  crossbowman: { name: 'Grave Arbalist', sprite: 'en_arbalist', hp: 10, spd: 42, dmg: 2, coins: 19, ai: 'arbalist', size: 17, minFloor: 2 },
  spitter: { name: 'Plague Crawler', sprite: 'en_spitter', hp: 13, spd: 40, dmg: 1, coins: 22, ai: 'spitter', size: 18, minFloor: 3 },
  wraith: { name: 'Ash Wraith', sprite: 'en_wraith', hp: 15, spd: 96, dmg: 2, coins: 29, ai: 'wraith', size: 18, minFloor: 4 },
  cultist: { name: 'Cinder Acolyte', sprite: 'en_cultist', hp: 19, spd: 35, dmg: 3, coins: 38, ai: 'cultist', size: 18, minFloor: 6 }
};

export function itemLevel(player, id) {
  if (!id) return 1;
  const lvl = player?.itemLevels?.[id] || 1;
  return Math.max(1, Math.min(MAX_ITEM_LEVEL, lvl));
}

export function getWeaponStats(player, weaponId) {
  const base = WEAPONS[weaponId] || WEAPONS.sword;
  const lvl = itemLevel(player, base.id);
  const w = { ...base, level: lvl };
  if (lvl === 1) return w;
  switch (base.id) {
    case 'sword':
      if (lvl >= 2) w.cooldown *= 0.85;
      if (lvl >= 3) { w.range += 8; w.arc += 0.35; }
      if (lvl >= 4) { w.dmg += 1.5; w.crit = (w.crit || 0.08) + 0.12; }
      break;
    case 'katana':
      if (lvl >= 2) w.cooldown *= 0.82;
      if (lvl >= 3) w.moveBonus = 1.14;
      if (lvl >= 4) { w.dmg += 1; w.dashStep += 5; }
      break;
    case 'flame':
      if (lvl >= 2) w.heatPerSwing = Math.max(10, w.heatPerSwing - 7);
      if (lvl >= 3) { w.lampBonus = 35; w.dmg += 1; }
      if (lvl >= 4) { w.dashSpeedBonus = 1.15; w.novaBonus = 4; }
      break;
    case 'icehammer':
      if (lvl >= 2) { w.freeze += 4; w.freezeRange += 14; }
      if (lvl >= 3) { w.iceRadius += 16; w.iceDuration += 10; }
      if (lvl >= 4) { w.cooldown *= 0.84; w.dmg += 2; }
      break;
    case 'mudmud':
      if (lvl >= 2) { w.dmg += 2; w.knock += 45; }
      if (lvl >= 3) { w.mudSlow = 14; w.mudSlowFactor = 0.35; }
      if (lvl >= 4) { w.cooldown *= 0.82; w.moveBonus = 1.1; }
      break;
    case 'vampire':
      if (lvl >= 2) w.lifesteal = 2;
      if (lvl >= 3) { w.moveBonus = 1.12; w.dashCdMult = 0.85; }
      if (lvl >= 4) { w.dmg += 1.5; w.crit = (w.crit || 0.08) + 0.15; }
      break;
    case 'ghostraffe':
      if (lvl >= 2) w.range += 30;
      if (lvl >= 3) { w.cooldown *= 0.82; w.crit = (w.crit || 0.08) + 0.15; }
      if (lvl >= 4) { w.dmg += 2; w.dashSpeedBonus = 1.15; }
      break;
    case 'crossbow':
      if (lvl >= 2) w.cooldown *= 0.82;
      if (lvl >= 3) { w.shots = 4; w.spread = 0.14; }
      if (lvl >= 4) { w.pierce += 1; w.dmg += 1; }
      break;
    case 'frost':
      if (lvl >= 2) { w.slow = 4.5; w.pierce += 1; }
      if (lvl >= 3) { w.cooldown *= 0.82; w.speed += 70; }
      if (lvl >= 4) { w.shots = 2; w.spread = 0.14; }
      break;
    case 'bow':
      if (lvl >= 2) w.bounces = 2;
      if (lvl >= 3) { w.cooldown *= 0.82; w.moveBonus = 1.1; }
      if (lvl >= 4) { w.pierce += 1; w.dmg += 1.5; }
      break;
    case 'colt':
      if (lvl >= 2) { w.maxAmmo = 8; w.reloadTime *= 0.75; }
      if (lvl >= 3) { w.sparkChance = 0.65; w.recoil *= 0.5; }
      if (lvl >= 4) { w.dmg += 2; w.pierce = 2; }
      break;
    case 'laser':
      if (lvl >= 2) w.instabilityPerShot = Math.max(10, w.instabilityPerShot - 6);
      if (lvl >= 3) { w.range += 65; w.cooldown *= 0.85; }
      if (lvl >= 4) { w.dmg += 2.5; w.crit = (w.crit || 0.08) + 0.15; }
      break;
  }
  return w;
}

export function activeWeapon(player) {
  const id = player?.weapons?.[player.activeSlot] || 'sword';
  return getWeaponStats(player, id);
}
export function dashCooldown(player) {
  let cd = 1.05;
  if (player?.headgear === 'hood') cd *= itemLevel(player, 'hood') >= 4 ? 0.5 : 0.65;
  if (player?.shoes === 'jordans' && itemLevel(player, 'jordans') >= 3) cd *= 0.8;
  const w = activeWeapon(player);
  if (w.dashCdMult) cd *= w.dashCdMult;
  return cd;
}
export function dashSpeed(player) {
  let spd = 290;
  if (player?.headgear === 'hood' && itemLevel(player, 'hood') >= 2) spd *= 1.2;
  if (player?.shoes === 'hazmat' && itemLevel(player, 'hazmat') >= 4) spd *= 1.2;
  if (player?.shoes === 'jordans' && itemLevel(player, 'jordans') >= 2) spd *= 1.2;
  if (player?.shoes === 'rollers' && itemLevel(player, 'rollers') >= 3) spd *= 1.2;
  const w = activeWeapon(player);
  if (w.dashSpeedBonus) spd *= w.dashSpeedBonus;
  return spd;
}
export function playerLuck(player) {
  let luck = 0;
  if (player?.headgear === 'hat') luck += itemLevel(player, 'hat') >= 2 ? 0.2 : 0.11;
  if (player?.shoes === 'nokia3310' && itemLevel(player, 'nokia3310') >= 4) luck += 0.15;
  return luck;
}
export function goldMultiplier(player) {
  let mult = 1;
  if (player?.headgear === 'hat' && itemLevel(player, 'hat') >= 2) mult += 0.2;
  if (player?.shoes === 'nokia3310' && itemLevel(player, 'nokia3310') >= 4) mult += 0.15;
  return mult;
}
export function hasSlowImmunity(player) {
  return (player?.headgear === 'helmet' && itemLevel(player, 'helmet') >= 4) ||
         (player?.shoes === 'hazmat' && itemLevel(player, 'hazmat') >= 4);
}
