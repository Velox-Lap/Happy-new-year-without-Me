import { SITE_CONFIG } from "./config.js";

const $ = (s) => document.querySelector(s);
const preview = new URLSearchParams(window.location.search).get("preview");

/* One short letter a month. Edit the words freely. */
const letters = [
  "เริ่มปีใหม่แล้ว ค่อย ๆ ไปก็ได้ เค้าเป็นกำลังใจให้",
  "เดือนแห่งความรัก อย่าลืมใจดีกับตัวเองด้วยนะ",
  "ร้อนแล้วนะ ดื่มน้ำเยอะ ๆ พักบ้าง",
  "สุขสันต์วันสงกรานต์ ขอให้มีแต่เรื่องเย็นใจ",
  "ผ่านมาเกือบครึ่งทางแล้ว เก่งมากจริง ๆ",
  "ครึ่งปีแล้ว มีอะไรอยากเล่าให้ฟังบ้างไหม",
  "ฝนตกก็พกร่มด้วย ไม่อยากให้ไม่สบาย",
  "เหนื่อยได้ ไม่เป็นไร พรุ่งนี้ค่อยลุยต่อ",
  "เหลืออีกแค่สามเดือน อะไรที่อยากลอง ลองเลย",
  "ลมเปลี่ยนแล้ว ดูแลตัวเองดี ๆ นะ",
  "ขอบคุณที่เป็นเธอ มาตลอดทั้งปี",
  "จะหมดปีอีกแล้ว ภูมิใจในตัวเองได้เลยนะ"
];
const names = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

/* How many envelopes may open, by Bangkok date. ?preview=year opens them all for checking. */
function openCount() {
  if (preview === "year") return 12;
  const [year, month] = new Date().toLocaleDateString("en-CA", { timeZone: SITE_CONFIG.timezone }).split("-").map(Number);
  if (year > SITE_CONFIG.targetYear) return 12;
  if (year < SITE_CONFIG.targetYear) return preview === "midnight" ? 1 : 0;
  return month;
}

function buildMonths() {
  const count = openCount();
  $("#months").replaceChildren(...names.map((name, i) => {
    const button = document.createElement("button");
    button.type = "button";
    const locked = i >= count;
    button.textContent = `${locked ? "🔒" : "✉"} ${name}`;
    button.classList.toggle("is-locked", locked);
    button.addEventListener("click", () => {
      $("#month-letter").textContent = locked ? `ซองนี้เปิดได้ตอนถึงเดือน ${name} นะ` : letters[i];
      if (!locked) button.textContent = `♡ ${name}`;
    });
    return button;
  }));
}
document.addEventListener("after-midnight", buildMonths);
if (!$("#after").hidden) buildMonths();

/* Sunrise starts when it comes into view. */
new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  entry.target.classList.add("is-up");
  observer.disconnect();
}, { threshold: 0.4 }).observe($("#sunrise"));

/* Goals become a picture she can keep. */
const card = $("#goals-card");
$("#goals-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const goals = [...event.currentTarget.querySelectorAll("input")].map((input) => input.value.trim()).filter(Boolean);
  const status = $("#goals-status");
  if (!goals.length) { status.textContent = "พิมพ์อย่างน้อยหนึ่งข้อก่อนนะ"; return; }
  await document.fonts.load('40px Mali').catch(() => {});
  const g = card.getContext("2d");
  g.fillStyle = "#14223f";
  g.fillRect(0, 0, 720, 900);
  g.fillStyle = "#fffaf0";
  g.fillRect(40, 40, 640, 820);
  g.fillStyle = "#17274a";
  g.textAlign = "center";
  g.font = "bold 76px Mali, sans-serif";
  g.fillText("2027", 360, 160);
  g.font = "36px Mali, sans-serif";
  g.fillText("ปีนี้ฉันอยาก…", 360, 230);
  goals.forEach((goal, i) => {
    let size = 40;
    do { g.font = `${size}px Mali, sans-serif`; size -= 2; } while (g.measureText(`♡ ${goal}`).width > 580 && size > 18);
    g.fillText(`♡ ${goal}`, 360, 370 + i * 130);
  });
  g.font = "28px Mali, sans-serif";
  g.fillText("ค่อย ๆ ทำไปนะ", 360, 800);
  card.hidden = false;
  card.toBlob(async (blob) => {
    if (!blob) return;
    const file = new File([blob], "my-2027.png", { type: "image/png" });
    try {
      if (window.matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }
      status.textContent = "ได้การ์ดแล้ว ♡";
    } catch { status.textContent = "กดค้างที่รูปเพื่อบันทึกได้นะ"; }
  });
});
