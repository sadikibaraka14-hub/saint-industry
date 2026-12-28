const SOUND_KEY = "saint-city-sound-v2";

export class CityAudio {
  private ctx: AudioContext | null = null;
  enabled = localStorage.getItem(SOUND_KEY) !== "off";

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
  }

  unlock(): void {
    const ctx = this.ensure();
    if (ctx.state === "suspended") void ctx.resume();
  }

  chime(): void {
    this.tone(660, 0.18, 0.045, "sine");
    this.tone(990, 0.28, 0.03, "sine", 0.04);
  }

  tick(): void {
    this.tone(1480, 0.045, 0.025, "triangle");
  }

  thunder(): void {
    this.tone(62, 0.7, 0.08, "sawtooth");
    this.tone(48, 0.9, 0.05, "sine", 0.04);
  }

  resonant(): void {
    this.tone(110, 1.15, 0.07, "sine");
    this.tone(165, 1.05, 0.045, "sine", 0.03);
    this.tone(220, 0.9, 0.03, "triangle", 0.06);
  }

  whoosh(): void {
    if (!this.enabled) return;
    const ctx = this.ensure();
    const duration = 0.28;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const t = i / data.length;
      data[i] = (Math.random() * 2 - 1) * (1 - t) * 0.35;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 720;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  private tone(freq: number, duration: number, volume: number, type: OscillatorType, delay = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensure();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    const start = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  private ensure(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }
}