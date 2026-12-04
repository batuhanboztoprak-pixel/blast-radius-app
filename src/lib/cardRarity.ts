/**
 * Trading-card rarity for the share image, from the energy of the strike. Pure
 * TypeScript so it can be unit-tested.
 */
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];

/** Card border and label colour per rarity. */
export const RARITY_COLOR: Record<Rarity, string> = {
  common: '#A29ECB',
  uncommon: '#5BD6A4',
  rare: '#4AA8FF',
  epic: '#B26BFF',
  legendary: '#FFC44A',
};

/** Upper energy limit (megatons of TNT) of each tier but the last. */
const LIMITS: [Rarity, number][] = [
  ['common', 1],
  ['uncommon', 50],
  ['rare', 1_000],
  ['epic', 1_000_000],
];

export function rarityFor(energyMt: number): Rarity {
  if (!Number.isFinite(energyMt) || energyMt < 0) return 'common';
  for (const [rarity, limit] of LIMITS) if (energyMt < limit) return rarity;
  return 'legendary';
}
