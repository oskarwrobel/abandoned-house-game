export type Ambience = { wind: number; drone: number; hum: number; heart: boolean };

/** Recorded samples, plus an ambience and effects made by oscillators and noise, so they cost no download. */
export class Sounds {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly room = this.context.createConvolver();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly noise = this.createNoise(3);
  private readonly wind = this.context.createGain();
  private readonly drone = this.context.createGain();
  private readonly hum = this.context.createGain();
  private heart = false;
  private started = false;
  muted = false;

  constructor() {
    const wet = this.context.createGain();

    wet.gain.value = 0.35;
    this.room.buffer = this.createRoom();
    this.room.connect(wet).connect(this.master);
    this.master.connect(this.context.destination);
  }

  async load(paths: Record<string, string>) {
    await Promise.all(
      Object.entries(paths).map(async ([name, path]) => {
        // The game is playable without a sound, so a failed one must not stop it from starting.
        try {
          const response = await fetch(path);
          this.buffers.set(name, await this.context.decodeAudioData(await response.arrayBuffer()));
        } catch {
          this.buffers.delete(name);
        }
      }),
    );
  }

  /** Browsers allow sound only after a click or a key, so this must be called from one. */
  start() {
    void this.context.resume();

    if (this.started) {
      return;
    }

    this.started = true;
    this.startAmbience();
  }

  mute(muted: boolean) {
    this.muted = muted;
    this.master.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, 0.05);
  }

  play(name: string, volume = 1, rate = 1) {
    const buffer = this.buffers.get(name);

    if (!buffer) {
      return;
    }

    const source = this.context.createBufferSource();

    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(this.output(volume));
    source.start();
  }

  ambience({ wind, drone, hum, heart }: Ambience) {
    const now = this.context.currentTime;

    this.wind.gain.setTargetAtTime(wind, now, 0.8);
    this.drone.gain.setTargetAtTime(drone, now, 0.8);
    this.hum.gain.setTargetAtTime(hum, now, 0.3);
    this.heart = heart;
  }

  tick() {
    this.burst({ frequency: 2600, duration: 0.03, volume: 0.35 });
  }

  tear() {
    for (let i = 0; i < 7; i++) {
      this.burst({ frequency: 1800 + Math.random() * 1500, duration: 0.07, volume: 0.25, delay: i * 0.045 });
    }
  }

  crack() {
    this.burst({ frequency: 900, duration: 0.09, volume: 1.4 });
    this.burst({ frequency: 420, duration: 0.25, volume: 1.2, delay: 0.05 });
    this.tone({ from: 120, to: 45, duration: 0.3, volume: 0.6, delay: 0.3 });
  }

  paper() {
    this.burst({ frequency: 3800, duration: 0.22, volume: 0.12 });
    this.burst({ frequency: 3000, duration: 0.16, volume: 0.1, delay: 0.16 });
  }

  /** A roller blind that snaps up. */
  roll() {
    for (let i = 0; i < 16; i++) {
      this.burst({ frequency: 700 + i * 90, duration: 0.05, volume: 0.35, delay: i * 0.035 });
    }
    this.burst({ frequency: 1500, duration: 0.12, volume: 0.9, delay: 0.6 });
  }

  powerUp() {
    this.burst({ frequency: 2200, duration: 0.05, volume: 0.9 });
    this.tone({ from: 38, to: 100, duration: 1.4, volume: 0.5, type: "sawtooth" });
  }

  powerDown() {
    this.burst({ frequency: 300, duration: 0.3, volume: 2 });
    this.tone({ from: 110, to: 24, duration: 2.2, volume: 0.6, type: "sawtooth" });
  }

  chime(times: number) {
    for (let i = 0; i < times; i++) {
      for (const [ratio, volume] of [
        [1, 0.3],
        [2.02, 0.14],
        [2.98, 0.08],
        [5.4, 0.03],
      ]) {
        this.tone({ from: 196 * ratio, to: 195 * ratio, duration: 2.6, volume, delay: i * 0.9 });
      }
    }
  }

  sting() {
    for (const frequency of [233, 247, 466, 494, 1480]) {
      this.tone({ from: frequency, to: frequency * 0.94, duration: 2.2, volume: 0.1, type: "sawtooth" });
    }
    this.tone({ from: 60, to: 30, duration: 1.6, volume: 0.8 });
  }

  private output(volume: number, pan = 0) {
    const gain = this.context.createGain();
    const panner = this.context.createStereoPanner();

    gain.gain.value = volume;
    panner.pan.value = pan;
    gain.connect(panner);
    panner.connect(this.master);
    panner.connect(this.room);

    return gain;
  }

  private tone(options: {
    from: number;
    to: number;
    duration: number;
    volume: number;
    delay?: number;
    type?: OscillatorType;
  }) {
    const { from, to, duration, volume, delay = 0, type = "sine" } = options;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.output(0);

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  private burst(options: { frequency: number; duration: number; volume: number; delay?: number; pan?: number }) {
    const { frequency, duration, volume, delay = 0, pan } = options;
    const start = this.context.currentTime + delay;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.output(0, pan);

    source.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter).connect(gain);
    source.start(start, Math.random() * 2);
    source.stop(start + duration);
  }

  private startAmbience() {
    const wind = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gusts = this.context.createOscillator();
    const gustDepth = this.context.createGain();

    wind.buffer = this.noise;
    wind.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 320;
    filter.Q.value = 2.5;
    gusts.frequency.value = 0.09;
    gustDepth.gain.value = 170;
    gusts.connect(gustDepth).connect(filter.frequency);
    wind.connect(filter).connect(this.wind).connect(this.master);
    wind.start();
    gusts.start();

    this.loopTones(this.drone, "sine", [55, 55.4, 82.1, 110.7]);
    this.loopTones(this.hum, "triangle", [100, 200.3]);
    this.scheduleCreak();
    this.scheduleHeartbeat();
  }

  private loopTones(output: GainNode, type: OscillatorType, frequencies: number[]) {
    for (const frequency of frequencies) {
      const oscillator = this.context.createOscillator();

      oscillator.type = type;
      oscillator.frequency.value = frequency;
      oscillator.connect(output);
      oscillator.start();
    }

    output.gain.value = 0;
    output.connect(this.master);
  }

  private scheduleCreak() {
    setTimeout(
      () => {
        const pan = Math.random() * 2 - 1;
        const frequency = 250 + Math.random() * 350;

        for (let i = 0; i < 9; i++) {
          this.burst({ frequency: frequency + i * 18, duration: 0.05, volume: 0.35, delay: i * 0.06, pan });
        }
        this.scheduleCreak();
      },
      9000 + Math.random() * 16000,
    );
  }

  private scheduleHeartbeat() {
    setInterval(() => {
      if (this.heart) {
        this.tone({ from: 62, to: 38, duration: 0.18, volume: 0.7 });
        this.tone({ from: 54, to: 34, duration: 0.2, volume: 0.5, delay: 0.26 });
      }
    }, 950);
  }

  private createNoise(seconds: number) {
    const buffer = this.context.createBuffer(1, this.context.sampleRate * seconds, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    return buffer;
  }

  /** The echo of an empty house: noise that dies away. */
  private createRoom() {
    const { sampleRate } = this.context;
    const buffer = this.context.createBuffer(2, sampleRate * 1.8, sampleRate);

    for (const channel of [0, 1]) {
      const data = buffer.getChannelData(channel);

      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.5;
      }
    }

    return buffer;
  }
}
