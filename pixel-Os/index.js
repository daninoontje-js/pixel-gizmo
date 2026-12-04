// Pixel-OS: het homescreen

const CELL_WIDTH = 104;    // moet gelijk zijn aan .cell in index.css
const CELL_HEIGHT = 112;
const PADDING = 48;        // 24px links + 24px rechts

const APP_PAGES = {
  settings: 'apps/settings/settings.html',
  appstore: 'apps/appstore/appstore.html',
  trash: 'apps/trash/trash.html'
};

let data = DEFAULTS;       // alle opgeslagen data
let openWindows = {};      // welke vensters staan open
let topZ = 100;            // om een venster naar voren te halen
let draggedId = null;      // welke app wordt nu gesleept

// ---------- Alles tekenen ----------

function render(newData) {
  data = newData;

  // Apps zonder vakje krijgen er een
  if (fixSlots(data.apps)) {
    saveData({ apps: data.apps });
  }

  // Achtergrond
  document.body.style.background = wallpaperCss(data.wallpaper);

  // Teksten in de gekozen taal
  const dockItems = document.querySelectorAll('.dock-item');
  for (let i = 0; i < dockItems.length; i++) {
    dockItems[i].title = tr(data.lang, dockItems[i].dataset.app);
  }
  for (const name in openWindows) {
    openWindows[name].querySelector('.win-title').textContent = tr(data.lang, name);
  }

  // Aantal in de prullenbak
  const badge = document.getElementById('trash-badge');
  if (data.trash.length > 0) {
    badge.textContent = data.trash.length;
  } else {
    badge.textContent = '';
  }

  // Hint als er nog geen apps zijn
  const hint = document.getElementById('hint');
  if (data.apps.length === 0) {
    hint.textContent = tr(data.lang, 'noApps');
  } else {
    hint.textContent = '';
  }

  drawGrid();
}

function findAppBySlot(slot) {
  for (let i = 0; i < data.apps.length; i++) {
    if (data.apps[i].slot === slot) {
      return data.apps[i];
    }
  }
  return null;
}

function findAppById(id) {
  for (let i = 0; i < data.apps.length; i++) {
    if (data.apps[i].id === id) {
      return data.apps[i];
    }
  }
  return null;
}

// Tekent alle vakjes en zet de apps erin
function drawGrid() {
  const grid = document.getElementById('grid');
  const desktop = document.getElementById('desktop');
  grid.innerHTML = '';

  // Hoeveel vakjes passen er op het scherm?
  let columns = Math.floor((desktop.clientWidth - PADDING) / CELL_WIDTH);
  let rows = Math.floor((desktop.clientHeight - PADDING) / CELL_HEIGHT);
  if (columns < 1) { columns = 1; }
  if (rows < 1) { rows = 1; }
  let cellCount = columns * rows;

  // Staat een app verder dan het scherm? Dan maken we extra vakjes
  for (let i = 0; i < data.apps.length; i++) {
    if (data.apps[i].slot >= cellCount) {
      cellCount = data.apps[i].slot + 1;
    }
  }

  // Zo breed als de kolommen, zodat flex-wrap op de juiste plek doorloopt
  grid.style.width = (columns * CELL_WIDTH) + 'px';

  for (let slot = 0; slot < cellCount; slot++) {
    const cell = makeCell(slot);
    const app = findAppBySlot(slot);
    if (app) {
      cell.appendChild(makeTile(app));
    }
    grid.appendChild(cell);
  }
}

// ---------- Eén vakje ----------

function makeCell(slot) {
  const cell = document.createElement('div');
  cell.className = 'cell';

  // Een app boven dit vakje: toestaan om hem hier neer te zetten
  cell.addEventListener('dragover', function (event) {
    if (draggedId !== null) {
      event.preventDefault();
      cell.classList.add('over');
    }
  });

  cell.addEventListener('dragleave', function () {
    cell.classList.remove('over');
  });

  cell.addEventListener('drop', function (event) {
    event.preventDefault();
    cell.classList.remove('over');
    moveApp(draggedId, slot);
  });

  return cell;
}

// Zet een app in een vakje. Zit er al een app? Dan wisselen ze van plek.
function moveApp(id, newSlot) {
  const app = findAppById(id);
  if (!app) { return; }

  const otherApp = findAppBySlot(newSlot);
  if (otherApp && otherApp.id !== app.id) {
    otherApp.slot = app.slot;
  }
  app.slot = newSlot;

  saveData({ apps: data.apps });
}

// ---------- Eén app op het homescreen ----------

function makeTile(app) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  tile.draggable = true;
  tile.title = app.url;

  const icon = document.createElement('div');
  icon.className = 'tile-icon';

  const img = document.createElement('img');
  img.src = favicon(app.url);
  // Lukt het plaatje niet? Dan laten we de eerste letter zien
  img.onerror = function () {
    icon.innerHTML = '<b>' + app.name.charAt(0).toUpperCase() + '</b>';
  };
  icon.appendChild(img);

  const name = document.createElement('div');
  name.className = 'tile-name';
  name.textContent = app.name;

  tile.appendChild(icon);
  tile.appendChild(name);

  // Klik: open de website in een nieuwe tab
  tile.addEventListener('click', function () {
    chrome.tabs.create({ url: app.url });
  });

  // Begin met slepen
  tile.addEventListener('dragstart', function (event) {
    draggedId = app.id;
    event.dataTransfer.setData('text/plain', app.id);
    document.body.classList.add('dragging-apps');
    setTimeout(function () {
      tile.classList.add('drag');
    }, 0);
  });

  // Klaar met slepen
  tile.addEventListener('dragend', function () {
    draggedId = null;
    document.body.classList.remove('dragging-apps');
    tile.classList.remove('drag');
  });

  return tile;
}

// ---------- Prullenbak ----------

const trashItem = document.getElementById('trash-item');

trashItem.addEventListener('dragover', function (event) {
  if (draggedId !== null) {
    event.preventDefault();
    trashItem.classList.add('over');
  }
});

trashItem.addEventListener('dragleave', function () {
  trashItem.classList.remove('over');
});

trashItem.addEventListener('drop', function (event) {
  event.preventDefault();
  trashItem.classList.remove('over');

  const app = findAppById(draggedId);
  if (!app) { return; }

  // Haal de app uit de lijst en stop hem in de prullenbak
  const remaining = [];
  for (let i = 0; i < data.apps.length; i++) {
    if (data.apps[i].id !== app.id) {
      remaining.push(data.apps[i]);
    }
  }
  data.trash.push(app);
  saveData({ apps: remaining, trash: data.trash });
});

// ---------- Vensters ----------

function bringToFront(win) {
  for (const name in openWindows) {
    openWindows[name].classList.remove('top');
  }
  win.classList.add('top');
  topZ++;
  win.style.zIndex = topZ;
}

function openApp(name) {
  // Staat hij al open? Dan alleen naar voren halen
  if (openWindows[name]) {
    bringToFront(openWindows[name]);
    return;
  }

  const win = document.createElement('div');
  win.className = 'win';
  win.innerHTML =
    '<div class="win-bar">' +
      '<span class="win-title"></span>' +
      '<button class="win-close">✕</button>' +
    '</div>' +
    '<div class="win-body">' +
      '<iframe src="' + APP_PAGES[name] + '"></iframe>' +
      '<div class="shield"></div>' +
    '</div>';

  win.querySelector('.win-title').textContent = tr(data.lang, name);

  // Elk nieuw venster een stukje verder, zodat ze niet precies op elkaar liggen
  const count = Object.keys(openWindows).length;
  win.style.left = (120 + count * 30) + 'px';
  win.style.top = (50 + count * 30) + 'px';

  win.querySelector('.win-close').addEventListener('click', function () {
    closeApp(name);
  });
  win.querySelector('.shield').addEventListener('mousedown', function () {
    bringToFront(win);
  });

  // Venster slepen aan de balk
  const bar = win.querySelector('.win-bar');
  bar.addEventListener('mousedown', function (event) {
    if (event.target.className === 'win-close') { return; }
    event.preventDefault();
    bringToFront(win);

    const offsetX = event.clientX - win.offsetLeft;
    const offsetY = event.clientY - win.offsetTop;
    document.body.classList.add('dragging-win');

    function onMove(e) {
      win.style.left = (e.clientX - offsetX) + 'px';
      let top = e.clientY - offsetY;
      if (top < 0) { top = 0; }
      win.style.top = top + 'px';
    }

    function onUp() {
      document.body.classList.remove('dragging-win');
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
    }

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });

  document.getElementById('windows').appendChild(win);
  openWindows[name] = win;
  document.querySelector('.dock-item[data-app="' + name + '"]').classList.add('open');
  bringToFront(win);
}

function closeApp(name) {
  openWindows[name].remove();
  delete openWindows[name];
  document.querySelector('.dock-item[data-app="' + name + '"]').classList.remove('open');
}

// Klik op een dock-icoon opent de app
const dockItems = document.querySelectorAll('.dock-item');
for (let i = 0; i < dockItems.length; i++) {
  const button = dockItems[i];
  button.addEventListener('click', function () {
    openApp(button.dataset.app);
  });
}

// ---------- Opstarten ----------

loadData(render);
watchData(render);
window.addEventListener('resize', drawGrid);
