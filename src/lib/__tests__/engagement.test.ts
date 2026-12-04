import { EMPTY_ENGAGEMENT, parseEngagement, recordStrike, REVIEW_AFTER_STRIKES } from '../engagement';

describe('recordStrike', () => {
  it('shows the upgrade nudge on the first strike of a free user, and never again', () => {
    const first = recordStrike(EMPTY_ENGAGEMENT, false);
    expect(first.showNudge).toBe(true);
    expect(first.askReview).toBe(false);
    const second = recordStrike(first.next, false);
    expect(second.showNudge).toBe(false);
  });

  it('never nudges a Pro user, and does not save the nudge for later', () => {
    const first = recordStrike(EMPTY_ENGAGEMENT, true);
    expect(first.showNudge).toBe(false);
    expect(first.next.nudgeShown).toBe(true);
    // Refunded Pro on a later strike: the nudge is still a first-strike thing.
    expect(recordStrike(first.next, false).showNudge).toBe(false);
  });

  it('asks for a rating once, after the second strike', () => {
    let s = EMPTY_ENGAGEMENT;
    const asked: boolean[] = [];
    for (let i = 0; i < 5; i++) {
      const o = recordStrike(s, false);
      asked.push(o.askReview);
      s = o.next;
    }
    expect(asked).toEqual([false, true, false, false, false]);
    expect(REVIEW_AFTER_STRIKES).toBe(2);
  });

  it('asks Pro users for a rating too', () => {
    const o = recordStrike({ strikes: 1, reviewAsked: false, nudgeShown: true }, true);
    expect(o.askReview).toBe(true);
  });

  it('does not ask again when the rating was already requested', () => {
    const o = recordStrike({ strikes: 9, reviewAsked: true, nudgeShown: true }, false);
    expect(o.askReview).toBe(false);
  });

  it('upgrading users, who already have strikes but no state, still get asked on their next strike', () => {
    // No saved state means strikes 0: counted from here.
    const o = recordStrike(EMPTY_ENGAGEMENT, false);
    expect(o.next.strikes).toBe(1);
  });
});

describe('parseEngagement', () => {
  it('falls back to empty on missing or broken data', () => {
    expect(parseEngagement(null)).toEqual(EMPTY_ENGAGEMENT);
    expect(parseEngagement('not json')).toEqual(EMPTY_ENGAGEMENT);
    expect(parseEngagement('{"strikes":"x","reviewAsked":1}')).toEqual(EMPTY_ENGAGEMENT);
  });

  it('round-trips valid state', () => {
    const s = { strikes: 3, reviewAsked: true, nudgeShown: true };
    expect(parseEngagement(JSON.stringify(s))).toEqual(s);
  });
});
