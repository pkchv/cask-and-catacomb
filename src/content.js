export const WEAPONS = {
  sword: {
    id: 'sword', name: 'IRON SWORD', type: 'melee',
    dmg: 3, range: 30, arc: 1.75, cooldown: 0.34, knock: 140,
    color: '#e6edf5', sprite: 'wpn_sword', desc: 'Reliable wide steel slash.'
  },
  katana: {
    id: 'katana', name: 'KATANA', type: 'melee',
    dmg: 3.5, range: 34, arc: 2.1, cooldown: 0.21, knock: 95, crit: 0.35, dashStep: 10,
    color: '#c2f0ff', sprite: 'wpn_katana', desc: 'Lightning-fast crescent cut with a dash step.'
  },
  flame: {
    id: 'flame', name: 'FLAME SWORD', type: 'melee',
    dmg: 4.5, range: 33, arc: 1.9, cooldown: 0.32, knock: 130, burn: 3.2,
    heatPerSwing: 26, color: '#ff8829', sprite: 'wpn_flame',
    desc: 'Ignites foes and boosts your lamp. Rapid swings overheat!'
  },
  bow: {
    id: 'bow', name: 'MAGIC ARROW', type: 'ranged',
    dmg: 3.5, speed: 340, cooldown: 0.36, pierce: 2, bounces: 1,
    color: '#5cf2ff', sprite: 'wpn_bow', desc: 'Piercing arcane arrows ricochet off walls.'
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

export const MAGIC_BONUSES = [
  { id: 'fast', name: 'HYPER-CLOCKWORK!', desc: 'Super speed and rapid attacks!', dur: 11, color: '#ffcf40' },
  { id: 'slow', name: 'MOLASSES HEX!', desc: 'Lead boots for seven seconds…', dur: 7, color: '#8f9e73' },
  { id: 'eclipse', name: 'ABYSSAL ECLIPSE!', desc: 'Your lamp dims, but foes drop twice as many coins.', dur: 13, color: '#ff3b5c', horror: true },
  { id: 'berserk', name: 'BERSERK STEAM!', desc: 'Double damage and fiery fury!', dur: 12, color: '#ff6e2b' },
  { id: 'catward', name: 'SPECTRAL CAT WARD', desc: 'A ghost cat orbits you and hunts foes!', dur: 14, color: '#61f7ff' },
  { id: 'phase', name: 'PHASE BLINK!', desc: 'Ghost form lets you move fast and pass through foes and acid.', dur: 10, color: '#c47dff' }
];

export const ENEMY_TYPES = {
  thief:    { name: 'Thief',    sprite: 'en_thief',    hp: 5,  spd: 86, dmg: 1, coins: 12, ai: 'thief',    size: 16, minFloor: 1 },
  bat:      { name: 'Bat',      sprite: 'en_bat0',     hp: 4,  spd: 76, dmg: 1, coins: 7,  ai: 'bat',      size: 15, minFloor: 1 },
  zombie:   { name: 'Zombie',   sprite: 'en_zombie',   hp: 9,  spd: 38, dmg: 2, coins: 10, ai: 'chase',    size: 16, minFloor: 1 },
  skeleton: { name: 'Skeleton', sprite: 'en_skeleton', hp: 7,  spd: 52, dmg: 1, coins: 12, ai: 'ranged',   size: 16, minFloor: 1 },
  sludge:   { name: 'Sludge',   sprite: 'en_sludge',   hp: 8,  spd: 44, dmg: 1, coins: 11, ai: 'sludge',   size: 16, minFloor: 2 },
  wolf:     { name: 'Wolf',     sprite: 'en_wolf',     hp: 8,  spd: 68, dmg: 2, coins: 14, ai: 'wolf',     size: 16, minFloor: 2 },
  mummy:    { name: 'Mummy',    sprite: 'en_mummy',    hp: 12, spd: 36, dmg: 2, coins: 16, ai: 'mummy',    size: 16, minFloor: 3 },
  knight:   { name: 'Knight',   sprite: 'en_knight',   hp: 15, spd: 48, dmg: 2, coins: 20, ai: 'knight',   size: 17, minFloor: 3 },
  bear:     { name: 'Bear',     sprite: 'en_bear',     hp: 18, spd: 56, dmg: 3, coins: 24, ai: 'bear',     size: 19, minFloor: 4 },
  vampire:  { name: 'Vampire',  sprite: 'en_vampire',  hp: 14, spd: 66, dmg: 2, coins: 26, ai: 'vampire',  size: 16, minFloor: 5 },
  warlock:  { name: 'Warlock',  sprite: 'en_warlock',  hp: 13, spd: 46, dmg: 2, coins: 28, ai: 'warlock',  size: 16, minFloor: 5 },
  ogre:     { name: 'Ogre',     sprite: 'en_ogre',     hp: 26, spd: 38, dmg: 4, coins: 35, ai: 'ogre',     size: 22, minFloor: 6 },
  minotaur: { name: 'Minotaur', sprite: 'en_minotaur', hp: 32, spd: 56, dmg: 4, coins: 50, ai: 'minotaur', size: 22, minFloor: 7 },
  lich:     { name: 'Lich',     sprite: 'en_lich',     hp: 36, spd: 46, dmg: 3, coins: 75, ai: 'lich',     size: 20, minFloor: 8 }
};

export function activeWeapon(player) {
  return WEAPONS[player.weapons[player.activeSlot]];
}

export function dashCooldown(player) {
  return player.headgear === 'hood' ? 1.05 * 0.65 : 1.05;
}
