import { RARITIES, RARITY_COLOR, rarityFor } from '../cardRarity';

describe('rarityFor', () => {
  it('ranks the app’s usual strikes from common to legendary', () => {
    expect(rarityFor(0.02)).toBe('common'); // 10 m
    expect(rarityFor(10.2)).toBe('uncommon'); // 100 m stone
    expect(rarityFor(22.2)).toBe('uncommon'); // 100 m comet
    expect(rarityFor(160)).toBe('rare'); // 100 m iron
    expect(rarityFor(66_900)).toBe('epic'); // 1 km
    expect(rarityFor(67_700_000)).toBe('legendary'); // 10 km
  });

  it('puts the boundaries in the higher tier', () => {
    expect(rarityFor(1)).toBe('uncommon');
    expect(rarityFor(50)).toBe('rare');
    expect(rarityFor(1_000)).toBe('epic');
    expect(rarityFor(1_000_000)).toBe('legendary');
  });

  it('copes with bad numbers and has a colour for every tier', () => {
    expect(rarityFor(NaN)).toBe('common');
    expect(rarityFor(-5)).toBe('common');
    for (const r of RARITIES) expect(RARITY_COLOR[r]).toMatch(/^#[0-9A-F]{6}$/);
  });
});
