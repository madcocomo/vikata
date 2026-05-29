interface ToneStep {
  delayMs: number;
  durationMs: number;
  frequency: number;
  gain: number;
  type?: OscillatorType;
}

export class SoundController {
  private audioContext: AudioContext | null = null;
  private enabled = true;

  unlock(): void {
    const context = this.getAudioContext();
    void context?.resume();
  }

  playStart(): void {
    this.playPattern([
      { delayMs: 0, durationMs: 90, frequency: 392, gain: 0.032, type: 'triangle' },
      { delayMs: 85, durationMs: 120, frequency: 523.25, gain: 0.04, type: 'triangle' },
    ]);
  }

  playEat(): void {
    this.playPattern([
      { delayMs: 0, durationMs: 70, frequency: 784, gain: 0.03, type: 'square' },
      { delayMs: 45, durationMs: 80, frequency: 1046.5, gain: 0.022, type: 'triangle' },
    ]);
  }

  playCrash(): void {
    this.playPattern([
      { delayMs: 0, durationMs: 150, frequency: 220, gain: 0.04, type: 'sawtooth' },
      { delayMs: 120, durationMs: 200, frequency: 110, gain: 0.03, type: 'triangle' },
    ]);
  }

  private playPattern(pattern: ToneStep[]): void {
    const context = this.getAudioContext();

    if (!context) {
      return;
    }

    for (const step of pattern) {
      playTone(context, step);
    }
  }

  private getAudioContext(): AudioContext | null {
    if (!this.enabled) {
      return null;
    }

    if (this.audioContext) {
      return this.audioContext;
    }

    try {
      this.audioContext = new AudioContext();
      return this.audioContext;
    } catch {
      this.enabled = false;
      return null;
    }
  }
}

function playTone(context: AudioContext, step: ToneStep): void {
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();
  const startTime = context.currentTime + step.delayMs / 1000;
  const stopTime = startTime + step.durationMs / 1000;

  oscillator.type = step.type ?? 'triangle';
  oscillator.frequency.setValueAtTime(step.frequency, startTime);
  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(step.gain, startTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, stopTime);
  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(startTime);
  oscillator.stop(stopTime);
}
