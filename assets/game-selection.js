(() => {
  'use strict';

  const config = document.currentScript.dataset;
  const platform = config.platform;
  const gifts = config.kind === 'gifts';
  const useStorageSizes = platform === 'PS4';
  const cardSelector = config.cards;
  const catalog = document.querySelector(config.catalog);
  if (!catalog || !platform) return;

  const storageKey = `pixels.games.selection.v1.${platform}`;
  const whatsapp = 'https://wa.me/5545991364519';
  const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
  const selection = new Map();
  const entries = new Map();

  function parseSize(text) {
    const match = text?.trim().match(/^(\d+(?:[,.]\d+)?)(?:\s*[-–—]\s*(\d+(?:[,.]\d+)?))?\s*GB$/i);
    if (!match) return null;
    const min = Number(match[1].replace(',', '.'));
    const max = match[2] ? Number(match[2].replace(',', '.')) : min;
    return max >= min ? { min, max } : null;
  }

  function formatSize({ min, max }) {
    return min === max ? `${number.format(min)} GB` : `${number.format(min)} a ${number.format(max)} GB`;
  }

  function measure() {
    const total = { min: 0, max: 0, unknown: 0 };
    for (const { size } of selection.values()) {
      if (!size) total.unknown++;
      else {
        total.min += size.min;
        total.max += size.max;
      }
    }
    return total;
  }

  const bar = document.createElement('div');
  bar.className = 'pixels-selection pixels-selection-bar';
  bar.hidden = true;
  bar.innerHTML = `<div class="pixels-selection-bar-inner">
    <div><strong data-count aria-live="polite"></strong><small data-bar-size></small></div>
    <button type="button" data-review>Ver minha lista</button>
  </div>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'pixels-selection';
  dialog.setAttribute('aria-labelledby', 'pixels-selection-title');
  dialog.innerHTML = `<div class="pixels-selection-heading">
    <h2 id="pixels-selection-title">Minha lista de ${gifts ? 'presentes' : 'jogos'}</h2>
    <form method="dialog"><button autofocus>Fechar</button></form>
  </div>
  <p>Revise os ${gifts ? 'presentes escolhidos e consulte preços e disponibilidade' : 'jogos escolhidos e consulte a disponibilidade'} com a PIXELS.</p>
  <ul data-items></ul>
  <div class="pixels-selection-storage" ${useStorageSizes ? '' : 'hidden'}>
    <strong data-total></strong>
    <p><label for="pixels-free-space">Espaço livre no console (GB)</label>
    <input id="pixels-free-space" type="text" inputmode="decimal" autocomplete="off" placeholder="Ex.: 120" aria-describedby="pixels-storage-note"></p>
    <p data-fit role="status" hidden></p>
    <small id="pixels-storage-note">Estimativas do catálogo. Edições, atualizações e a instalação podem exigir espaço adicional. Para clássicos, o tamanho pode se referir ao disco original.</small>
  </div>
  <div class="pixels-selection-actions">
    <a data-send target="_blank" rel="noopener noreferrer">Enviar pelo WhatsApp</a>
    <button type="button" data-copy>Copiar lista</button>
  </div>
  <textarea readonly hidden aria-label="Lista de ${gifts ? 'presentes' : 'jogos'} para copiar"></textarea>
  <p data-status role="status"></p>`;

  const count = bar.querySelector('[data-count]');
  const barSize = bar.querySelector('[data-bar-size]');
  const review = bar.querySelector('[data-review]');
  const list = dialog.querySelector('[data-items]');
  const send = dialog.querySelector('[data-send]');
  const copy = dialog.querySelector('[data-copy]');
  const status = dialog.querySelector('[data-status]');
  const fallback = dialog.querySelector('textarea');
  const totalLabel = dialog.querySelector('[data-total]');
  const freeSpace = dialog.querySelector('#pixels-free-space');
  const fit = dialog.querySelector('[data-fit]');

  function updateButton(button) {
    const checked = selection.has(button.dataset.pixelsSelect);
    button.setAttribute('aria-pressed', String(checked));
    button.textContent = checked ? '✓ Selecionado' : '+ Selecionar';
  }

  function addControls() {
    for (const card of catalog.querySelectorAll(cardSelector)) {
      if (card.hasAttribute('data-pixels-select-ready')) continue;
      const heading = card.querySelector('h3');
      if (!heading) continue;
      const title = heading.textContent.trim();
      const edition = card.querySelector('.px-edition')?.textContent.trim();
      const label = edition ? `${title} (${edition})` : title;
      const key = card.dataset.game ?? card.dataset.id ?? label;
      const size = useStorageSizes ? parseSize(card.querySelector('.px-size strong')?.textContent) : null;
      entries.set(key, { label, size });

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pixels-game-select';
      button.dataset.pixelsSelect = key;
      button.setAttribute('aria-label', `Selecionar ${label}`);
      updateButton(button);
      heading.parentElement.append(button);
      card.setAttribute('data-pixels-select-ready', '');
    }
  }

  function totalText(total) {
    if (total.unknown === selection.size && total.unknown) return 'Total indisponível: tamanhos a confirmar';
    const estimate = `Total ${total.unknown ? 'parcial' : 'estimado'}: ${formatSize(total)}`;
    return total.unknown ? `${estimate} (+${total.unknown} a confirmar)` : estimate;
  }

  function checkFit() {
    const input = freeSpace.value.trim();
    fit.hidden = !input || selection.size === 0;
    if (fit.hidden) return;
    if (!/^\d+(?:[,.]\d+)?$/.test(input) || !Number.isFinite(Number(input.replace(',', '.')))) {
      fit.textContent = 'Digite o espaço livre em GB, usando apenas números e, se necessário, vírgula.';
      return;
    }
    const available = Number(input.replace(',', '.'));
    const total = measure();
    const roundedMin = Math.round(total.min * 100) / 100;
    const roundedMax = Math.round(total.max * 100) / 100;
    if (available < roundedMin) {
      fit.textContent = `Faltam pelo menos ${number.format(roundedMin - available)} GB pela estimativa atual.`;
    } else if (total.unknown) {
      fit.textContent = 'Ainda há jogos com tamanho a confirmar. Confira com a PIXELS antes de contar com esse espaço.';
    } else if (available < roundedMax) {
      fit.textContent = 'Pode faltar espaço se os jogos ocuparem o limite superior da estimativa.';
    } else if (available === roundedMax) {
      fit.textContent = 'A seleção ocupa todo o espaço informado pela estimativa. A instalação pode exigir espaço adicional.';
    } else {
      fit.textContent = `Pela estimativa, cabem os jogos e sobram ${number.format(available - roundedMax)} GB no cenário de maior tamanho.`;
    }
  }

  function message() {
    const rows = Array.from(selection.values(), ({ label, size }, index) => {
      const sizeText = useStorageSizes ? ` (${size ? formatSize(size) + ' aprox.' : 'tamanho a confirmar'})` : '';
      return `${index + 1}. ${label}${sizeText}`;
    });
    if (gifts) return `Olá, PIXELS! Gostaria de consultar preços e disponibilidade para minha lista de presentes:\n\n${rows.join('\n')}\n\nTotal: ${selection.size} ${selection.size === 1 ? 'item' : 'itens'}.`;
    const storage = useStorageSizes ? `\n${totalText(measure())}.` : '';
    return `Olá, PIXELS! Gostaria de consultar a disponibilidade destes jogos do catálogo ${platform}:\n\n${rows.join('\n')}\n\nTotal: ${selection.size} ${selection.size === 1 ? 'jogo' : 'jogos'}.${storage}`;
  }

  function updateDialog() {
    const rows = [];
    for (const [key, { label, size }] of selection) {
      const row = document.createElement('li');
      const title = document.createElement('span');
      title.textContent = label;
      if (useStorageSizes) {
        const detail = document.createElement('small');
        detail.textContent = size ? `${formatSize(size)} aprox.` : 'Tamanho a confirmar';
        title.append(detail);
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.dataset.pixelsRemove = key;
      remove.textContent = 'Remover';
      remove.setAttribute('aria-label', `Remover ${label}`);
      row.append(title, remove);
      rows.push(row);
    }
    list.replaceChildren(...rows);
    const encoded = encodeURIComponent(message());
    const longList = encoded.length > 5000;
    send.href = longList ? whatsapp : `${whatsapp}?text=${encoded}`;
    send.textContent = longList ? 'Abrir WhatsApp' : 'Enviar pelo WhatsApp';
    send.hidden = !selection.size;
    copy.disabled = !selection.size;
    fallback.hidden = true;
    status.textContent = !selection.size ? 'Sua lista está vazia.' : longList ?
      'Para esta lista longa, copie o texto e cole na conversa do WhatsApp.' : '';
    if (useStorageSizes) {
      totalLabel.textContent = totalText(measure());
      checkFit();
    }
  }

  function refresh() {
    const qty = selection.size;
    count.textContent = gifts ? `${qty} ${qty === 1 ? 'presente selecionado' : 'presentes selecionados'}` : `${qty} ${qty === 1 ? 'jogo selecionado' : 'jogos selecionados'}`;
    barSize.textContent = useStorageSizes ? totalText(measure()) : '';
    bar.hidden = qty === 0;
    document.documentElement.classList.toggle('pixels-has-selection-bar', qty > 0);
    for (const button of catalog.querySelectorAll('[data-pixels-select]')) updateButton(button);
    if (dialog.open) updateDialog();
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(Array.from(selection.keys()))); }
    catch { /* Selection is still available in this visit. */ }
    refresh();
  }

  catalog.addEventListener('click', event => {
    const button = event.target.closest('[data-pixels-select]');
    if (!button) return;
    const key = button.dataset.pixelsSelect;
    if (selection.has(key)) selection.delete(key);
    else selection.set(key, entries.get(key));
    save();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-pixels-remove]');
    if (!button) return;
    const index = Array.from(list.children).indexOf(button.parentElement);
    selection.delete(button.dataset.pixelsRemove);
    save();
    const next = list.children[Math.min(index, list.children.length - 1)]?.querySelector('button');
    (next || dialog.querySelector('form button')).focus();
  });
  review.addEventListener('click', () => {
    updateDialog();
    dialog.showModal();
  });
  freeSpace.addEventListener('input', checkFit);
  copy.addEventListener('click', async () => {
    const text = message();
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = 'Lista copiada.';
    } catch {
      fallback.value = text;
      fallback.hidden = false;
      fallback.select();
      status.textContent = 'Copie o texto selecionado para colar na conversa.';
    }
  });

  // Nintendo 3DS and Wii replace their card nodes when filtering. Observe the grid only.
  if (config.dynamic === 'true') {
    new MutationObserver(addControls).observe(catalog, { childList: true });
  }
  addControls();
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) for (const key of saved) if (entries.has(key)) selection.set(key, entries.get(key));
  } catch { /* Ignore data that cannot be restored. */ }
  document.body.append(bar, dialog);
  refresh();
})();
