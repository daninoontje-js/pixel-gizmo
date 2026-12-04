const langSelect = document.getElementById('lang');
const swatchBox = document.getElementById('swatches');
const fileInput = document.getElementById('file');

// Taalkeuze vullen
const langCodes = Object.keys(LANGS);
for (let i = 0; i < langCodes.length; i++) {
  const code = langCodes[i];
  langSelect.add(new Option(LANGS[code], code));
}

// Een knop per achtergrond maken
const wallpaperNames = Object.keys(WALLPAPERS);
for (let i = 0; i < wallpaperNames.length; i++) {
  const name = wallpaperNames[i];
  const button = document.createElement('button');
  button.className = 'swatch';
  button.dataset.name = name;
  button.style.background = WALLPAPERS[name];
  button.addEventListener('click', function () {
    saveData({ wallpaper: { type: 'preset', value: name } });
  });
  swatchBox.appendChild(button);
}

// Pagina bijwerken met de opgeslagen data
function render(data) {
  applyLang(data.lang);
  langSelect.value = data.lang;

  const swatches = document.querySelectorAll('.swatch');
  for (let i = 0; i < swatches.length; i++) {
    const isActive = data.wallpaper.type === 'preset' && data.wallpaper.value === swatches[i].dataset.name;
    swatches[i].classList.toggle('active', isActive);
  }
}

// Taal veranderen
langSelect.addEventListener('change', function () {
  saveData({ lang: langSelect.value });
});

// Standaard achtergrond terug
document.getElementById('reset').addEventListener('click', function () {
  saveData({ wallpaper: DEFAULTS.wallpaper });
});

// Eigen afbeelding kiezen
document.getElementById('upload').addEventListener('click', function () {
  fileInput.click();
});

fileInput.addEventListener('change', function () {
  const file = fileInput.files[0];
  if (!file) { return; }

  const reader = new FileReader();
  reader.onload = function () {
    const img = new Image();
    img.onload = function () {
      // Eerst verkleinen, anders wordt het opslaan zwaar
      let scale = 2000 / Math.max(img.width, img.height);
      if (scale > 1) { scale = 1; }
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      saveData({ wallpaper: { type: 'image', value: canvas.toDataURL('image/jpeg', 0.85) } });
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
  fileInput.value = '';
});

loadData(render);
watchData(render);
