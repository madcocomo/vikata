import type { SessionPhase } from '../game/state/session';

export interface RenderFeedbackTimers {
  crashMs: number;
  eatMs: number;
  highScoreMs: number;
  speedMs: number;
  startMs: number;
}

export function shouldKeepAnimating(
  phase: SessionPhase,
  feedback: RenderFeedbackTimers,
): boolean {
  return phase === 'running' || hasActiveFeedback(feedback);
}

function hasActiveFeedback(feedback: RenderFeedbackTimers): boolean {
  return (
    feedback.startMs > 0 ||
    feedback.eatMs > 0 ||
    feedback.speedMs > 0 ||
    feedback.highScoreMs > 0 ||
    feedback.crashMs > 0
  );
}
