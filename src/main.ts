import "./style.css";
import gsap from "gsap";
import { DISTRICTS, SEARCH_TARGETS, SITES, type DistrictId, type Site } from "./catalog";
import { CityAudio } from "./audio";
import { decodeCity, encodeCity, shareUrl } from "./share";
import { isValidEmail, loadCustomSites, loadPins, loadWaitlistEmail, loadWaitlistName, makeCustomSite, saveCustomSites, savePins, saveWaitlistEmail } from "./storage";
import { mountLogo, preloadBrandLogos } from "./logos";
import { isThemeId, type ThemeId } from "./theme";
import { CityWorld } from "./world";
import { answerSaintAi, grokAskUrl } from "./saint-ai";
import { GenesisIntro } from "./intro";
import { mountSaintWordmark } from "./saint-logo";
import { SAINT_SOCIAL_GROUPS } from "./socials";
import { siInstagram, siSnapchat, siTiktok, siX, siYoutube, type SimpleIcon } from "simple-icons";
import { waitlistApiAvailable, waitlistApiUrl } from "./waitlist-api";

gsap.ticker.lagSmoothing(0);

function must<T extends Element>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Saint Industry UI failed to mount (${selector}).`);
  return node;
}

const canvas = must<HTMLCanvasElement>("#webgl");
const introCanvas = must<HTMLCanvasElement>("#intro-gl");
const introRoot = must<HTMLElement>("#intro");
const skipIntroBtn = must<HTMLButtonElement>("#skip-intro");
const introSoundBtn = must<HTMLButtonElement>("#intro-sound");
const brandWordmark = must<HTMLElement>("#brand-wordmark");
const gateWordmark = must<HTMLElement>("#gate-wordmark");
const flash = must<HTMLDivElement>("#flash");
const gateBack = must<HTMLElement>("#gate-back");
const enterSaint = must<HTMLButtonElement>("#enter-saint");
const flyTitle = must<HTMLElement>("#fly-title");
const hudTop = must<HTMLElement>("#hud-top");
const worldSwitcher = must<HTMLElement>("#world-switcher");
const dock = must<HTMLElement>("#dock");
const directoryNote = must<HTMLElement>("#directory-note");
const searchInput = must<HTMLInputElement>("#search-input");
const searchResults = must<HTMLElement>("#search-results");
const pinFilter = must<HTMLButtonElement>("#pin-filter");
const addSiteBtn = must<HTMLButtonElement>("#add-site");
const card = must<HTMLElement>("#preview-card");
const cardLogo = must<HTMLElement>("#card-logo");
const hqLogo = must<HTMLElement>("#hq-logo");
const cardClose = must<HTMLButtonElement>("#card-close");
const cardKicker = must<HTMLElement>("#card-kicker");
const cardName = must<HTMLElement>("#card-name");
const cardTagline = must<HTMLElement>("#card-tagline");
const cardDomain = must<HTMLElement>("#card-domain");
const cardVisit = must<HTMLAnchorElement>("#card-visit");
const cardPin = must<HTMLButtonElement>("#card-pin");
const grokAsk = must<HTMLFormElement>("#grok-ask");
const grokInput = must<HTMLInputElement>("#grok-input");
const toast = must<HTMLElement>("#toast");
const toastText = must<HTMLElement>("#toast-text");
const toastLink = must<HTMLAnchorElement>("#toast-link");
const soundToggle = must<HTMLButtonElement>("#sound-toggle");
const shareBtn = must<HTMLButtonElement>("#share-city");
const addModal = must<HTMLElement>("#add-modal");
const addForm = must<HTMLFormElement>("#add-form");
const addName = must<HTMLInputElement>("#add-name");
const addUrl = must<HTMLInputElement>("#add-url");
const addWorld = must<HTMLSelectElement>("#add-world");
const addError = must<HTMLElement>("#add-error");
const addCancel = must<HTMLButtonElement>("#add-cancel");
const saintAiBtn = must<HTMLButtonElement>("#saint-ai-btn");
const saintAi = must<HTMLElement>("#saint-ai");
const saintAiClose = must<HTMLButtonElement>("#saint-ai-close");
const saintAiLog = must<HTMLElement>("#saint-ai-log");
const saintAiForm = must<HTMLFormElement>("#saint-ai-form");
const saintAiInput = must<HTMLInputElement>("#saint-ai-input");
const saintAiGrok = must<HTMLAnchorElement>("#saint-ai-grok");
const hqCard = must<HTMLElement>("#hq-card");
const hqClose = must<HTMLButtonElement>("#hq-close");
const waitlistForm = must<HTMLFormElement>("#waitlist-form");
const waitlistName = must<HTMLInputElement>("#waitlist-name");
const waitlistEmail = must<HTMLInputElement>("#waitlist-email");
const waitlistStatus = must<HTMLElement>("#waitlist-status");
const waitlistCount = must<HTMLElement>("#waitlist-count");
const waitlistAdminBtn = must<HTMLButtonElement>("#waitlist-admin-btn");
const waitlistAdmin = must<HTMLElement>("#waitlist-admin");
const waitlistAdminClose = must<HTMLButtonElement>("#waitlist-admin-close");
const waitlistAdminKey = must<HTMLInputElement>("#waitlist-admin-key");
const waitlistAdminLoad = must<HTMLButtonElement>("#waitlist-admin-load");
const waitlistAdminCsv = must<HTMLButtonElement>("#waitlist-admin-csv");
const waitlistAdminList = must<HTMLElement>("#waitlist-admin-list");
const zoomHud = must<HTMLElement>("#zoom-hud");
const zoomIn = must<HTMLButtonElement>("#zoom-in");
const zoomOut = must<HTMLButtonElement>("#zoom-out");
const zoomOverview = must<HTMLButtonElement>("#zoom-overview");
const socialsHud = must<HTMLElement>("#socials-hud");
const socialsBtn = must<HTMLButtonElement>("#socials-btn");
const socialsFan = must<HTMLElement>("#socials-fan");

const labels = document.createElement("div");
labels.id = "labels";
document.querySelector("#app")?.append(labels);

const audio = new CityAudio();
let pins = loadPins();
let customSites = loadCustomSites();
let pinnedOnly = false;
let entered = false;
let toastTimer = 0;
let searchTimer = 0;
let activeCard: Site | null = null;
const storedTheme = localStorage.getItem("saint-industry-theme");
let theme: ThemeId = isThemeId(storedTheme) ? storedTheme : storedTheme === "neon" ? "night" : "day";

function restoreSharedCity(): void {
  const encoded = new URLSearchParams(window.location.search).get("city");
  if (!encoded) return;
  const shared = decodeCity(encoded);
  if (!shared) return;
  pins = [...new Set([...pins, ...shared.pins])];
  for (const item of shared.custom) {
    const exists = customSites.some((site) => site.url === item.url && site.name === item.name);
    if (exists) continue;
    const site = makeCustomSite(item);
    if (site) customSites.push(site);
  }
  savePins(pins);
  saveCustomSites(customSites);
}

restoreSharedCity();

function showToast(message: string, link?: string): void {
  toastText.textContent = message;
  if (link) {
    toastLink.href = link;
    toastLink.textContent = link;
    toastLink.classList.remove("hidden");
  } else {
    toastLink.classList.add("hidden");
  }
  toast.classList.remove("hidden");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.add("hidden"), 4200);
}

function hideCard(): void {
  card.classList.add("hidden");
  grokAsk.classList.add("hidden");
  hqCard.classList.add("hidden");
  activeCard = null;
}

async function refreshWaitlistCount(): Promise<void> {
  if (!waitlistApiAvailable()) {
    waitlistCount.textContent = "Waitlist: —";
    return;
  }
  try {
    const response = await fetch(waitlistApiUrl("/api/waitlist/count"));
    if (!response.ok) {
      waitlistCount.textContent = "Waitlist: —";
      return;
    }
    const data = (await response.json()) as { count?: unknown };
    waitlistCount.textContent = typeof data.count === "number" ? `Waitlist: ${data.count}` : "Waitlist: —";
  } catch {
    waitlistCount.textContent = "Waitlist: —";
  }
}

function showHqCard(): void {
  hideCard();
  mountLogo(hqLogo, "saint", "Saint Industry");
  const savedEmail = loadWaitlistEmail();
  const savedName = loadWaitlistName();
  if (savedName) waitlistName.value = savedName;
  if (savedEmail) {
    waitlistEmail.value = savedEmail;
    waitlistStatus.textContent = "You are on the waitlist.";
  } else {
    waitlistStatus.textContent = "";
  }
  hqCard.classList.remove("hidden");
  void refreshWaitlistCount();
}

function placeCard(point: { x: number; y: number } | null): void {
  if (window.innerWidth <= 720) return;
  const x = Math.min(window.innerWidth - 340, Math.max(16, (point?.x ?? window.innerWidth / 2) + 18));
  const y = Math.min(window.innerHeight - 280, Math.max(72, (point?.y ?? window.innerHeight / 2) - 40));
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
}

function showCard(site: Site, point: { x: number; y: number } | null): void {
  hqCard.classList.add("hidden");
  activeCard = site;
  const district = DISTRICTS.find((item) => item.id === site.district);
  mountLogo(cardLogo, site.id, site.name);
  cardKicker.textContent = district?.name ?? "Headquarters";
  cardName.textContent = site.name;
  cardTagline.textContent = site.tagline;
  cardDomain.textContent = site.domain;
  cardVisit.href = site.url;
  cardVisit.textContent = "Visit Website";
  cardPin.textContent = pins.includes(site.id) ? "Pinned" : "Pin";
  grokAsk.classList.toggle("hidden", site.id !== "grok");
  placeCard(point);
  card.classList.remove("hidden");
}

function openSite(site: Site): void {
  world.pulse(site.id);
  showToast(`Opening ${site.name}`, site.url);
  window.open(site.url, "_blank", "noopener,noreferrer");
}

function handleSelect(site: Site, point: { x: number; y: number }): void {
  if (!entered) return;
  world.pulse(site.id);
  showCard(site, point);
}

await preloadBrandLogos([...SITES, ...customSites].map((site) => site.id));

const world = new CityWorld(canvas, labels, [...SITES, ...customSites], {
  onHover: () => {},
  onSelect: handleSelect,
  onTower: () => {
    audio.unlock();
    audio.resonant();
    if (entered) showHqCard();
  },
  onAmbient: () => {},
});

world.setPinned(pins);
world.setTheme(theme);
document.body.dataset.theme = theme;

function revealFlyTitle(): void {
  flyTitle.classList.add("show");
  window.setTimeout(() => flyTitle.classList.remove("show"), 1800);
}

let introStarted = false;
let intro: GenesisIntro | null = null;
let introAmbient = 0;

async function hideGate(): Promise<void> {
  gateBack.classList.add("leaving");
  await new Promise((resolve) => window.setTimeout(resolve, 420));
  gateBack.classList.add("hidden");
}

async function revealCity(immediate = false): Promise<void> {
  if (entered) return;
  entered = true;
  audio.unlock();
  audio.chime();
  world.resume();
  document.body.classList.add("entered");
  document.body.classList.remove("intro");
  skipIntroBtn.classList.add("hidden");
  window.clearInterval(introAmbient);
  gsap.to(flash, { opacity: 0.72, duration: 0.55, yoyo: true, repeat: 1, ease: "sine.inOut" });
  window.setTimeout(revealFlyTitle, 400);
  await world.enterCity(immediate);
  flyTitle.classList.remove("show");
  hudTop.classList.remove("hidden");
  worldSwitcher.classList.remove("hidden");
  dock.classList.remove("hidden");
  directoryNote.classList.remove("hidden");
  saintAiBtn.classList.remove("hidden");
  zoomHud.classList.remove("hidden");
  socialsHud.classList.remove("hidden");
  world.setLabelsVisible(true);
}

async function beginIntro(): Promise<void> {
  if (entered || introStarted) return;
  introStarted = true;
  audio.unlock();
  audio.chime();
  await hideGate();
  intro = new GenesisIntro(introCanvas, introRoot, {
    onComplete: () => {
      void revealCity(false);
    },
    onChime: () => audio.chime(),
    onWhoosh: () => {
      audio.whoosh();
      audio.thunder();
    },
  });
  intro.start();
  skipIntroBtn.classList.remove("hidden");
  introSoundBtn.classList.remove("hidden");
  window.clearInterval(introAmbient);
  introAmbient = window.setInterval(() => audio.chime(), 4800);
}

async function skipToCity(): Promise<void> {
  if (entered) return;
  if (!introStarted) {
    introStarted = true;
    await hideGate();
  }
  window.clearInterval(introAmbient);
  intro?.skip();
  await revealCity(true);
}

function togglePin(site: Site): void {
  if (pins.includes(site.id)) pins = pins.filter((id) => id !== site.id);
  else pins = [...pins, site.id];
  savePins(pins);
  world.setPinned(pins);
  if (activeCard?.id === site.id) cardPin.textContent = pins.includes(site.id) ? "Pinned" : "Pin";
}

function matchingSites(query: string): Site[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return world.allSites().filter((site) => site.name.toLowerCase().includes(q) || site.domain.includes(q));
}

function renderSearch(query: string): void {
  const q = query.trim();
  searchResults.replaceChildren();
  if (!q) {
    searchResults.classList.add("hidden");
    return;
  }
  const matches = matchingSites(q).slice(0, 6);
  for (const site of matches) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${site.name} · ${site.domain}`;
    button.addEventListener("click", () => {
      searchResults.classList.add("hidden");
      searchInput.value = site.name;
      world.flyTo(site);
      showCard(site, { x: window.innerWidth / 2, y: window.innerHeight / 2 });
    });
    searchResults.append(button);
  }
  for (const target of SEARCH_TARGETS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "search-chip";
    button.textContent = `Search ${target.name} for “${q}”`;
    button.addEventListener("click", () => {
      const href = target.href(q);
      showToast(`Searching ${target.name}`, href);
      window.open(href, "_blank", "noopener,noreferrer");
    });
    searchResults.append(button);
  }
  searchResults.classList.remove("hidden");
  const first = matches[0];
  if (first) {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => world.flyTo(first), 180);
  }
}

function setTheme(next: ThemeId): void {
  theme = next;
  localStorage.setItem("saint-industry-theme", next);
  document.body.dataset.theme = next;
  world.setTheme(next);
  document.querySelectorAll<HTMLButtonElement>(".theme-btn").forEach((button) => {
    const on = button.dataset.theme === next;
    button.classList.toggle("active", on);
    button.setAttribute("aria-pressed", String(on));
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute("content", next === "day" ? "#eef3f8" : "#121418");
}

function syncSoundButton(): void {
  const label = audio.enabled ? "Sound On" : "Sound Off";
  soundToggle.textContent = label;
  soundToggle.setAttribute("aria-pressed", String(audio.enabled));
  introSoundBtn.textContent = label;
  introSoundBtn.setAttribute("aria-pressed", String(audio.enabled));
}

async function shareCity(): Promise<void> {
  const url = shareUrl(encodeCity(pins, customSites));
  try {
    if (navigator.share) {
      await navigator.share({ title: "Saint Industry", text: "My Saint Industry city", url });
      showToast("City link ready");
      return;
    }
  } catch {
    // Fall through to clipboard when the share sheet is dismissed or unavailable.
  }
  try {
    await navigator.clipboard.writeText(url);
    showToast("City link copied");
  } catch {
    showToast("Copy this city link", url);
  }
}

function appendAiMessage(text: string, mine = false): void {
  const item = document.createElement("p");
  item.className = mine ? "saint-ai-msg mine" : "saint-ai-msg";
  item.textContent = text;
  saintAiLog.append(item);
  saintAiLog.scrollTop = saintAiLog.scrollHeight;
}

function askSaintAi(query: string): void {
  appendAiMessage(query, true);
  const reply = answerSaintAi(query, {
    flyToSite: (site) => {
      world.flyTo(site);
      showCard(site, null);
    },
    flyToDistrict: (id) => {
      worldSwitcher.querySelectorAll(".world-btn").forEach((item) => {
        item.classList.toggle("active", (item as HTMLButtonElement).dataset.world === id);
      });
      world.flyToDistrict(id);
    },
    setTheme,
  });
  appendAiMessage(reply.text);
  saintAiGrok.href = grokAskUrl(query);
  saintAiGrok.classList.toggle("hidden", !reply.askGrok);
}

world.setLabelsVisible(false);
world.pause();
syncSoundButton();
setTheme(theme);
mountSaintWordmark(brandWordmark);
mountSaintWordmark(gateWordmark);
appendAiMessage("I am Saint AI, powered by Grok. Ask about the city, a brand, or say “fly to Tesla”.");

enterSaint.addEventListener("click", (event) => {
  event.stopPropagation();
  void beginIntro();
});
skipIntroBtn.addEventListener("click", () => {
  void skipToCity();
});

cardClose.addEventListener("click", hideCard);
hqClose.addEventListener("click", hideCard);
waitlistForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = waitlistName.value.trim();
  const email = waitlistEmail.value.trim();
  if (!name) {
    waitlistStatus.textContent = "Enter your name to join.";
    return;
  }
  if (!isValidEmail(email)) {
    waitlistStatus.textContent = "Enter a valid email to join.";
    return;
  }
  void (async () => {
    try {
      if (!waitlistApiAvailable()) {
        saveWaitlistEmail(email, name);
        waitlistStatus.textContent = "Saved on this device. Live waitlist sync is unavailable on this host.";
        return;
      }
      const response = await fetch(waitlistApiUrl("/api/waitlist"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      if (!response.ok) {
        waitlistStatus.textContent = "Could not join the waitlist. Try again.";
        return;
      }
      saveWaitlistEmail(email, name);
      waitlistStatus.textContent = "You are on the waitlist.";
      audio.chime();
      await refreshWaitlistCount();
    } catch {
      waitlistStatus.textContent = "Could not join the waitlist. Try again.";
    }
  })();
});

function adminHeaders(): HeadersInit {
  const key = waitlistAdminKey.value.trim() || sessionStorage.getItem("saint-waitlist-admin") || "";
  return key ? { "x-waitlist-admin-key": key } : {};
}

async function loadOwnerWaitlist(csv = false): Promise<void> {
  const key = waitlistAdminKey.value.trim();
  if (key) sessionStorage.setItem("saint-waitlist-admin", key);
  if (!waitlistApiAvailable()) {
    waitlistAdminList.replaceChildren();
    const note = document.createElement("p");
    note.textContent = "Owner waitlist is unavailable on this static host.";
    waitlistAdminList.append(note);
    return;
  }
  const response = await fetch(csv ? waitlistApiUrl("/api/waitlist?format=csv") : waitlistApiUrl("/api/waitlist"), { headers: adminHeaders() });
  if (!response.ok) {
    waitlistAdminList.replaceChildren();
    const note = document.createElement("p");
    note.textContent = "Owner access required. Use the Secrets card key if prompted.";
    waitlistAdminList.append(note);
    return;
  }
  if (csv) {
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "saint-industry-waitlist.csv";
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const data = (await response.json()) as { signups?: Array<{ name: string; email: string; created_at: string }> };
  waitlistAdminList.replaceChildren();
  for (const row of data.signups ?? []) {
    const item = document.createElement("p");
    item.textContent = `${row.name} · ${row.email}`;
    waitlistAdminList.append(item);
  }
}

waitlistAdminBtn.addEventListener("click", () => {
  waitlistAdmin.classList.remove("hidden");
  void loadOwnerWaitlist();
});
waitlistAdminClose.addEventListener("click", () => waitlistAdmin.classList.add("hidden"));
waitlistAdminLoad.addEventListener("click", () => {
  void loadOwnerWaitlist();
});
waitlistAdminCsv.addEventListener("click", () => {
  void loadOwnerWaitlist(true);
});
zoomIn.addEventListener("click", () => world.zoomBy(-10));
zoomOut.addEventListener("click", () => world.zoomBy(10));
zoomOverview.addEventListener("click", () => world.overview());
cardPin.addEventListener("click", () => {
  if (activeCard) togglePin(activeCard);
});
cardVisit.addEventListener("click", (event) => {
  event.preventDefault();
  if (activeCard) openSite(activeCard);
});
grokAsk.addEventListener("submit", (event) => {
  event.preventDefault();
  const q = grokInput.value.trim();
  if (!q) return;
  const href = grokAskUrl(q);
  showToast("Asking Grok", href);
  window.open(href, "_blank", "noopener,noreferrer");
});
pinFilter.addEventListener("click", () => {
  if (!pins.length) {
    showToast("Pin a building first");
    return;
  }
  pinnedOnly = !pinnedOnly;
  pinFilter.classList.toggle("active", pinnedOnly);
  pinFilter.setAttribute("aria-pressed", String(pinnedOnly));
  world.setPinnedOnly(pinnedOnly);
});
addSiteBtn.addEventListener("click", () => {
  addError.classList.add("hidden");
  addModal.classList.remove("hidden");
  addName.focus();
});
addCancel.addEventListener("click", () => addModal.classList.add("hidden"));
addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const site = makeCustomSite({
    name: addName.value,
    url: addUrl.value,
    district: addWorld.value as DistrictId,
  });
  if (!site) {
    addError.classList.remove("hidden");
    return;
  }
  customSites = [...customSites, site];
  saveCustomSites(customSites);
  addModal.classList.add("hidden");
  addForm.reset();
  void preloadBrandLogos([site.id]).then(() => {
    world.addSite(site);
    world.flyTo(site);
    showCard(site, null);
    showToast(`${site.name} added to My City`);
  });
});
searchInput.addEventListener("input", () => renderSearch(searchInput.value));
searchInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  const q = searchInput.value.trim();
  const match = matchingSites(q)[0];
  if (match) {
    world.flyTo(match);
    showCard(match, null);
    searchResults.classList.add("hidden");
    return;
  }
  if (!q) return;
  const href = SEARCH_TARGETS[0].href(q);
  showToast("Searching Google", href);
  window.open(href, "_blank", "noopener,noreferrer");
});
worldSwitcher.addEventListener("click", (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-world]");
  if (!button?.dataset.world) return;
  worldSwitcher.querySelectorAll(".world-btn").forEach((item) => item.classList.toggle("active", item === button));
  audio.whoosh();
  world.flyToDistrict(button.dataset.world as DistrictId | "all");
});
document.querySelectorAll<HTMLButtonElement>(".theme-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const next = button.dataset.theme ?? "";
    if (isThemeId(next)) setTheme(next);
  });
});
function toggleSound(): void {
  audio.unlock();
  audio.setEnabled(!audio.enabled);
  syncSoundButton();
}
soundToggle.addEventListener("click", toggleSound);
introSoundBtn.addEventListener("click", toggleSound);
shareBtn.addEventListener("click", () => {
  void shareCity();
});
saintAiBtn.addEventListener("click", () => {
  saintAi.classList.toggle("hidden");
  if (!saintAi.classList.contains("hidden")) saintAiInput.focus();
});
saintAiClose.addEventListener("click", () => saintAi.classList.add("hidden"));
saintAiForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = saintAiInput.value.trim();
  if (!query) return;
  askSaintAi(query);
  saintAiInput.value = "";
});

function setSocialsOpen(open: boolean): void {
  socialsHud.classList.toggle("open", open);
  socialsBtn.setAttribute("aria-expanded", String(open));
  socialsFan.hidden = !open;
}

const SOCIAL_ICONS: Record<string, SimpleIcon> = {
  x: siX,
  instagram: siInstagram,
  tiktok: siTiktok,
  youtube: siYoutube,
  snapchat: siSnapchat,
};

function socialIconMarkup(id: string): string {
  const icon = SOCIAL_ICONS[id];
  if (!icon) return "";
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${icon.path}"/></svg>`;
}

for (const group of SAINT_SOCIAL_GROUPS) {
  const block = document.createElement("div");
  block.className = "socials-group";
  const heading = document.createElement("p");
  heading.className = "socials-platform";
  heading.innerHTML = `${socialIconMarkup(group.id)}<span>${group.platform}</span>`;
  block.append(heading);
  for (const item of group.links) {
    const link = document.createElement("a");
    link.href = item.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = item.handle;
    block.append(link);
  }
  socialsFan.append(block);
}

socialsBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  const hoverCapable = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  setSocialsOpen(hoverCapable ? true : !socialsHud.classList.contains("open"));
});
socialsHud.addEventListener("pointerenter", () => setSocialsOpen(true));
socialsHud.addEventListener("pointerleave", () => setSocialsOpen(false));
document.addEventListener("click", (event) => {
  if (!(event.target instanceof Node) || socialsHud.contains(event.target)) return;
  setSocialsOpen(false);
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    hideCard();
    addModal.classList.add("hidden");
    saintAi.classList.add("hidden");
    waitlistAdmin.classList.add("hidden");
    setSocialsOpen(false);
  }
  if (!entered && !introStarted && (event.key === "Enter" || event.key === " ")) {
    event.preventDefault();
    void beginIntro();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
  });
}