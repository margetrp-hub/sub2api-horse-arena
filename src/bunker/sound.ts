/**
 * Lightweight zero-asset Web Audio tactile sound engine for the 3A Bunker.
 * Muted by default until toggled on by user.
 */
export class BunkerSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = true;

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) this.playClick();
    return this.muted;
  }

  private tone(freq: number, dur: number, type: OscillatorType = "triangle", gain = 0.055, delay = 0): void {
    if (this.muted || typeof window === "undefined") return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === "suspended") void this.ctx.resume();
      const now = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.01);
    } catch {
      // ignore audio errors
    }
  }

  playClick(): void {
    this.tone(420, 0.05, "triangle", 0.05);
  }

  playCoin(): void {
    this.tone(784, 0.07, "triangle", 0.055, 0);
    this.tone(1175, 0.14, "sine", 0.05, 0.065);
  }

  playUpgrade(): void {
    [392, 523, 659, 784].forEach((f, idx) => this.tone(f, 0.11, "triangle", 0.055, idx * 0.06));
  }

  playDig(): void {
    this.tone(150, 0.12, "sawtooth", 0.05, 0);
    this.tone(110, 0.16, "sawtooth", 0.05, 0.09);
    this.tone(523, 0.15, "triangle", 0.055, 0.2);
    this.tone(784, 0.18, "triangle", 0.055, 0.28);
  }

  playSteam(): void {
    this.tone(260, 0.08, "sine", 0.04, 0);
    this.tone(620, 0.12, "triangle", 0.045, 0.06);
  }

  playMeow(): void {
    this.tone(700, 0.08, "sine", 0.05, 0);
    this.tone(920, 0.09, "sine", 0.045, 0.06);
    this.tone(620, 0.11, "sine", 0.04, 0.12);
  }
}
