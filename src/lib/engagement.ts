/**
 * When to ask for a rating and when to show the one-off upgrade nudge. Pure
 * TypeScript so it can be unit-tested; src/state/engagement.ts persists it.
 *
 *  - The rating dialog (Apple's own, limited to a few asks a year) is requested
 *    once, after the user's second strike has settled: they've seen enough to
 *    have an opinion and it's never on first launch.
 *  - Free users get one upgrade nudge on the result screen after their first
 *    strike, once per install.
 */

export interface EngagementState {
  /** Strikes that have played to the end on this install. */
  strikes: number;
  /** The rating dialog has been requested. */
  reviewAsked: boolean;
  /** The first-strike upgrade nudge has been shown. */
  nudgeShown: boolean;
}

export const EMPTY_ENGAGEMENT: EngagementState = { strikes: 0, reviewAsked: false, nudgeShown: false };

/** Ask for a rating once the user has seen this many strikes. */
export const REVIEW_AFTER_STRIKES = 2;

export interface StrikeOutcome {
  next: EngagementState;
  /** Show the upgrade nudge on this strike's result. */
  showNudge: boolean;
  /** Request the rating dialog for this strike. */
  askReview: boolean;
}

/** Count a finished strike and decide what, if anything, to prompt. */
export function recordStrike(s: EngagementState, isPro: boolean): StrikeOutcome {
  const strikes = s.strikes + 1;
  const showNudge = !isPro && !s.nudgeShown;
  const askReview = !s.reviewAsked && strikes >= REVIEW_AFTER_STRIKES;
  return {
    next: {
      strikes,
      reviewAsked: s.reviewAsked || askReview,
      // The nudge is only for the first strike we count, shown or not.
      nudgeShown: true,
    },
    showNudge: showNudge && s.strikes === 0,
    askReview,
  };
}

/** Parse persisted state defensively. */
export function parseEngagement(raw: string | null): EngagementState {
  if (!raw) return EMPTY_ENGAGEMENT;
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof EngagementState, unknown>>;
    const strikes = typeof v.strikes === 'number' && Number.isFinite(v.strikes) && v.strikes > 0 ? Math.floor(v.strikes) : 0;
    return { strikes, reviewAsked: v.reviewAsked === true, nudgeShown: v.nudgeShown === true };
  } catch {
    return EMPTY_ENGAGEMENT;
  }
}
