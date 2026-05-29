export interface SnakeBodyWave {
  lift: number;
  scaleBoost: number;
}

export function getSnakeBodyWave(index: number, eatPulse: number): SnakeBodyWave {
  if (index <= 0 || eatPulse <= 0) {
    return {
      lift: 0,
      scaleBoost: 0,
    };
  }

  const pulse = easeOutQuad(eatPulse);
  const frontIndex = index - 1;
  const decay = Math.exp(-frontIndex * 0.9);

  return {
    lift: 0.08 * pulse * decay,
    scaleBoost: 0.06 * pulse * decay,
  };
}

function easeOutQuad(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return 1 - (1 - clamped) ** 2;
}
