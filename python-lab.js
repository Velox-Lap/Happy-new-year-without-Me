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
const sceneInput = document.querySelector("#lab-scene");
const renderSourceLabel = document.querySelector("#lab-render-source");
const speedOutput = document.querySelector("#lab-speed-value");
const authForm = document.querySelector("#lab-auth-form");
const authInput = document.querySelector("#lab-access-key");
const authMessage = document.querySelector("#lab-auth-message");
const unlockButton = document.querySelector("#lab-unlock");
const lockPanel = document.querySelector("#lab-lock");
const workspace = document.querySelector("#lab-workspace");
const resetCodeButton = document.querySelector("#lab-reset-code");
const samplePicker = document.querySelector("#lab-sample");
const lineNumbers = document.querySelector("#lab-line-numbers");
const editorCount = document.querySelector("#lab-editor-count");
const copyCodeButton = document.querySelector("#lab-copy-code");
const copyOutputButton = document.querySelector("#lab-copy-output");
const outputState = document.querySelector("#lab-output-state");
const frameCountLabel = document.querySelector("#lab-frame-count");
const fpsLabel = document.querySelector("#lab-fps");
const framesLabel = document.querySelector("#lab-frames");
const runtimeLabel = document.querySelector("#lab-runtime");
const sessionLabel = document.querySelector("#lab-session-label");
const atmosphere = document.querySelector("#lab-atmosphere");

const TOKEN_KEY = "ny27-python-lab-session";
const SAMPLE_CODE = codeEditor.value;
const SAMPLES = {
  starter: SAMPLE_CODE,
  orbit: `import math

# Explore a point moving around a unit circle.
rotation_speed = 1.1
radius = 1.0

for step in range(8):
    angle = step * math.pi / 4
    x = radius * math.cos(angle)
    y = radius * math.sin(angle)
    print(f"point {step + 1}: ({x:.2f}, {y:.2f})")

print("Orbit calculation complete.")`,
  loop: `import math

# A bounded iteration study.
rotation_speed = 0.6
total = 0

for index in range(1, 11):
    value = index * index
    total += value
    print(f"step {index}: square = {value}")

print(f"Sum of squares: {total}")
print(f"sqrt(total): {math.sqrt(total):.2f}")`
};

let socket = null;
let objectUrl = null;
let heartbeatTimer = 0;
let statsTimer = 0;
let stoppedByUser = false;
let sessionToken = sessionStorage.getItem(TOKEN_KEY) || "";
let frameCount = 0;
let lastFrameAt = 0;
let frameSamples = [];
let sessionStartedAt = 0;
let sourceIsDirty = false;

function setStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
}
function writeConsole(message) {
  consoleOutput.textContent = message;
}
function writeCodeOutput(message) {
  codeOutput.textContent = message;
}
function setOutputState(message) {
  outputState.textContent = message;
}
function apiBase() {
  const hostname = window.location.hostname.toLowerCase();
  const productionHosts = (root.dataset.productionHosts || "new-year-exe-2027.vercel.app")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  const isVercelPreview = hostname.endsWith(".vercel.app") && !productionHosts.includes(hostname);
  const configuredBase = isVercelPreview
    ? root.dataset.apiBasePreview
    : root.dataset.apiBase;
  const raw = configuredBase?.trim();
  if (!raw) throw new Error("Python backend URL is not configured for this deployment.");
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
    setStatus("online", "READY");
    sessionLabel.textContent = "PRIVATE SESSION / AUTHENTICATED";
    writeConsole("Private runtime ready. Your source is local until you choose to execute it.");
    updateEditorMetrics();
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
function stopStats() {
  if (statsTimer) window.clearInterval(statsTimer);
  statsTimer = 0;
}
function stopStream(updateMessage = true) {
  stoppedByUser = true;
  stopHeartbeat();
  stopStats();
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
    setOutputState("IDLE");
    writeConsole("Renderer stopped. Your source remains in the editor.");
  }
}
function setFrame(blob) {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(blob);
  preview.src = objectUrl;
  preview.hidden = false;
  placeholder.hidden = true;
  frameCount += 1;
  frameCountLabel.textContent = String(frameCount).padStart(4, "0") + " FRAMES";
  framesLabel.textContent = String(frameCount).padStart(4, "0");
  const now = performance.now();
  if (lastFrameAt) {
    frameSamples.push(now - lastFrameAt);
    if (frameSamples.length > 24) frameSamples.shift();
    if (frameSamples.length >= 4) {
      const average = frameSamples.reduce((sum, value) => sum + value, 0) / frameSamples.length;
      fpsLabel.innerHTML = (1000 / average).toFixed(1) + "<small> FPS</small>";
    }
  }
  lastFrameAt = now;
}
function updateSessionAge() {
  if (!sessionStartedAt) return;
  const seconds = Math.max(0, Math.floor((Date.now() - sessionStartedAt) / 1000));
  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const remainder = String(seconds % 60).padStart(2, "0");
  runtimeLabel.textContent = minutes + ":" + remainder;
}
function updateEditorMetrics() {
  const lines = codeEditor.value.split("\n").length;
  const charCount = codeEditor.value.length;
  lineNumbers.textContent = Array.from({length: lines}, (_, index) => index + 1).join("\n");
  editorCount.textContent = lines + " LINES · " + charCount + " CHARS";
}
function markSourceDirty() {
  sourceIsDirty = codeEditor.value !== (SAMPLES[samplePicker.value] || SAMPLE_CODE);
  const marker = document.querySelector(".file-tab i");
  marker.classList.toggle("is-dirty", sourceIsDirty);
}
async function unlock(accessKey) {
  const response = await fetch(apiBase() + "/api/session", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({access_key: accessKey})
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || "Unable to unlock Python Lab.");
  if (!body.access_token || typeof body.access_token !== "string") {
    throw new Error("The backend returned an invalid session response.");
  }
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
    body: JSON.stringify({code: codeEditor.value})
  });
  const body = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearSession();
    throw new Error("Your Private Lab session expired.");
  }
  if (!response.ok) throw new Error(body.detail || "Python execution failed.");
  writeCodeOutput(body.output || "Program finished.");
  setOutputState("COMPLETED");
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
  const scene = sceneInput?.value === "kor-guller" ? "kor-guller" : "heart";
  const path = base.pathname.replace(/\/$/, "");
  const wsUrl = protocol + "//" + base.host + path + "/ws/heart?speed=" + encodeURIComponent(speed) + "&scene=" + encodeURIComponent(scene);

  stoppedByUser = false;
  frameCount = 0;
  frameSamples = [];
  lastFrameAt = 0;
  frameCountLabel.textContent = "0000 FRAMES";
  framesLabel.textContent = "0000";
  fpsLabel.innerHTML = "—<small> FPS</small>";
  sessionStartedAt = Date.now();
  updateSessionAge();
  statsTimer = window.setInterval(updateSessionAge, 1000);
  setStatus("running", "CONNECTING");
  setOutputState("STREAMING");
  writeConsole("Opening an authenticated WebSocket stream. First frame may take a moment while the renderer initializes.");
  runButton.disabled = true;
  stopButton.disabled = false;

  try {
    socket = new WebSocket(wsUrl, ["python-lab.v1", "py-lab." + sessionToken]);
  } catch (error) {
    stopStats();
    runButton.disabled = false;
    stopButton.disabled = true;
    setStatus("error", "CONNECTION ERROR");
    writeConsole(error.message || "The WebSocket connection could not be created.");
    return;
  }
  socket.binaryType = "blob";
  socket.onopen = () => {
    setStatus("running", "LIVE");
    stopHeartbeat();
    heartbeatTimer = window.setInterval(() => {
      if (socket && socket.readyState === WebSocket.OPEN) socket.send("ping");
    }, 20000);
    writeConsole("Renderer connected. Receiving server-generated JPEG frames.");
  };
  socket.onmessage = (event) => {
    if (event.data instanceof Blob) setFrame(event.data);
  };
  socket.onerror = () => {
    stopHeartbeat();
    stopStats();
    setStatus("error", "CONNECTION ERROR");
    setOutputState("STREAM ERROR");
    writeConsole("Could not reach the Python backend. Check the Render service and its allowed-origin configuration.");
  };
  socket.onclose = (event) => {
    stopHeartbeat();
    stopStats();
    socket = null;
    runButton.disabled = false;
    stopButton.disabled = true;
    if (stoppedByUser) return;
    if (event.code === 1008) {
      clearSession("Authentication required. Enter the shared access key.");
      return;
    }
    setStatus("error", "DISCONNECTED");
    setOutputState("DISCONNECTED");
    writeConsole("Connection closed (code " + event.code + "). Your code output is retained; start the stream again when ready.");
  };
}
async function runLab() {
  if (!sessionToken) {
    showWorkspace(false);
    authMessage.textContent = "Unlock the Private Lab before running Python.";
    return;
  }
  if (socket) stopStream(false);
  runButton.disabled = true;
  setStatus("running", "EXECUTING PYTHON");
  setOutputState("EXECUTING");
  writeCodeOutput("Executing source on the Python backend...");
  try {
    await executeSource();
    startStream();
  } catch (error) {
    runButton.disabled = false;
    if (!sessionToken) return;
    setStatus("error", "PYTHON ERROR");
    setOutputState("EXECUTION ERROR");
    writeCodeOutput(error.message || "Python execution failed.");
    writeConsole("The source was rejected or could not be executed. Review the error and run again.");
  }
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const temporary = document.createElement("textarea");
    temporary.value = text;
    temporary.setAttribute("readonly", "");
    temporary.style.position = "fixed";
    temporary.style.opacity = "0";
    document.body.appendChild(temporary);
    temporary.select();
    const copied = document.execCommand("copy");
    temporary.remove();
    return copied;
  }
}
function setButtonFeedback(button, successLabel) {
  const original = button.dataset.originalLabel || button.textContent;
  button.dataset.originalLabel = original;
  button.textContent = successLabel;
  window.setTimeout(() => { button.textContent = original; }, 1300);
}
function loadSample(name) {
  codeEditor.value = SAMPLES[name] || SAMPLE_CODE;
  updateEditorMetrics();
  markSourceDirty();
  writeCodeOutput("Loaded sample: " + name + ". Execute it to inspect the result.");
  setOutputState("READY");
}
function initAtmosphere() {
  if (!atmosphere || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const context = atmosphere.getContext("2d");
  if (!context) return;
  const particles = [];
  let width = 0;
  let height = 0;
  let animationId = 0;
  const count = Math.min(46, Math.max(18, Math.floor(window.innerWidth / 34)));
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    atmosphere.width = Math.floor(width * ratio);
    atmosphere.height = Math.floor(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function seed() {
    particles.length = 0;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 1.25 + .25,
        drift: Math.random() * .18 + .035,
        phase: Math.random() * Math.PI * 2,
        alpha: Math.random() * .28 + .08
      });
    }
  }
  function draw(time) {
    context.clearRect(0, 0, width, height);
    for (const point of particles) {
      const wave = Math.sin(time * .00025 + point.phase) * 8;
      point.y -= point.drift;
      if (point.y < -10) { point.y = height + 10; point.x = Math.random() * width; }
      context.beginPath();
      context.arc(point.x + wave, point.y, point.radius, 0, Math.PI * 2);
      context.fillStyle = "rgba(115,244,237," + point.alpha + ")";
      context.fill();
    }
    animationId = window.requestAnimationFrame(draw);
  }
  resize();
  seed();
  animationId = window.requestAnimationFrame(draw);
  window.addEventListener("resize", () => { resize(); seed(); }, {passive: true});
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.cancelAnimationFrame(animationId);
    else animationId = window.requestAnimationFrame(draw);
  });
}
authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const accessKey = authInput.value;
  if (!accessKey) return;
  unlockButton.disabled = true;
  authMessage.textContent = "VERIFYING PRIVATE CREDENTIALS...";
  try {
    await unlock(accessKey);
    authInput.value = "";
    showWorkspace(true);
    workspace.scrollIntoView({behavior: "smooth", block: "start"});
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
sceneInput?.addEventListener("change", () => {
  const isRose = sceneInput.value === "kor-guller";
  if (socket) stopStream();
  if (renderSourceLabel) renderSourceLabel.textContent = isRose ? "KOR_GULLER.PY" : "HEART_3D.PY";
  setOutputState("SCENE SELECTED");
  writeConsole(isRose
    ? "Kor Güller selected. Run Python to start the procedural ASCII bouquet renderer."
    : "3D heart selected. Run Python to start the multilingual heart renderer.");
});
codeEditor.addEventListener("input", () => {
  updateEditorMetrics();
  markSourceDirty();
});
codeEditor.addEventListener("scroll", () => {
  lineNumbers.scrollTop = codeEditor.scrollTop;
});
codeEditor.addEventListener("keydown", (event) => {
  if (event.key === "Tab") {
    event.preventDefault();
    const start = codeEditor.selectionStart;
    const end = codeEditor.selectionEnd;
    codeEditor.setRangeText("    ", start, end, "end");
    updateEditorMetrics();
    markSourceDirty();
  }
});
samplePicker.addEventListener("change", () => loadSample(samplePicker.value));
resetCodeButton.addEventListener("click", () => {
  loadSample(samplePicker.value);
  setButtonFeedback(resetCodeButton, "RESET ✓");
});
copyCodeButton.addEventListener("click", async () => {
  if (await copyText(codeEditor.value)) setButtonFeedback(copyCodeButton, "✓");
});
copyOutputButton.addEventListener("click", async () => {
  if (await copyText(codeOutput.textContent)) setButtonFeedback(copyOutputButton, "COPIED ✓");
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter" && !workspace.hidden) {
    event.preventDefault();
    runLab();
  }
});
window.addEventListener("pagehide", () => {
  stoppedByUser = true;
  stopHeartbeat();
  stopStats();
  if (socket) socket.close(1000, "Page closed");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
});

stopButton.disabled = true;
updateEditorMetrics();
if (sessionToken) showWorkspace(true);
else showWorkspace(false);
initAtmosphere();
