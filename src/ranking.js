import { MAX_BONUS_DEPTH } from './content.js?v=26';
import { FINAL_DEPTH } from './util.js?v=26';

export const MAX_BOARD_GOLD = 999_000_000;
export const MAX_BOARD_SECONDS = 100 * 3600 - 1;

const SCORES_PER_MILESTONE = 1_000_000;
const VAULT_DEPTHS = MAX_BONUS_DEPTH - FINAL_DEPTH + 1;
const FIRST_CARRIER = MAX_BONUS_DEPTH + 1;
const FIRST_VICTORY = FIRST_CARRIER + FINAL_DEPTH * VAULT_DEPTHS * (MAX_BONUS_DEPTH + 1);

export function validRun(run) {
  const count = n => Number.isSafeInteger(n) && n >= 0;
  if (!run || typeof run.id !== 'string' || typeof run.name !== 'string' || typeof run.fate !== 'string' ||
      !['normal', 'ultra'].includes(run.mode) || ![run.elapsedMs, run.coins, run.depth].every(count) ||
      run.depth > MAX_BONUS_DEPTH) return false;
  if (typeof run.victory !== 'boolean') return false;
  if (run.victory) return run.depth >= FINAL_DEPTH && run.closestToHome === 0;
  if (!count(run.floors) ||
      run.floors < run.depth || run.floors > 2 * run.depth) return false;
  if (run.closestToHome === null) return run.floors === run.depth;
  return run.depth >= FINAL_DEPTH && count(run.closestToHome) && run.closestToHome > 0 && run.closestToHome <= FINAL_DEPTH;
}

function milestone(run) {
  if (run.victory) return FIRST_VICTORY + run.depth - FINAL_DEPTH;
  if (run.closestToHome === null) return run.depth;
  const homeward = FINAL_DEPTH - run.closestToHome;
  const ascent = run.floors - run.depth;
  return FIRST_CARRIER + (homeward * VAULT_DEPTHS + run.depth - FINAL_DEPTH) * (MAX_BONUS_DEPTH + 1) + ascent;
}

// LootLocker pages by this integer. Equal server scores must be read together
// at a page boundary before their exact metadata can determine the places.
export function runScore(run) {
  const max = SCORES_PER_MILESTONE - 1;
  const secondary = run.victory
    ? max - Math.min(max, Math.floor(run.elapsedMs / 1000))
    : Math.min(max, run.coins);
  return milestone(run) * SCORES_PER_MILESTONE + secondary;
}

export function compareRuns(a, b) {
  return milestone(b) - milestone(a)
    || (a.victory && b.victory ? a.elapsedMs - b.elapsedMs : 0)
    || b.coins - a.coins;
}
