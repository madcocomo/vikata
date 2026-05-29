import { describe, expect, test } from 'vitest';
import type { SessionPhase } from '../../src/game/state/session';
import {
  type RenderFeedbackTimers,
  shouldKeepAnimating,
} from '../../src/app/renderLoopPolicy';

const BASE_FEEDBACK: RenderFeedbackTimers = {
  crashMs: 0,
  eatMs: 0,
  highScoreMs: 0,
  speedMs: 0,
  startMs: 0,
};

describe('shouldKeepAnimating', () => {
  test('keeps the loop running while the game is active', () => {
    expect(shouldKeepAnimating('running', BASE_FEEDBACK)).toBe(true);
  });

  test.each<SessionPhase>(['ready', 'paused', 'game-over'])(
    'lets the loop go idle after %s settles with no active feedback',
    (phase) => {
      expect(shouldKeepAnimating(phase, BASE_FEEDBACK)).toBe(false);
    },
  );

  test('continues animating long enough to finish transient feedback pulses', () => {
    expect(
      shouldKeepAnimating('game-over', {
        ...BASE_FEEDBACK,
        crashMs: 160,
      }),
    ).toBe(true);
    expect(
      shouldKeepAnimating('paused', {
        ...BASE_FEEDBACK,
        speedMs: 90,
      }),
    ).toBe(true);
  });
});
