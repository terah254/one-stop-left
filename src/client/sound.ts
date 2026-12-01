// Short synthesised tones, so there are no audio files to load or license.
const tunes = {
  ride: [330],
  errand: [523, 659],
  win: [392, 523, 659, 784],
  lose: [294, 220],
};
let audio: AudioContext | undefined;

export const playSound = (name: keyof typeof tunes) => {
  try {
    audio ??= new AudioContext();
    const context = audio;
    void context.resume().catch(() => undefined);
    tunes[name].forEach((frequency, i) => {
      const start = context.currentTime + i * 0.11;
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.type = 'triangle';
      tone.frequency.value = frequency;
      volume.gain.setValueAtTime(0.12, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      tone.connect(volume).connect(context.destination);
      tone.start(start);
      tone.stop(start + 0.2);
    });
  } catch {
    // Sound is optional. The game plays the same without it.
  }
};
