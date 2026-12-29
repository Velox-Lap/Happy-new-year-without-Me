export function createSound() {
  let context = null;
  let enabled = false;
  let volume = 0.22;

  function getContext() {
    if (context) return context;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    try {
      context = new AudioContextClass();
      return context;
    } catch {
      return null;
    }
  }

  function tone(frequency, duration, wave = "sine", gainAmount = 1) {
    if (!enabled) return;
    const audio = getContext();
    if (!audio) return;

    try {
      if (audio.state === "suspended") audio.resume();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;

      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * gainAmount), now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.04);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    } catch {
      // Audio is optional. Unsupported or blocked audio must never break the experience.
    }
  }

  return {
    setEnabled(value) {
      enabled = Boolean(value);
      if (enabled) {
        getContext();
        tone(660, 0.12, "sine", 0.65);
      }
      return enabled;
    },
    isEnabled() {
      return enabled;
    },
    setVolume(value) {
      const next = Number(value);
      if (Number.isFinite(next)) volume = Math.min(1, Math.max(0, next));
    },
    click() {
      tone(520, 0.055, "sine", 0.35);
    },
    open() {
      tone(520, 0.12, "sine", 0.45);
      window.setTimeout(() => tone(780, 0.18, "sine", 0.32), 90);
    },
    celebrate() {
      tone(523.25, 0.3, "sine", 0.55);
      window.setTimeout(() => tone(659.25, 0.34, "sine", 0.5), 120);
      window.setTimeout(() => tone(783.99, 0.52, "sine", 0.42), 240);
    }
  };
}
