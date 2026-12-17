const el = id => document.getElementById(id);
const form = document.querySelector('form');
let condition = 'all', sequence = 0;
const money = n => (n / 100).toLocaleString('fr-MA', {maximumFractionDigits: 2}) + ' MAD';

function add(parent, tag, content = '', cls = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = content;
  parent.append(node);
  return node;
}

function render(group) {
  const box = add(el('results'), 'section');
  const head = add(box, 'div', '', 'group');
  add(head, 'h2', group.model + ' · ' + group.variant);
  add(head, 'span', group.condition === 'new' ? 'New' : 'Used', 'state');
  for (const item of group.offers) {
    const line = add(box, 'div', '', 'row');
    const info = add(line, 'div');
    add(info, 'b', item.shop);
    add(info, 'small', item.title);
    if (group.offers.length > 1 && item.centimes === group.offers[0].centimes)
      add(line, 'span', 'Lowest price', 'badge');
    add(line, 'strong', money(item.centimes));
    if (item.url && new URL(item.url).protocol === 'https:') {
      const link = add(line, 'a', 'Open offer ↗');
      Object.assign(link, {href: item.url, target: '_blank', rel: 'noopener noreferrer'});
    }
  }
  const details = add(box, 'details');
  add(details, 'summary', 'Price history');
  const body = add(details, 'div');
  details.ontoggle = async () => {
    if (!details.open) return;
    body.textContent = 'Loading observations…';
    try {
      const response = await fetch('/api/history?' + new URLSearchParams({key:group.key}));
      if (!response.ok) throw Error();
      const rows = await response.json();
      body.textContent = rows.length ? '' : 'No observations yet.';
      for (const r of rows)
        add(body, 'div', new Date(r.observed_at).toLocaleString() + ' · ' + r.shop + ' · ' + money(r.centimes));
    } catch { body.textContent = 'History unavailable.'; }
  };
}

async function search() {
  const turn = ++sequence;
  const q = el('query').value.trim();
  el('results').replaceChildren();
  if (!q) { el('status').textContent = 'Enter a product name.'; return; }
  el('status').textContent = 'Checking catalogues…';
  try {
    const params = new URLSearchParams({q, category:el('category').value, condition});
    const response = await fetch('/api/search?' + params);
    const data = await response.json();
    if (turn !== sequence) return;
    if (response.status === 422) { el('status').textContent = 'Enter a model name or number.'; return; }
    if (!response.ok) throw Error();
    const demo = data.mode === 'demo';
    el('mode').textContent = demo ? 'Demo data' : 'CSV snapshots';
    el('note').textContent = demo ? 'Fictional shops and prices for testing. No live offers.' : 'Imported catalogues. Check the current price on the retailer page.';
    const count = data.sources.filter(s => s.status === 'ok').length;
    el('status').textContent = count + '/' + data.sources.length + ' catalogues · Read at ' + new Date(data.checked).toLocaleTimeString();
    for (const s of data.sources)
      if (s.status !== 'ok') add(el('results'), 'p', s.name + ' — ' + s.status);
    if (!count) throw Error();
    if (!data.groups.length) add(el('results'), 'p', 'No matching offers. Try another model or condition.');
    data.groups.forEach(render);
  } catch {
    if (turn !== sequence) return;
    el('status').textContent = 'Could not load catalogues.';
    add(el('results'), 'button', 'Retry').onclick = search;
  }
}

form.onsubmit = event => { event.preventDefault(); search(); };
el('category').onchange = () => {
  el('query').value = {phone:'iPhone 17', TV:'Samsung 55DU7000', laptop:'ThinkPad T14'}[el('category').value];
  search();
};
for (const button of document.querySelectorAll('[data-state]')) {
  button.onclick = () => {
    condition = button.dataset.state;
    document.querySelectorAll('[data-state]').forEach(b => b.setAttribute('aria-pressed', b === button));
    search();
  };
}
search();
