export function createSound() {
  let context = null;
  let enabled = false;
  let volume = 0.22;
  let ambientOscillators = [];
  let ambientGain = null;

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

  function startAmbient() {
    const audio = getContext();
    if (!audio || ambientOscillators.length) return;

    try {
      if (audio.state === "suspended") audio.resume();
      ambientGain = audio.createGain();
      ambientGain.gain.setValueAtTime(0.0001, audio.currentTime);
      ambientGain.gain.linearRampToValueAtTime(volume * 0.045, audio.currentTime + 1.8);
      ambientGain.connect(audio.destination);

      [110, 164.81].forEach((frequency, index) => {
        const oscillator = audio.createOscillator();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        oscillator.detune.value = index === 0 ? -3 : 3;
        oscillator.connect(ambientGain);
        oscillator.start();
        ambientOscillators.push(oscillator);
      });
    } catch {
      stopAmbient();
    }
  }

  function stopAmbient() {
    if (!ambientGain || !context) {
      ambientOscillators = [];
      ambientGain = null;
      return;
    }

    const gain = ambientGain;
    try {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.12);
      const oscillators = ambientOscillators;
      window.setTimeout(() => {
        oscillators.forEach((oscillator) => {
          try { oscillator.stop(); oscillator.disconnect(); } catch { /* Already stopped. */ }
        });
        try { gain.disconnect(); } catch { /* Already disconnected. */ }
      }, 500);
    } catch {
      // Gracefully stop ambience if the browser partially supports Web Audio.
    }
    ambientOscillators = [];
    ambientGain = null;
  }

  return {
    setEnabled(value) {
      enabled = Boolean(value);
      if (enabled) {
        startAmbient();
        tone(660, 0.12, "sine", 0.65);
      } else {
        stopAmbient();
      }
      return enabled;
    },
    isEnabled() {
      return enabled;
    },
    setVolume(value) {
      const next = Number(value);
      if (Number.isFinite(next)) {
        volume = Math.min(1, Math.max(0, next));
        if (ambientGain && context) {
          ambientGain.gain.setTargetAtTime(volume * 0.045, context.currentTime, 0.2);
        }
      }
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
