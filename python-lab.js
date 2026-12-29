const root = document.querySelector("[data-python-lab]");
const preview = document.querySelector("#lab-frame");
const placeholder = document.querySelector("#lab-placeholder");
const status = document.querySelector("#lab-status");
const consoleOutput = document.querySelector("#lab-console");
const runButton = document.querySelector("#lab-run");
const stopButton = document.querySelector("#lab-stop");
const speedInput = document.querySelector("#lab-speed");
const speedOutput = document.querySelector("#lab-speed-value");

let socket = null;
let objectUrl = null;
let reconnectTimer = 0;
let stoppedByUser = false;

function setStatus(state, message) {
  status.dataset.state = state;
  status.textContent = message;
}

function writeConsole(message) {
  consoleOutput.textContent = message;
}

function setFrame(blob) {
  if (objectUrl) URL.revokeObjectURL(objectUrl);
  objectUrl = URL.createObjectURL(blob);
  preview.src = objectUrl;
  preview.hidden = false;
  placeholder.hidden = true;
}

function endpoint() {
  const raw = root.dataset.apiBase?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return null;
    return url;
  } catch {
    return null;
  }
}

function stopLab(message = "Renderer stopped.") {
  stoppedByUser = true;
  window.clearTimeout(reconnectTimer);
  if (socket) {
    socket.onclose = null;
    socket.onerror = null;
    socket.close(1000, "Stopped by visitor");
    socket = null;
  }
  runButton.disabled = false;
  stopButton.disabled = true;
  setStatus("online", "READY");
  writeConsole(message);
}

function runLab() {
  const base = endpoint();
  if (!base) {
    setStatus("error", "BACKEND NOT CONFIGURED");
    writeConsole("Python backend URL has not been configured yet. Deploy services/python-lab, then set data-api-base in python-lab.html.");
    return;
  }

  stoppedByUser = false;
  if (socket) socket.close();
  const protocol = base.protocol === "https:" ? "wss:" : "ws:";
  const speed = Math.max(0.1, Math.min(2, Number(speedInput.value) || 0.8));
  const wsUrl = protocol + "//" + base.host + base.pathname.replace(/\/$/, "") + "/ws/heart?speed=" + speed;

  setStatus("running", "CONNECTING");
  writeConsole("Connecting to Python 3.11 renderer...");
  runButton.disabled = true;
  stopButton.disabled = false;

  try {
    socket = new WebSocket(wsUrl);
    socket.binaryType = "blob";
    socket.onopen = () => {
      setStatus("running", "LIVE");
      writeConsole("Python renderer connected. Streaming live frames at up to 10 FPS.");
    };
    socket.onmessage = (event) => {
      if (event.data instanceof Blob) setFrame(event.data);
    };
    socket.onerror = () => {
      setStatus("error", "CONNECTION ERROR");
      writeConsole("Could not reach the Python backend. Check its deployment status and allowed origins.");
    };
    socket.onclose = (event) => {
      socket = null;
      runButton.disabled = false;
      stopButton.disabled = true;
      if (stoppedByUser) return;
      setStatus("error", "DISCONNECTED");
      writeConsole("Connection closed (code " + event.code + "). Start again when the backend is available.");
    };
  } catch (error) {
    runButton.disabled = false;
    stopButton.disabled = true;
    setStatus("error", "START FAILED");
    writeConsole(error.message || "Unable to start the renderer.");
  }
}

runButton.addEventListener("click", runLab);
stopButton.addEventListener("click", () => stopLab());
speedInput.addEventListener("input", () => {
  speedOutput.value = Number(speedInput.value).toFixed(1) + "×";
});
window.addEventListener("pagehide", () => {
  stoppedByUser = true;
  if (socket) socket.close(1000, "Page closed");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
});
setStatus("offline", "BACKEND NOT CONFIGURED");
stopButton.disabled = true;
