const list = document.getElementById('list');
const emptyButton = document.getElementById('empty');

function render(data) {
  applyLang(data.lang);
  list.innerHTML = '';

  // Niks in de prullenbak
  if (data.trash.length === 0) {
    emptyButton.hidden = true;
    const text = document.createElement('p');
    text.className = 'empty';
    text.textContent = tr(data.lang, 'trashEmpty');
    list.appendChild(text);
    return;
  }

  emptyButton.hidden = false;

  for (let i = 0; i < data.trash.length; i++) {
    const app = data.trash[i];

    const row = document.createElement('div');
    row.className = 'item';

    const img = document.createElement('img');
    img.src = favicon(app.url);

    const name = document.createElement('span');
    name.textContent = app.name;

    const button = document.createElement('button');
    button.className = 'ghost';
    button.textContent = tr(data.lang, 'restore');
    button.addEventListener('click', function () {
      restoreApp(app.id);
    });

    row.appendChild(img);
    row.appendChild(name);
    row.appendChild(button);
    list.appendChild(row);
  }
}

// App uit de prullenbak terug op het homescreen
function restoreApp(id) {
  loadData(function (data) {
    const remainingTrash = [];
    for (let i = 0; i < data.trash.length; i++) {
      if (data.trash[i].id === id) {
        const app = data.trash[i];
        app.slot = freeSlot(data.apps);   // eerste lege vakje
        data.apps.push(app);
      } else {
        remainingTrash.push(data.trash[i]);
      }
    }
    saveData({ apps: data.apps, trash: remainingTrash });
  });
}

emptyButton.addEventListener('click', function () {
  saveData({ trash: [] });
});

loadData(render);
watchData(render);
