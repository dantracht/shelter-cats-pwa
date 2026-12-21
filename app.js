// Tabs
const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.tab;
    tabs.forEach((t) => t.classList.toggle("active", t === tab));
    panels.forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
  });
});

// Service Worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

// Install prompt (Android/Chrome) + iOS Safari helper
let deferredPrompt = null;
const installBtn = document.getElementById("installBtn");
const iosBanner = document.getElementById("iosInstallBanner");
const dismissIos = document.getElementById("dismissIosBanner");

const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

const isIosSafari =
  /iphone|ipad|ipod/i.test(navigator.userAgent) &&
  /safari/i.test(navigator.userAgent) &&
  !/crios|fxios/i.test(navigator.userAgent);

if (!isStandalone && isIosSafari && !localStorage.getItem("iosBannerDismissed")) {
  iosBanner.hidden = false;
}

dismissIos?.addEventListener("click", () => {
  iosBanner.hidden = true;
  localStorage.setItem("iosBannerDismissed", "1");
});

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (!isStandalone) installBtn.hidden = false;
});

installBtn?.addEventListener("click", async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBtn.hidden = true;
});

window.addEventListener("appinstalled", () => {
  installBtn.hidden = true;
  iosBanner.hidden = true;
});

// RSS feed loader
const rssForm = document.getElementById("rssForm");
const rssInput = document.getElementById("rssInput");
const episodeList = document.getElementById("episodeList");
const episodeStatus = document.getElementById("episodeStatus");
const playerBar = document.getElementById("playerBar");
const audioPlayer = document.getElementById("audioPlayer");
const nowPlaying = document.getElementById("nowPlaying");

const savedFeed = localStorage.getItem("shelterCatsRss");
if (savedFeed) {
  rssInput.value = savedFeed;
  loadEpisodes(savedFeed);
}

rssForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const feedUrl = rssInput.value.trim();
  if (!feedUrl) return;
  localStorage.setItem("shelterCatsRss", feedUrl);
  loadEpisodes(feedUrl);
});

async function loadEpisodes(feedUrl) {
  episodeStatus.textContent = "Loading episodes...";
  episodeList.innerHTML = "";
  try {
    const res = await fetch(feedUrl);
    if (!res.ok) throw new Error("Feed fetch failed");
    const xmlText = await res.text();
    const doc = new DOMParser().parseFromString(xmlText, "application/xml");
    const items = [...doc.querySelectorAll("item")].slice(0, 15);

    if (!items.length) {
      episodeStatus.textContent = "No episodes found in that RSS feed.";
      return;
    }

    episodeStatus.textContent = `Showing ${items.length} recent episodes.`;
    items.forEach((item) => {
      const title = item.querySelector("title")?.textContent?.trim() || "Episode";
      const enclosure = item.querySelector("enclosure")?.getAttribute("url");

      const li = document.createElement("li");
      li.className = "episode-item";

      const label = document.createElement("span");
      label.textContent = title;
      li.appendChild(label);

      if (enclosure) {
        const playBtn = document.createElement("button");
        playBtn.type = "button";
        playBtn.className = "btn";
        playBtn.textContent = "Play";
        playBtn.addEventListener("click", () => {
          audioPlayer.src = enclosure;
          nowPlaying.textContent = title;
          playerBar.hidden = false;
          audioPlayer.play().catch(() => {});
        });
        li.appendChild(playBtn);
      }

      episodeList.appendChild(li);
    });
  } catch {
    episodeStatus.textContent =
      "Could not read that RSS feed directly in the browser (CORS). Use your host/podcast player link or a CORS-enabled feed proxy.";
  }
}
