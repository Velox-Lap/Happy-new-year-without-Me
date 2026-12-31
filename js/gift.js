import { SITE_CONFIG } from "./config.js";

const $ = (s) => document.querySelector(s);
const root = document.documentElement;

/* Opening the gift also starts the song: the tap allows the browser to play it. */
$("#enter-experience").addEventListener("click", () => {
  if ($("#us-player").getAttribute("aria-pressed") !== "true") $("#us-player").click();
});

/* Countdown under the big note, and the surprise that opens at midnight. */
const target = Date.parse(SITE_CONFIG.targetISO);
const preview = ["midnight", "year"].includes(new URLSearchParams(window.location.search).get("preview"));
let timer = 0;
function watchMidnight() {
  const left = target - Date.now();
  if (preview || left <= 0) {
    $("#secret-locked").hidden = true;
    $("#secret-open").hidden = false;
    $("#after").hidden = false;
    document.dispatchEvent(new Event("after-midnight"));
    $("#wait-sub").textContent = "เที่ยงคืนแล้ว! เลื่อนลงไปดูของที่ซ่อนไว้ได้เลย ↓";
    $("#wait-clock").textContent = "";
    window.clearInterval(timer);
    return;
  }
  const total = Math.floor(left / 1000);
  const two = (n) => String(n).padStart(2, "0");
  $("#wait-clock").textContent = `อีก ${Math.floor(total / 3600)} ชม. ${two(Math.floor(total / 60) % 60)} นาที ${two(total % 60)} วินาที`;
}
timer = window.setInterval(watchMidnight, 1000);
watchMidnight();

/* Reply: the phone's own share sheet, or the clipboard. Nothing is sent by this page. */
$("#reply-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const text = $("#reply-text").value.trim();
  const status = $("#reply-status");
  if (!text) return $("#reply-text").focus();
  try {
    if (navigator.share) {
      await navigator.share({ text });
      status.textContent = "เปิดหน้าแชร์แล้ว ♡";
    } else {
      await navigator.clipboard.writeText(text);
      status.textContent = "คัดลอกแล้ว เอาไปวางในแชตได้เลย";
    }
  } catch (error) {
    if (error.name !== "AbortError") status.textContent = "ส่งไม่ได้ ลองคัดลอกข้อความเองนะ";
  }
});

/* Shortcuts and light mode. */
const sheet = $("#quick-sheet");
const opener = $("#quick-open");
const showSheet = (open) => { sheet.hidden = !open; opener.setAttribute("aria-expanded", String(open)); };
opener.addEventListener("click", () => showSheet(sheet.hidden));
sheet.addEventListener("click", (event) => { if (event.target.closest("a")) showSheet(false); });
document.addEventListener("keydown", (event) => { if (event.key === "Escape") showSheet(false); });
const lite = $("#lite-toggle");
function setLite(on) {
  root.classList.toggle("lite", on);
  lite.setAttribute("aria-pressed", String(on));
  lite.textContent = `โหมดเบาเครื่อง: ${on ? "เปิด" : "ปิด"}`;
}
let saved = false;
try { saved = localStorage.getItem("lite") === "1"; } catch { /* storage blocked */ }
setLite(saved);
lite.addEventListener("click", () => {
  const on = !root.classList.contains("lite");
  setLite(on);
  try { localStorage.setItem("lite", on ? "1" : "0"); } catch { /* storage blocked */ }
});

/* Preview links jump straight to the after-midnight part once the gift is opened. */
if (preview) {
  const jump = () => window.setTimeout(() => $("#secret").scrollIntoView({ behavior: "instant", block: "start" }), 1200);
  $("#enter-experience").addEventListener("click", jump);
  $("#skip-boot").addEventListener("click", jump);
}
