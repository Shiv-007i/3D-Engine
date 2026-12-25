// The heart of a product configurator: choices that people click, one state that everything reads, a link that carries the choice, a picture to take home.
//   const choice = createChoices({ into: document.querySelector('#choices'), groups: [
//     { id: 'case', name: 'Case', options: [{ id: 'silver', name: 'Silver', swatch: '#c9ccd0', price: 0, any: 'thing you need' }, ...] },
//         ...], change(state, group, choice) { ... } });
//         group: what was changed, null at the start and after random()
//   choice.state.case.any   the chosen option itself;  choice.price   the sum;  choice.pick('case', 'navy');  choice.random();
//       choice.link()   the address with the choice in it
//   await savePicture(renderer, () => draw(), 'my_lamp.png', { width: 2400, height: 1600, camera })
//       a large picture, whatever the size of the screen
// Groups are real radio buttons: arrow keys, screen readers and big fingers work by themselves. Classes for your CSS: choice,
//     choice-option, choice-swatch. The rest of the look is yours
export function createChoices({ into, groups, change = () => {}, hash = true } = {}) {
  const state = {},
    inputs = {},
    read = () => Object.fromEntries(new URLSearchParams(location.hash.slice(1))),
    find = (g, id) => g.options.find((o) => o.id === id),
    wish = hash ? read() : {};
  for (const g of groups) {
    if (!g.options?.length) throw new Error(`configure: group ${g.id} has no options`);
    state[g.id] = find(g, wish[g.id]) ?? find(g, g.first) ?? g.options[0];
  }
  const api = {
    state,
    groups,
    get price() {
      return Object.values(state).reduce((s, o) => s + (o.price ?? 0), 0);
    },
    pick(group, id, quiet = false) {
      const g = groups.find((x) => x.id === group),
        o = g && find(g, id);
      if (!o) throw new Error(`configure: ${group} has no ${id}`);
      if (state[group] === o) return;
      state[group] = o;
      if (inputs[group]) {
        inputs[group][id].checked = true;
        inputs[group].now.textContent = o.name;
      }
      if (hash)
        history.replaceState(
          null,
          '',
          `#${new URLSearchParams(Object.fromEntries(Object.entries(state).map(([k, v]) => [k, v.id])))}`,
        );
      if (!quiet) change(state, group, api);
    },
    random() {
      for (const g of groups) {
        const rest = g.options.filter((o) => o !== state[g.id]);
        if (rest.length) api.pick(g.id, rest[Math.floor(Math.random() * rest.length)].id, true);
      }
      change(state, null, api);
    },
    link() {
      return `${location.origin}${location.pathname}${location.search}#${new URLSearchParams(Object.fromEntries(Object.entries(state).map(([k, v]) => [k, v.id])))}`;
    },
  };
  if (into)
    for (const g of groups) {
      const box = document.createElement('fieldset'),
        title = document.createElement('legend'),
        now = document.createElement('span'),
        row = document.createElement('div');
      box.className = 'choice';
      box.dataset.group = g.id;
      title.append(g.name);
      now.className = 'choice-now';
      now.textContent = state[g.id].name;
      title.append(now);
      row.className = 'choice-row';
      inputs[g.id] = { now };
      for (const o of g.options) {
        const label = document.createElement('label'),
          input = document.createElement('input'),
          mark = document.createElement('span'),
          name = document.createElement('span');
        label.className = 'choice-option';
        input.type = 'radio';
        input.name = `choice-${g.id}`;
        input.value = o.id;
        input.checked = state[g.id] === o;
        mark.className = 'choice-swatch';
        if (o.swatch) mark.style.background = o.swatch;
        else mark.hidden = true;
        name.className = 'choice-name';
        name.textContent = o.name;
        input.addEventListener('change', () => api.pick(g.id, o.id));
        inputs[g.id][o.id] = input;
        label.append(input, mark, name);
        row.append(label);
      }
      box.append(title, row);
      into.append(box);
    }
  if (hash)
    addEventListener('hashchange', () => {
      const w = read();
      for (const g of groups) if (find(g, w[g.id])) api.pick(g.id, w[g.id]);
    });
  change(state, null, api);
  return api;
}
export async function savePicture(
  renderer,
  draw,
  name = 'picture.png',
  { width = 2400, height = 1600, camera = null } = {},
) {
  const canvas = renderer.domElement,
    old = [
      canvas.width,
      canvas.height,
      renderer.getPixelRatio(),
      camera?.aspect,
      camera?.view ? { ...camera.view } : null,
    ];
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  if (camera) {
    camera.clearViewOffset();
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  draw();
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
  renderer.setPixelRatio(old[2]);
  renderer.setSize(old[0] / old[2], old[1] / old[2], false);
  if (camera) {
    camera.aspect = old[3];
    if (old[4]?.enabled)
      camera.setViewOffset(
        old[4].fullWidth,
        old[4].fullHeight,
        old[4].offsetX,
        old[4].offsetY,
        old[4].width,
        old[4].height,
      );
    camera.updateProjectionMatrix();
  }
  draw();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return blob;
}
