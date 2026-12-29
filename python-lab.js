const root = document.querySelector("[data-python-lab]");
const preview = document.querySelector("#lab-frame");
const placeholder = document.querySelector("#lab-placeholder");
const status = document.querySelector("#lab-status");
const consoleOutput = document.querySelector("#lab-console");
const codeOutput = document.querySelector("#lab-code-output");
const codeEditor = document.querySelector("#lab-code");
const runButton = document.querySelector("#lab-run");
const stopButton = document.querySelector("#lab-stop");
const speedInput = document.querySelector("#lab-speed");
const speedOutput = document.querySelector("#lab-speed-value");
const authForm = document.querySelector("#lab-auth-form");
const authInput = document.querySelector("#lab-access-key");
const authMessage = document.querySelector("#lab-auth-message");
const unlockButton = document.querySelector("#lab-unlock");
const lockPanel = document.querySelector("#lab-lock");
const workspace = document.querySelector("#lab-workspace");
const resetCodeButton = document.querySelector("#lab-reset-code");

const TOKEN_KEY = "ny27-python-lab-session";
const SAMPLE_CODE = codeEditor.value;
let socket = null;
let objectUrl = null;
let heartbeatTimer = 0;
let stoppedByUser = false;
let sessionToken = sessionStorage.getItem(TOKEN_KEY) || "";

function setStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
}
function writeConsole(message) { consoleOutput.textContent = message; }
function writeCodeOutput(message) { codeOutput.textContent = message; }
function setFrame(blob) {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(blob);
  preview.src = objectUrl;
  preview.hidden = false;
  placeholder.hidden = true;
}
function apiBase() {
  const raw = root.dataset.apiBase?.trim();
  if (!raw) throw new Error("Python backend URL is not configured.");
  const url = new URL(raw);
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("Python backend must use HTTPS.");
  }
  return url.href.replace(/\/$/, "");
}
function showWorkspace(unlocked) {
  lockPanel.hidden = unlocked;
  workspace.hidden = !unlocked;
  if (unlocked) {
    setStatus("online", "AUTHENTICATED");
    writeConsole("Private Python runtime is unlocked. Run the sample program to begin.");
  }
}
function clearSession(message = "Session expired. Enter the access key again.") {
  sessionToken = "";
  sessionStorage.removeItem(TOKEN_KEY);
  stopStream(false);
  showWorkspace(false);
  authMessage.textContent = message;
  authInput.focus();
}
function stopHeartbeat() {
  if (heartbeatTimer) window.clearInterval(heartbeatTimer);
  heartbeatTimer = 0;
}
function stopStream(updateMessage = true) {
  stoppedByUser = true;
  stopHeartbeat();
  if (socket) {
    const active = socket;
    socket = null;
    active.onclose = null;
    active.onerror = null;
    active.close(1000, "Stopped by user");
  }
  runButton.disabled = false;
  stopButton.disabled = true;
  if (updateMessage) {
    setStatus("online", "READY");
    writeConsole("Python renderer stopped.");
  }
}
async function unlock(accessKey) {
  const base = apiBase();
  const response = await fetch(base + "/api/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ access_key: accessKey })
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || "Unable to unlock Python Lab.");
  sessionToken = body.access_token;
  sessionStorage.setItem(TOKEN_KEY, sessionToken);
}
async function executeSource() {
  const response = await fetch(apiBase() + "/api/run", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + sessionToken
    },
    body: JSON.stringify({ code: codeEditor.value })
  });
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearSession();
    throw new Error("Your Private Lab session expired.");
  }
  if (!response.ok) throw new Error(body.detail || "Python execution failed.");
  writeCodeOutput(body.output || "Program finished.");
  if (Number.isFinite(body.rotation_speed)) {
    speedInput.value = String(body.rotation_speed);
    speedOutput.value = body.rotation_speed.toFixed(1) + "×";
  }
  return body;
}
function startStream() {
  const base = new URL(apiBase());
  const protocol = base.protocol === "https:" ? "wss:" : "ws:";
  const speed = Math.max(0.1, Math.min(2, Number(speedInput.value) || 0.8));
  const wsUrl = protocol + "//" + base.host + base.pathname.replace(/\/$/, "") + "/ws/heart?speed=" + speed;

  stoppedByUser = false;
  setStatus("running", "CONNECTING");
  writeConsole("Starting Python renderer and requesting realtime frames...");
  runButton.disabled = true;
  stopButton.disabled = false;

  socket = new WebSocket(wsUrl, ["python-lab.v1", "py-lab." + sessionToken]);
  socket.binaryType = "blob";
  socket.onopen = () => {
    setStatus("running", "LIVE");
    stopHeartbeat();
    heartbeatTimer = window.setInterval(() => {
      if (socket && socket.readyState === WebSocket.OPEN) socket.send("ping");
    }, 20000);
    writeConsole("Authenticated Python renderer connected. Streaming up to 8 FPS.");
  };
  socket.onmessage = (event) => {
    if (event.data instanceof Blob) setFrame(event.data);
  };
  socket.onerror = () => {
    stopHeartbeat();
    setStatus("error", "CONNECTION ERROR");
    writeConsole("Could not reach the Python backend. Check the Render service and allowed origins.");
  };
  socket.onclose = (event) => {
    stopHeartbeat();
    socket = null;
    runButton.disabled = false;
    stopButton.disabled = true;
    if (stoppedByUser) return;
    if (event.code === 1008) {
      clearSession("Authentication required. Enter the shared access key.");
      return;
    }
    setStatus("error", "DISCONNECTED");
    writeConsole("Connection closed (code " + event.code + "). Start again when the backend is available.");
  };
}
async function runLab() {
  if (!sessionToken) {
    showWorkspace(false);
    authMessage.textContent = "Unlock the Private Lab before running Python.";
    return;
  }
  try {
    runButton.disabled = true;
    setStatus("running", "EXECUTING PYTHON");
    writeCodeOutput("Executing Python source on the backend...");
    await executeSource();
    startStream();
  } catch (error) {
    runButton.disabled = false;
    if (!sessionToken) return;
    setStatus("error", "PYTHON ERROR");
    writeCodeOutput(error.message || "Python execution failed.");
    writeConsole("Python source was not executed. Fix the error and run again.");
  }
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const accessKey = authInput.value;
  if (!accessKey) return;
  unlockButton.disabled = true;
  authMessage.textContent = "Verifying private access...";
  try {
    await unlock(accessKey);
    authInput.value = "";
    showWorkspace(true);
  } catch (error) {
    authMessage.textContent = error.message || "Access denied.";
  } finally {
    unlockButton.disabled = false;
  }
});
runButton.addEventListener("click", runLab);
stopButton.addEventListener("click", () => stopStream());
speedInput.addEventListener("input", () => {
  speedOutput.value = Number(speedInput.value).toFixed(1) + "×";
});
resetCodeButton.addEventListener("click", () => {
  codeEditor.value = SAMPLE_CODE;
  writeCodeOutput("Sample Python program restored.");
});
window.addEventListener("pagehide", () => {
  stoppedByUser = true;
  stopHeartbeat();
  if (socket) socket.close(1000, "Page closed");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
});

stopButton.disabled = true;
if (sessionToken) showWorkspace(true);
else showWorkspace(false);
