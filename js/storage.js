const STORAGE_KEY = "new-year-exe-2027:v1";

function emptyState() {
  return { completedMissions: [] };
}

function readState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.completedMissions)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return emptyState();
    }

    return {
      completedMissions: parsed.completedMissions.filter((item) => typeof item === "string")
    };
  } catch {
    try { window.localStorage.removeItem(STORAGE_KEY); } catch { /* Storage may be unavailable. */ }
    return emptyState();
  }
}

function writeState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function createStorage() {
  let state = readState();

  return {
    getCompletedMissions() {
      return [...state.completedMissions];
    },
    setMissionComplete(id, completed) {
      if (typeof id !== "string" || !id) return false;
      const next = new Set(state.completedMissions);
      if (completed) next.add(id);
      else next.delete(id);
      state = { completedMissions: [...next] };
      return writeState(state);
    },
    resetMissions() {
      state = emptyState();
      return writeState(state);
    }
  };
}
