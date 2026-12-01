export const WEAPONS = {
  sword: {
    id: 'sword', name: 'IRON SWORD', type: 'melee',
    dmg: 3, range: 30, arc: 1.75, cooldown: 0.34, knock: 140,
    color: '#e6edf5', sprite: 'wpn_sword', desc: 'Reliable wide steel slash.'
  },
  icehammer: {
    id: 'icehammer', name: 'ICE HAMMER', type: 'melee', minFloor: 2,
    dmg: 9, range: 36, arc: 1.9, cooldown: 0.72, knock: 200, breaksShield: true,
    freeze: 10, freezeRange: 54, iceDuration: 20, iceRadius: 56,
    color: '#7ef2ff', sprite: 'wpn_icehammer', sound: 'iceHammer',
    desc: 'Crushing glacial slam. Freezes nearby foes for 10s and turns the ground into an ice rink for 20s.'
  },
  mudmud: {
    id: 'mudmud', name: 'MUD MUD SAHUR', type: 'melee', minFloor: 1,
    dmg: 7.5, range: 34, arc: 1.85, cooldown: 0.48, knock: 175, mudSlow: 10,
    color: '#a8764c', sprite: 'wpn_mudmud', sound: 'hammer',
    desc: 'Heavy earthen club. Surviving foes are slowed to 50% speed for 10s (does not stack).'
  },
  vampire: {
    id: 'vampire', name: 'VAMPIRE BLADE', type: 'melee', minFloor: 3,
    dmg: 4.5, range: 34, arc: 1.9, cooldown: 0.34, knock: 120, lifesteal: 1,
    color: '#e63956', sprite: 'wpn_vampire', sound: 'sword',
    desc: 'Crimson serrated blade. Restores 1 HP on every hit.'
  },
  crossbow: {
    id: 'crossbow', name: 'REPEATER', type: 'ranged', minFloor: 2,
    dmg: 3.5, speed: 395, cooldown: 0.7, pierce: 1, bounces: 0,
    shots: 3, spread: 0.17, projectile: 'bolt', sound: 'crossbow',
    color: '#d9c28e', sprite: 'wpn_crossbow',
    desc: 'Three iron bolts fan across a room. Each shot needs a moment to wind.'
  },
  frost: {
    id: 'frost', name: 'RIME STAFF', type: 'ranged', minFloor: 3,
    dmg: 3, speed: 255, cooldown: 0.52, pierce: 2, bounces: 0,
    slow: 2.5, projectile: 'frost', sound: 'frost',
    color: '#9bbfc8', sprite: 'wpn_frost',
    desc: 'Piercing shards slow enemies for two and a half seconds.'
  },
  katana: {
    id: 'katana', name: 'KATANA', type: 'melee',
    dmg: 3.5, range: 34, arc: 2.1, cooldown: 0.17, knock: 95, crit: 0.35, dashStep: 10,
    color: '#c2f0ff', sprite: 'wpn_katana', desc: 'Lightning-fast crescent cut with a dash step.'
  },
  flame: {
    id: 'flame', name: 'FLAME SWORD', type: 'melee',
    dmg: 5.5, range: 33, arc: 1.9, cooldown: 0.32, knock: 130, burn: 60,
    heatPerSwing: 26, color: '#ff8829', sprite: 'wpn_flame',
    desc: 'Ignites foes for 60s with rapid burn and always lights the dark. Rapid swings overheat!'
  },
  bow: {
    id: 'bow', name: 'MAGIC ARROW', type: 'ranged',
    dmg: 3.5, speed: 340, cooldown: 0.36, pierce: 2, bounces: 1,
    color: '#5cf2ff', sprite: 'wpn_bow', sound: 'arrow', projectile: 'arrow', desc: 'Piercing arcane arrows ricochet off walls.'
  },
  colt: {
    id: 'colt', name: 'STEAM COLT', type: 'gun',
    dmg: 6, speed: 440, cooldown: 0.26, maxAmmo: 6, reloadTime: 1.05, recoil: 6.5,
    color: '#ffd65c', sprite: 'wpn_colt', desc: 'Six-shot brass revolver with heavy kick and wild sparks.'
  },
  laser: {
    id: 'laser', name: 'STRAY LASER', type: 'laser',
    dmg: 8.5, range: 215, cooldown: 0.22, instabilityPerShot: 24,
    color: '#3bf7ff', sprite: 'wpn_laser', desc: 'Piercing plasma beam. Keep an eye on its instability!'
  }
};

export const HEADGEAR = {
  helmet: { id: 'helmet', name: 'IRON HELM', desc: '+4 Max HP and 25% armor', sprite: 'gear_helmet' },
  hood: { id: 'hood', name: 'ROGUE HOOD', desc: '+22% speed and faster dash recovery', sprite: 'gear_hood' },
  hat: { id: 'hat', name: 'WIZARD HAT', desc: 'Bigger coin magnet, more critical hits and better loot', sprite: 'gear_hat' }
};

export const SHOES = {
  hazmat: { id: 'hazmat', name: 'HAZMAT SHOES', short: 'HAZMAT', desc: 'Blocks toxic sludge poison and ice sliding.', sprite: 'shoe_hazmat' },
  jordans: { id: 'jordans', name: 'JORDANS', short: 'JORDANS', desc: '+10% speed and dash distance is doubled.', sprite: 'shoe_jordans' },
  rollers: { id: 'rollers', name: 'ROLLERS', short: 'ROLLERS', desc: 'Twice as fast with constant slight sliding.', sprite: 'shoe_rollers' },
  nokia3310: { id: 'nokia3310', name: '3310s', short: '3310s', desc: 'Indestructible classics. +1 Max HP.', sprite: 'shoe_nokia3310' }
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

export function activeWeapon(player) {
  return WEAPONS[player.weapons[player.activeSlot]];
}

export function dashCooldown(player) {
  return player.headgear === 'hood' ? 1.05 * 0.65 : 1.05;
}
