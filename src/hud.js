import {
  HEADGEAR, SHOES, MAX_ITEM_LEVEL, MAX_CROWN_JEWELS, activeWeapon, dashCooldown, itemLevel, tierColor, tierName
} from './content.js?v=26';
import { gearIcon } from './item-icons.js?v=82';
import { clamp } from './util.js?v=26';

const lampItem = {name: 'Lamp', sprite: 'item_lamp'};
const crownItem = {name: 'Crown', sprite: 'gear_crown'};

function updateGearSlot(element, slot, item, level = 1) {
  const name = item ? tierName(item.name, level) + ' · Level ' + level : 'None';
  if (element.getAttribute('data-item') === name) return;
  element.replaceChildren(gearIcon(item, slot, name));
  if (item) {
    const number = document.createElement('span');
    number.className = 'hud-item-level';
    number.textContent = String(level);
    number.setAttribute('aria-hidden', 'true');
    element.append(number);
  }
  element.setAttribute('data-item', name);
  element.style.color = item ? tierColor(level) : '';
}

export function bindHud(game, ui) {
  let weapon;
  let previousDashFraction;

  function refreshHud() {
    const player = game.player;
    ui.hpText.textContent = `${Math.ceil(player.hp)} (${player.maxHp})`;
    ui.coinText.textContent = game.coins;
    ui.currentFloor.textContent = String(-game.curFloor.depth);

    weapon = activeWeapon(player);
    ui.weaponMeterWrap.style.display = weapon.id === 'flame' || weapon.id === 'laser' ? 'block' : 'none';
    ui.weaponAmmoText.style.display = weapon.id === 'colt' ? 'inline' : 'none';
    updateGearSlot(ui.weaponSlot, 'Weapon', weapon, weapon.level);
    const isMaxWeapon = weapon.level >= MAX_ITEM_LEVEL;
    ui.weaponSlot.parentElement?.classList.toggle('max-overdrive', isMaxWeapon);
    ui.btnAttack.classList.toggle('max-overdrive', isMaxWeapon);

    updateGearSlot(ui.lampPill, 'Light', lampItem, player.lampLevel);
    updateGearSlot(ui.headPill, 'Hat', HEADGEAR[player.headgear], itemLevel(player, player.headgear));
    updateGearSlot(ui.shoePill, 'Shoes', SHOES[player.shoes], itemLevel(player, player.shoes));
    ui.crownPill.style.display = player.crownLevel > 0 ? '' : 'none';
    if (player.crownLevel > 0) updateGearSlot(ui.crownPill, 'Crown', crownItem, player.crownLevel);
    const jewels = player.crownJewels;
    ui.jewelPill.style.display = jewels > 0 ? '' : 'none';
    if (jewels > 0) {
      const bonuses = player.ultra ? [] : ['+' + jewels + ' Max HP'];
      bonuses.push('+' + jewels + ' Attack');
      const label = 'Crown Jewels: ' + bonuses.join(', ');
      ui.jewelPill.textContent = '♦ ' + jewels + '/' + MAX_CROWN_JEWELS;
      ui.jewelPill.title = label;
      ui.jewelPill.setAttribute('aria-label', label);
    }
    ui.buffBanner.style.display = player.buff ? 'flex' : 'none';
    if (player.buff) ui.buffName.textContent = player.buff.name;
    updateMeters();
  }

  function updateMeters() {
    const player = game.player;
    const cool = player.dashCd > 0 ? clamp(player.dashCd / dashCooldown(player), 0, 1) : 0;
    if (cool !== previousDashFraction) {
      ui.dashCooldownOverlay.style.transform = 'scaleY(' + cool + ')';
      previousDashFraction = cool;
    }
    const flame = weapon.id === 'flame', laser = weapon.id === 'laser';
    if (flame || laser) {
      const meter = flame ? player.heat : player.instability;
      ui.weaponMeterFill.style.width = meter + '%';
      ui.weaponMeterFill.style.background = meter > 72 ? (flame ? '#ff293b' : '#ff3bff') : weapon.color;
    } else if (weapon.id === 'colt') {
      const ammo = player.reloadTimer > 0 ? 'RLD' : player.coltAmmo + '/' + weapon.maxAmmo;
      if (ammo !== ui.weaponAmmoText.textContent) ui.weaponAmmoText.textContent = ammo;
    }
    if (player.buff) ui.buffFill.style.width = clamp(player.buff.timer / player.buff.dur * 100, 0, 100) + '%';
  }

  return { refreshHud, updateMeters };
}
