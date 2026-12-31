// Her three songs, played by YouTube's own embedded player. Nothing loads until she taps.
const songs = [
  { id: "Amq-qlqbjYA", title: "마지막처럼 (As If It's Your Last)", artist: "BLACKPINK" },
  { id: "6y70hwfVeVU", title: "Your Love", artist: "JISOO" },
  { id: "KEG7b851Ric", title: "Taste", artist: "Sabrina Carpenter" }
];
const $ = (s) => document.querySelector(s);
const box = $("#song-box");
const list = $("#song-list");
let current = -1;
let playing = false;
let frame = null;

function show(on) {
  playing = on;
  $("#us-player").setAttribute("aria-pressed", String(on));
  $("#mixtape").setAttribute("aria-pressed", String(on));
  $("#mixtape span").textContent = on ? "กำลังเล่น… กดเพื่อหยุด" : "กดฟังเพลงของเธอ";
  [...list.children].forEach((button, i) => button.setAttribute("aria-pressed", String(on && i === current)));
}
const send = (func) => frame?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: "" }), "*");

function play(index) {
  document.dispatchEvent(new Event("song-play"));
  if (index === current && frame) { send("playVideo"); show(true); return; }
  current = index;
  const song = songs[index];
  frame = document.createElement("iframe");
  frame.src = `https://www.youtube-nocookie.com/embed/${song.id}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`;
  frame.title = `${song.title} - ${song.artist}`;
  frame.allow = "autoplay; encrypted-media; picture-in-picture";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  const link = document.createElement("a");
  link.href = `https://www.youtube.com/watch?v=${song.id}`;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "เปิดใน YouTube";
  box.replaceChildren(frame, link);
  box.hidden = false;
  show(true);
}
function pause() {
  if (!playing) return;
  send("pauseVideo");
  show(false);
}
function toggle() {
  if (playing) pause();
  else play(Math.max(current, 0));
}

songs.forEach((song, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", "false");
  button.innerHTML = `<b></b><small></small>`;
  button.firstChild.textContent = song.title;
  button.lastChild.textContent = song.artist;
  button.addEventListener("click", () => (playing && current === i ? pause() : play(i)));
  list.append(button);
});
$("#us-player").addEventListener("click", toggle);
$("#mixtape").addEventListener("click", () => {
  toggle();
  if (playing) box.scrollIntoView({ block: "center" });
});
document.addEventListener("voice-play", pause);
