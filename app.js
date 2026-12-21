/const RSS_URL = "https://anchor.fm/s/deafe450/podcast/rss";
const episodeList = document.getElementById("episodeList");
const episodeStatus = document.getElementById("episodeStatus");
const audioPlayer = document.getElementById("audioPlayer");
const nowPlaying = document.getElementById("nowPlaying");
const playerBar = document.getElementById("playerBar");
const installBtn = document.getElementById("installBtn");
const iosBanner = document.getElementById("iosInstallBanner");
const dismissIosBanner = document.getElementById("dismissIosBanner");

// Tab switching
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = btn.dataset.tab;
    document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    const panel = document.getElementById(`tab-${target}`);
    if (panel) panel.classList.add("active");
  });
});

// Register service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// Install prompt handling
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (installBtn) installBtn.hidden = false;
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });
}

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
if (isIos && !isStandalone && iosBanner) {
  iosBanner.hidden = false;
}
if (dismissIosBanner && iosBanner) {
  dismissIosBanner.addEventListener("click", () => {
    iosBanner.hidden = true;
  });
}

// Load episodes automatically from Anchor/Spotify RSS
async function loadEpisodes() {
  if (!episodeStatus || !episodeList) return;
  episodeStatus.textContent = "Loading latest episodes…";
  episodeList.innerHTML = "";

  const sources = [
    () => fetch(RSS_URL).then((r) => (r.ok ? r.text() : Promise.reject())),
    () =>
      fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(RSS_URL)}`).then((r) =>
        r.ok ? r.text() : Promise.reject()
      ),
  ];

  let xmlText = null;
  for (const loader of sources) {
    try {
      xmlText = await loader();
      if (xmlText && xmlText.includes("<item>")) break;
    } catch (_) {}
  }

  if (!xmlText || !xmlText.includes("<item>")) {
    episodeStatus.innerHTML = `Couldn't auto-load the feed right now. <a href="https://www.sheltercatspod.com" target="_blank" rel="noopener">Listen on sheltercatspod.com</a>`;
    return;
  }

  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const items = Array.from(doc.querySelectorAll("item")).slice(0, 15);

  if (!items.length) {
    episodeStatus.textContent = "No episodes found in the feed.";
    return;
  }

  episodeStatus.textContent = "";
  items.forEach((item) => {
    const title = item.querySelector("title")?.textContent?.trim() || "Untitled Episode";
    const pubDateRaw = item.querySelector("pubDate")?.textContent?.trim() || "";
    const dateLabel = pubDateRaw
      ? new Date(pubDateRaw).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
      : "";
    const audioUrl = item.querySelector("enclosure")?.getAttribute("url") || "";
    const imgUrl =
      item.getElementsByTagName("itunes:image")[0]?.getAttribute("href") ||
      "./593697050_1455207446419977_5212663792237658914_n.JPEG";

    const li = document.createElement("li");
    li.className = "episode-card";
    li.innerHTML = `
      <img src="${imgUrl}" alt="" class="ep-art" loading="lazy" />
      <div class="ep-info">
        <div class="ep-title">${title}</div>
        <div class="ep-date">${dateLabel}</div>
      </div>
      ${audioUrl ? `<button type="button" class="play-btn" aria-label="Play ${title}">Play</button>` : ""}
    `;

    const playBtn = li.querySelector(".play-btn");
    if (playBtn && audioUrl) {
      playBtn.addEventListener("click", () => {
        audioPlayer.src = audioUrl;
        audioPlayer.play().catch(() => {});
        nowPlaying.textContent = title;
        playerBar.hidden = false;
      });
    }

    episodeList.appendChild(li);
  });
}

loadEpisodes();/ Tabs
