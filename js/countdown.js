const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function splitTime(milliseconds) {
  const remaining = Math.max(0, milliseconds);
  const days = Math.floor(remaining / DAY);
  const hours = Math.floor((remaining % DAY) / HOUR);
  const minutes = Math.floor((remaining % HOUR) / MINUTE);
  const seconds = Math.floor((remaining % MINUTE) / SECOND);
  return { days, hours, minutes, seconds, completed: remaining === 0 };
}

export function startCountdown({ targetMs, onTick, onCelebrate }) {
  let celebrated = false;
  let intervalId = null;

  const tick = () => {
    const state = splitTime(targetMs - Date.now());
    if (typeof onTick === "function") onTick(state);

    if (state.completed && !celebrated) {
      celebrated = true;
      if (typeof onCelebrate === "function") onCelebrate();
      if (intervalId !== null) window.clearInterval(intervalId);
    }
  };

  tick();
  if (!celebrated) intervalId = window.setInterval(tick, SECOND);

  return {
    stop() {
      if (intervalId !== null) window.clearInterval(intervalId);
      intervalId = null;
    },
    get hasCelebrated() {
      return celebrated;
    }
  };
}
