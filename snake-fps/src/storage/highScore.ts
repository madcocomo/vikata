const HIGH_SCORE_KEY = 'snake-fps.high-score';

export interface HighScoreSnapshot {
  value: number;
  available: boolean;
}

export class HighScoreStore {
  private memoryValue = 0;
  private storageAvailable: boolean;

  constructor(private readonly storage: Storage | null = resolveStorage()) {
    this.storageAvailable = Boolean(storage);
  }

  read(): HighScoreSnapshot {
    if (!this.storage || !this.storageAvailable) {
      return { value: this.memoryValue, available: false };
    }

    try {
      return {
        value: readHighScore(this.storage),
        available: true,
      };
    } catch {
      this.storageAvailable = false;
      return { value: this.memoryValue, available: false };
    }
  }

  commit(score: number): HighScoreSnapshot {
    const safeScore = Math.max(0, Math.floor(score));

    if (!this.storage || !this.storageAvailable) {
      this.memoryValue = Math.max(this.memoryValue, safeScore);
      return { value: this.memoryValue, available: false };
    }

    try {
      const nextValue = Math.max(readHighScore(this.storage), safeScore);
      this.storage.setItem(HIGH_SCORE_KEY, String(nextValue));
      return { value: nextValue, available: true };
    } catch {
      this.storageAvailable = false;
      this.memoryValue = Math.max(this.memoryValue, safeScore);
      return { value: this.memoryValue, available: false };
    }
  }
}

function readHighScore(storage: Storage): number {
  const rawValue = storage.getItem(HIGH_SCORE_KEY);

  if (!rawValue) {
    return 0;
  }

  const parsedValue = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 0;
}

function resolveStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
