const urlInput = document.getElementById('url');
const nameInput = document.getElementById('name');
const message = document.getElementById('msg');
const chipBox = document.getElementById('chips');

let currentLang = 'nl';

// Knoppen om snel een bekende site in te vullen
const SUGGESTIONS = [
  { name: 'YouTube', url: 'youtube.com' },
  { name: 'Netflix', url: 'netflix.com' },
  { name: 'Spotify', url: 'open.spotify.com' },
  { name: 'GitHub', url: 'github.com' },
  { name: 'Wikipedia', url: 'wikipedia.org' },
  { name: 'Reddit', url: 'reddit.com' }
];

for (let i = 0; i < SUGGESTIONS.length; i++) {
  const suggestion = SUGGESTIONS[i];
  const button = document.createElement('button');
  button.className = 'chip';
  button.textContent = suggestion.name;
  button.addEventListener('click', function () {
    urlInput.value = suggestion.url;
    nameInput.value = suggestion.name;
  });
  chipBox.appendChild(button);
}

function showMessage(key, isError) {
  message.textContent = tr(currentLang, key);
  if (isError) {
    message.className = 'msg error';
  } else {
    message.className = 'msg';
  }
}

function addApp() {
  const url = normalizeUrl(urlInput.value);
  if (url === null) {
    showMessage('invalid', true);
    return;
  }

  loadData(function (data) {
    // Staat deze link er al op?
    for (let i = 0; i < data.apps.length; i++) {
      if (data.apps[i].url === url) {
        showMessage('exists', true);
        return;
      }
    }

    let name = nameInput.value.trim();
    if (name === '') {
      name = defaultName(url);
    }

    // De nieuwe app komt in het eerste lege vakje
    data.apps.push({ id: makeId(), url: url, name: name, slot: freeSlot(data.apps) });
    saveData({ apps: data.apps });

    urlInput.value = '';
    nameInput.value = '';
    showMessage('added', false);
  });
}

document.getElementById('add').addEventListener('click', addApp);

// Enter drukken werkt ook
function addOnEnter(event) {
  if (event.key === 'Enter') {
    addApp();
  }
}
urlInput.addEventListener('keydown', addOnEnter);
nameInput.addEventListener('keydown', addOnEnter);

function render(data) {
  currentLang = data.lang;
  applyLang(data.lang);
}

loadData(render);
watchData(render);
