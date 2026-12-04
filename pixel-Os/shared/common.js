// Code die index.html en alle apps samen gebruiken.
// Alles wordt bewaard in chrome.storage.local, daarom blijft het staan na het sluiten van Chrome.

// Wat er standaard is als er nog niks is opgeslagen
const DEFAULTS = {
  lang: 'nl',
  wallpaper: { type: 'preset', value: 'night' },
  apps: [],   // elke app: { id, url, name, slot }  (slot = het vakje op het homescreen)
  trash: []   // verwijderde apps
};

// Data laden. Daarna wordt jouw functie (callback) aangeroepen met alle data.
function loadData(callback) {
  chrome.storage.local.get(['lang', 'wallpaper', 'apps', 'trash'], function (saved) {
    const data = {};
    const keys = Object.keys(DEFAULTS);
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      if (saved[key] === undefined) {
        data[key] = DEFAULTS[key];
      } else {
        data[key] = saved[key];
      }
    }
    callback(data);
  });
}

// Data opslaan, bijvoorbeeld saveData({ lang: 'en' })
function saveData(changes) {
  chrome.storage.local.set(changes);
}

// Als er ergens iets verandert (ook in een ander venster) roepen we jouw functie opnieuw aan
function watchData(callback) {
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === 'local') {
      loadData(callback);
    }
  });
}

// ---------- Vakjes (slots) op het homescreen ----------

function slotIsUsed(apps, slot) {
  for (let i = 0; i < apps.length; i++) {
    if (apps[i].slot === slot) {
      return true;
    }
  }
  return false;
}

// Zoekt het eerste vakje dat nog leeg is
function freeSlot(apps) {
  let slot = 0;
  while (slotIsUsed(apps, slot)) {
    slot++;
  }
  return slot;
}

// Geeft apps zonder vakje een vakje. Geeft true terug als er iets veranderd is.
function fixSlots(apps) {
  let changed = false;
  for (let i = 0; i < apps.length; i++) {
    if (typeof apps[i].slot !== 'number') {
      apps[i].slot = freeSlot(apps);
      changed = true;
    }
  }
  return changed;
}

// ---------- Talen ----------

const LANGS = { nl: 'Nederlands', en: 'English', de: 'Deutsch' };

// Een nieuwe taal toevoegen? Kopieer een blok hieronder en voeg hem ook toe aan LANGS.
const TEXTS = {
  nl: {
    settings: 'Instellingen', appstore: 'Appstore', trash: 'Prullenbak',
    language: 'Taal', wallpaper: 'Achtergrond', upload: 'Eigen afbeelding kiezen',
    resetWallpaper: 'Standaard achtergrond',
    addApp: 'App toevoegen', urlPh: 'Plak een link, bv. youtube.com', namePh: 'Naam (optioneel)',
    add: 'Toevoegen', added: 'Toegevoegd aan je bureaublad', invalid: 'Dit is geen geldige link',
    exists: 'Deze app staat er al op', suggestions: 'Snel toevoegen',
    emptyTrash: 'Prullenbak legen', restore: 'Terugzetten', trashEmpty: 'De prullenbak is leeg',
    trashHint: 'Sleep een app naar de prullenbak in het dock om hem te verwijderen.',
    noApps: 'Open de Appstore in het dock om apps toe te voegen.'
  },
  en: {
    settings: 'Settings', appstore: 'App Store', trash: 'Trash',
    language: 'Language', wallpaper: 'Wallpaper', upload: 'Choose your own image',
    resetWallpaper: 'Default wallpaper',
    addApp: 'Add app', urlPh: 'Paste a link, e.g. youtube.com', namePh: 'Name (optional)',
    add: 'Add', added: 'Added to your desktop', invalid: 'This is not a valid link',
    exists: 'This app is already on your desktop', suggestions: 'Quick add',
    emptyTrash: 'Empty trash', restore: 'Restore', trashEmpty: 'The trash is empty',
    trashHint: 'Drag an app onto the trash in the dock to remove it.',
    noApps: 'Open the App Store in the dock to add apps.'
  },
  de: {
    settings: 'Einstellungen', appstore: 'App Store', trash: 'Papierkorb',
    language: 'Sprache', wallpaper: 'Hintergrund', upload: 'Eigenes Bild wählen',
    resetWallpaper: 'Standardhintergrund',
    addApp: 'App hinzufügen', urlPh: 'Link einfügen, z. B. youtube.com', namePh: 'Name (optional)',
    add: 'Hinzufügen', added: 'Zum Desktop hinzugefügt', invalid: 'Das ist kein gültiger Link',
    exists: 'Diese App ist schon auf dem Desktop', suggestions: 'Schnell hinzufügen',
    emptyTrash: 'Papierkorb leeren', restore: 'Wiederherstellen', trashEmpty: 'Der Papierkorb ist leer',
    trashHint: 'Ziehe eine App auf den Papierkorb im Dock, um sie zu löschen.',
    noApps: 'Öffne den App Store im Dock, um Apps hinzuzufügen.'
  }
};

// Geeft de tekst in de gekozen taal terug
function tr(lang, key) {
  if (TEXTS[lang] && TEXTS[lang][key]) {
    return TEXTS[lang][key];
  }
  return TEXTS.en[key];
}

// Zet alle teksten op de pagina in de gekozen taal.
// In de html staat bijvoorbeeld: <h2 data-i18n="language"></h2>
function applyLang(lang) {
  const texts = document.querySelectorAll('[data-i18n]');
  for (let i = 0; i < texts.length; i++) {
    texts[i].textContent = tr(lang, texts[i].dataset.i18n);
  }
  const placeholders = document.querySelectorAll('[data-i18n-ph]');
  for (let i = 0; i < placeholders.length; i++) {
    placeholders[i].placeholder = tr(lang, placeholders[i].dataset.i18nPh);
  }
}

// ---------- Achtergronden ----------

const WALLPAPERS = {
  night: 'linear-gradient(160deg, #1b1340, #3b1f6b, #d1477a)',
  ocean: 'linear-gradient(160deg, #04293a, #064663, #41b3a3)',
  forest: 'linear-gradient(160deg, #0b2b1a, #1f5f3a, #a8d672)',
  sunset: 'linear-gradient(160deg, #2d0f3a, #c0392b, #f9c74f)',
  slate: 'linear-gradient(160deg, #111418, #2a313b)',
  mint: 'linear-gradient(160deg, #d8f3dc, #95d5b2)'
};

// Maakt van de opgeslagen achtergrond een css-waarde
function wallpaperCss(wallpaper) {
  if (wallpaper.type === 'image') {
    return 'url("' + wallpaper.value + '") center / cover no-repeat';
  }
  if (WALLPAPERS[wallpaper.value]) {
    return WALLPAPERS[wallpaper.value];
  }
  return WALLPAPERS.night;
}

// ---------- Handige kleine functies ----------

function favicon(url) {
  return 'https://www.google.com/s2/favicons?sz=64&domain_url=' + encodeURIComponent(url);
}

// Maakt van "youtube.com" een echte link. Geeft null terug als het geen link is.
function normalizeUrl(text) {
  text = text.trim();
  if (text === '') {
    return null;
  }
  if (!text.startsWith('http://') && !text.startsWith('https://')) {
    text = 'https://' + text;
  }
  try {
    const url = new URL(text);
    if (!url.hostname.includes('.')) {
      return null;
    }
    return url.href;
  } catch (error) {
    return null;
  }
}

// "https://www.youtube.com/..." wordt "Youtube"
function defaultName(url) {
  const host = new URL(url).hostname.replace('www.', '');
  const name = host.split('.')[0];
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function makeId() {
  return Date.now().toString() + Math.floor(Math.random() * 1000);
}
