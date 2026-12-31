import { applyPreferences } from "./store.js";
import { closeDialog, confirmDialog, showToast } from "./ui.js";
import { icon } from "./utils.js";
import { initNativeRuntime, isNativePlatform } from "./native.js";
import { renderHome } from "./pages/home.js";
import { renderCatalog } from "./pages/catalog.js";
import { renderDecks, renderDeckEditor } from "./pages/decks.js";
import { renderSettings } from "./pages/settings.js";
import { mountGame } from "./games/index.js";

const NAV_ITEMS = [
  { id: "home", label: "Beranda", icon: "home", href: "#/home" },
  { id: "catalog", label: "Katalog", icon: "catalog", href: "#/catalog" },
  { id: "decks", label: "Deck Kustom", icon: "decks", href: "#/decks" },
  { id: "settings", label: "Pengaturan", icon: "settings", href: "#/settings" },
];

const view = document.getElementById("view");
const bottomNav = document.getElementById("bottom-nav");

let cleanup = null;

const ctx = {
  navigate(path) {
    const target = path.startsWith("#") ? path : `#${path}`;
    if (location.hash === target) {
      render();
    } else {
      location.hash = target;
    }
  },
  refresh() {
    render();
  },
  confirmAction: confirmDialog,
  toast: showToast,
};

function parseRoute() {
  const raw = (location.hash || "#/home").replace(/^#\/?/, "");
  const clean = raw.split("?")[0];
  const parts = clean.split("/").filter(Boolean).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });

  if (parts.length === 0 || parts[0] === "home") return { name: "home" };
  if (parts[0] === "catalog") return { name: "catalog" };
  if (parts[0] === "settings") return { name: "settings" };
  if (parts[0] === "decks") {
    if (parts[1] === "new") return { name: "deck-new" };
    if (parts[1] === "edit" && parts[2]) return { name: "deck-edit", id: parts[2] };
    return { name: "decks" };
  }
  if (parts[0] === "play" && parts[1]) return { name: "play", id: parts[1] };
  return { name: "home" };
}

function renderBottomNav(activeId, hidden) {
  bottomNav.classList.toggle("is-hidden", hidden);
  if (hidden) return;
  bottomNav.innerHTML = NAV_ITEMS.map((item) => {
    const active = item.id === activeId;
    return `
      <a class="nav-item${active ? " is-active" : ""}" href="${item.href}" ${active ? 'aria-current="page"' : ""}>
        ${icon(item.icon, 23)}
        <span>${item.label}</span>
      </a>
    `;
  }).join("");
}

function render() {
  if (typeof cleanup === "function") {
    try {
      cleanup();
    } catch (error) {
      console.warn("Pembersihan halaman gagal.", error);
    }
  }
  cleanup = null;
  closeDialog();

  const route = parseRoute();

  view.className = "view";
  view.innerHTML = "";
  window.scrollTo(0, 0);

  if (route.name === "home") {
    renderBottomNav("home", false);
    renderHome(view, ctx);
  } else if (route.name === "catalog") {
    renderBottomNav("catalog", false);
    renderCatalog(view, ctx);
  } else if (route.name === "decks") {
    renderBottomNav("decks", false);
    renderDecks(view, ctx);
  } else if (route.name === "deck-new") {
    renderBottomNav("decks", false);
    renderDeckEditor(view, ctx, { deckId: null });
  } else if (route.name === "deck-edit") {
    renderBottomNav("decks", false);
    renderDeckEditor(view, ctx, { deckId: route.id });
  } else if (route.name === "settings") {
    renderBottomNav("settings", false);
    renderSettings(view, ctx);
  } else if (route.name === "play") {
    renderBottomNav(null, true);
    view.className = "view view--game";
    cleanup = mountGame(route.id, view, ctx) || null;
  } else {
    renderBottomNav("home", false);
    renderHome(view, ctx);
  }
}

applyPreferences();
initNativeRuntime();

if (!isNativePlatform() && "serviceWorker" in navigator) {
  const registerServiceWorker = () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Malam Kumpul: service worker gagal didaftarkan.", error);
    });
  };
  if (document.readyState === "complete") {
    registerServiceWorker();
  } else {
    window.addEventListener("load", registerServiceWorker, { once: true });
  }
}

if (!location.hash) {
  history.replaceState(null, "", "#/home");
}

window.addEventListener("hashchange", render);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) applyPreferences();
});

render();
