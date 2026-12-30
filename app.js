const STORAGE_PRICES = 'amperplus_prices';
const STORAGE_OBJECTS = 'amperplus_objects_v1';
const STORAGE_CURRENCY = 'amperplus_currency';
const STORAGE_THEME = 'amperplus_theme';
const STORAGE_SHIELD = 'amperplus_shield_modules';

let activeObjectId = null;
let expandedCats = { work: {}, material: {} };
let shieldModules = [];

function applyTheme(theme) {
  const isDark = theme === 'dark';
  document.body.classList.toggle('dark-theme', isDark);
  const btn = document.getElementById('btnThemeToggle');
  if (btn) btn.textContent = isDark ? '☀️' : '🌙';
}

function toggleTheme() {
  const isDark = document.body.classList.contains('dark-theme');
  const next = isDark ? 'light' : 'dark';
  localStorage.setItem(STORAGE_THEME, next);
  applyTheme(next);
}

function initTheme() {
  const saved = localStorage.getItem(STORAGE_THEME) || 'light';
  applyTheme(saved);
}

function updateCategoryLists() {
  ['work', 'material'].forEach(kind => {
    const dl = document.getElementById('cat-list-' + kind);
    if (!dl || !prices[kind]) return;
    const cats = [...new Set(prices[kind].map(item => getItemCat(item)).filter(Boolean))];
    dl.innerHTML = cats.map(c => '<option value="' + c.replace(/"/g, '&quot;') + '"></option>').join('');
  });
}

function getItemCat(item) {
  return (item && (item.category || item.cat)) || 'Разное';
}

function getSmetaPercent() {
  const inp = document.getElementById('smeta-percent');
  if (!inp) return 0;
  const val = parseFloat(String(inp.value).replace(',', '.'));
  return isNaN(val) ? 0 : val;
}

function setSmetaPercent(val) {
  const inp = document.getElementById('smeta-percent');
  if (inp) inp.value = val === 0 ? '' : val;
  updateSmeta();
}

function loadState() {
  const savedPrices = localStorage.getItem(STORAGE_PRICES);
  if (savedPrices) {
    try {
      const parsed = JSON.parse(savedPrices);
      if (parsed && ((parsed.work && parsed.work.length) || (parsed.material && parsed.material.length))) {
        prices = parsed;
      }
    } catch (e) {}
  }

  const savedCurr = localStorage.getItem(STORAGE_CURRENCY);
  if (savedCurr) {
    currentCurrency = savedCurr;
    const sel = document.getElementById('currency-select');
    if (sel) sel.value = currentCurrency;
  }

  const savedContractor = localStorage.getItem('amperplus_contractor');
  if (savedContractor) {
    const inp = document.getElementById('contractor');
    if (inp) inp.value = savedContractor;
  }
}

function savePrices() {
  localStorage.setItem(STORAGE_PRICES, JSON.stringify(prices));
}

function calcTotals() {
  let workTotal = 0;
  let matTotal = 0;
  ['work', 'material'].forEach(kind => {
    Object.keys(quantities[kind] || {}).forEach(idx => {
      const q = parseFloat(quantities[kind][idx] || 0);
      const item = prices[kind][idx];
      if (q > 0 && item) {
        const sum = q * parseFloat(item.price || 0);
        if (kind === 'work') workTotal += sum;
        else matTotal += sum;
      }
    });
  });
  const subTotal = workTotal + matTotal;
  const percent = getSmetaPercent();
  const delta = subTotal * (percent / 100);
  const finalTotal = Math.max(0, subTotal + delta);

  return { workTotal, matTotal, subTotal, percent, delta, finalTotal };
}

function switchTab(tabName) {
  document.querySelectorAll('.tab').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(el => el.classList.remove('active'));

  const tabEl = document.getElementById('tab-' + tabName);
  const navEl = document.getElementById('nav-' + tabName);
  if (tabEl) tabEl.classList.add('active');
  if (navEl) navEl.classList.add('active');

  if (tabName === 'smeta') updateSmeta();
  if (tabName === 'objects') renderObjectsList();
  updateDock();
}

function toggleEditMode() {
  editMode = !editMode;
  const btn = document.getElementById('btnEditMode');
  if (btn) btn.classList.toggle('active', editMode);

  const backupBar = document.getElementById('backup-bar');
  if (backupBar) backupBar.style.display = editMode ? 'block' : 'none';

  if (editMode) updateCategoryLists();

  ['work', 'material'].forEach(kind => {
    const ed = document.getElementById('editor-' + kind);
    if (ed) ed.style.display = editMode ? 'block' : 'none';
    renderList(kind);
  });
  updateDock();
}

function renderList(kind) {
  const container = document.getElementById('list-' + kind);
  if (!container || !prices[kind]) return;
  const query = (document.getElementById('search-' + kind)?.value || '').trim().toLowerCase();
  const curr = typeof getCurrSymbol === 'function' ? getCurrSymbol() : currentCurrency;

  container.innerHTML = '';
  const groups = {};

  prices[kind].forEach((item, idx) => {
    const catName = getItemCat(item);
    if (query && !item.name.toLowerCase().includes(query) && !catName.toLowerCase().includes(query)) return;
    if (!groups[catName]) groups[catName] = [];
    groups[catName].push({ item, idx });
  });

  Object.keys(groups).forEach(cat => {
    const isOpen = query.length > 0 || !!expandedCats[kind][cat];
    const catHeader = document.createElement('div');
    catHeader.className = 'cat-title';
    catHeader.style.cssText = 'cursor:pointer; user-select:none; background:#fff; padding:12px 14px; border-radius:14px; border:1.5px solid #e2e8f0; margin:10px 0 6px; box-shadow:0 1px 2px rgba(15,23,42,0.04);';
    catHeader.textContent = (isOpen ? '▼ ' : '▶ ') + cat + ' (' + groups[cat].length + ')';
    catHeader.onclick = () => {
      expandedCats[kind][cat] = !expandedCats[kind][cat];
      renderList(kind);
    };
    container.appendChild(catHeader);

    if (!isOpen) return;

    groups[cat].forEach(({ item, idx }) => {
      const qVal = parseFloat(quantities[kind][idx] || 0);
      const card = document.createElement('div');
      card.className = 'item-card' + (qVal > 0 ? ' selected' : '');

      const top = document.createElement('div');
      top.className = 'item-top';

      const nameEl = document.createElement('div');
      nameEl.className = 'item-name';
      nameEl.textContent = item.name;

      const priceEl = document.createElement('div');
      priceEl.className = 'item-price';
      priceEl.textContent = Number(item.price).toFixed(2) + ' ' + curr + ' / ' + item.unit;

      top.appendChild(nameEl);
      top.appendChild(priceEl);
      card.appendChild(top);

      if (editMode) {
        const edBtns = document.createElement('div');
        edBtns.className = 'edit-actions';

        const btnEdit = document.createElement('button');
        btnEdit.type = 'button';
        btnEdit.className = 'btn-sm btn-blue';
        btnEdit.textContent = '✏️ Изменить';
        btnEdit.onclick = () => startEditItem(kind, idx);

        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'btn-sm btn-red';
        btnDel.textContent = '🗑 Удалить';
        btnDel.onclick = () => deletePriceItem(kind, idx);

        edBtns.appendChild(btnEdit);
        edBtns.appendChild(btnDel);
        card.appendChild(edBtns);
      } else {
        const bottom = document.createElement('div');
        bottom.className = 'item-bottom';

        const leftWrap = document.createElement('div');
        leftWrap.style.cssText = 'display:flex; align-items:center;';

        const ctrl = document.createElement('div');
        ctrl.className = 'qty-controls';

        const btnMinus = document.createElement('button');
        btnMinus.type = 'button';
        btnMinus.className = 'qty-btn';
        btnMinus.textContent = '−';

        const inp = document.createElement('input');
        inp.type = 'number';
        inp.setAttribute('step', 'any');
        inp.setAttribute('inputmode', 'decimal');
        inp.value = qVal > 0 ? qVal : '';
        inp.placeholder = '0';
        inp.onfocus = function() { this.select(); };

        const btnPlus = document.createElement('button');
        btnPlus.type = 'button';
        btnPlus.className = 'qty-btn plus';
        btnPlus.textContent = '+';

        const unitEl = document.createElement('span');
        unitEl.className = 'qty-unit';
        unitEl.textContent = item.unit;

        const totalEl = document.createElement('div');
        totalEl.className = 'item-total';
        totalEl.textContent = qVal > 0 ? (qVal * Number(item.price)).toFixed(2) + ' ' + curr : '';

        btnMinus.onclick = () => {
          const cur = parseFloat(quantities[kind][idx] || 0);
          const next = Math.max(0, +(cur - 1).toFixed(2));
          updateQty(kind, idx, next, inp, false, card, totalEl, item.price);
        };
        btnPlus.onclick = () => {
          const cur = parseFloat(quantities[kind][idx] || 0);
          const next = +(cur + 1).toFixed(2);
          updateQty(kind, idx, next, inp, false, card, totalEl, item.price);
        };
        inp.oninput = () => {
          const val = parseFloat(inp.value.replace(',', '.'));
          updateQty(kind, idx, isNaN(val) || val < 0 ? 0 : val, inp, true, card, totalEl, item.price);
        };

        ctrl.appendChild(btnMinus);
        ctrl.appendChild(inp);
        ctrl.appendChild(btnPlus);
        leftWrap.appendChild(ctrl);
        leftWrap.appendChild(unitEl);
        bottom.appendChild(leftWrap);
        bottom.appendChild(totalEl);
        card.appendChild(bottom);
      }

      container.appendChild(card);
    });
  });
}

function updateQty(kind, idx, num, inputEl, fromTyping, cardEl, totalEl, unitPrice) {
  const prev = parseFloat(quantities[kind][idx] || 0);
  if (num > 0 && prev === 0) {
    if (typeof checkProLimitBeforeAdd === 'function' && !checkProLimitBeforeAdd()) {
      if (inputEl) inputEl.value = '';
      return;
    }
  }

  const curr = typeof getCurrSymbol === 'function' ? getCurrSymbol() : currentCurrency;

  if (num > 0) {
    quantities[kind][idx] = num;
    if (inputEl && !fromTyping) inputEl.value = num;
    if (cardEl) cardEl.classList.add('selected');
    if (totalEl) totalEl.textContent = (num * Number(unitPrice || 0)).toFixed(2) + ' ' + curr;
  } else {
    delete quantities[kind][idx];
    if (inputEl && !fromTyping) inputEl.value = '';
    if (cardEl) cardEl.classList.remove('selected');
    if (totalEl) totalEl.textContent = '';
  }
  updateDock();
}

function updateDock() {
  let count = 0;
  let total = 0;
  const curr = typeof getCurrSymbol === 'function' ? getCurrSymbol() : currentCurrency;

  ['work', 'material'].forEach(kind => {
    Object.keys(quantities[kind] || {}).forEach(idx => {
      const q = parseFloat(quantities[kind][idx] || 0);
      const item = prices[kind][idx];
      if (q > 0 && item) {
        count++;
        total += q * parseFloat(item.price || 0);
      }
    });
  });

  const dock = document.getElementById('floatingDock');
  const cntEl = document.getElementById('dock-count');
  const sumEl = document.getElementById('dock-sum');
  const isSmetaOrObj = document.getElementById('tab-smeta')?.classList.contains('active') ||
                       document.getElementById('tab-objects')?.classList.contains('active');

  if (cntEl) cntEl.textContent = 'Выбрано позиций: ' + count;
  if (sumEl) sumEl.textContent = total.toFixed(2) + ' ' + curr;
  if (dock) dock.style.display = (!editMode && !isSmetaOrObj && count > 0) ? 'flex' : 'none';
}

function updateFloatingDock() {
  updateDock();
}

function startEditItem(kind, idx) {
  const item = prices[kind][idx];
  if (!item) return;
  updateCategoryLists();
  document.getElementById('ed-idx-' + kind).value = idx;
  document.getElementById('ed-cat-' + kind).value = getItemCat(item);
  document.getElementById('ed-name-' + kind).value = item.name;
  document.getElementById('ed-unit-' + kind).value = item.unit;
  const priceInp = document.getElementById('ed-price-' + kind);
  priceInp.value = item.price;
  document.getElementById('ed-title-' + kind).textContent = '✏️ Редактирование позиции';

  const edPanel = document.getElementById('editor-' + kind);
  if (edPanel) {
    const headerH = (document.querySelector('header')?.offsetHeight || 130) + 12;
    const y = edPanel.getBoundingClientRect().top + window.scrollY - headerH;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  if (priceInp) {
    priceInp.focus();
    priceInp.select();
  }
}

function saveEditorItem(kind) {
  const idx = parseInt(document.getElementById('ed-idx-' + kind).value, 10);
  const category = document.getElementById('ed-cat-' + kind).value.trim() || 'Разное';
  const name = document.getElementById('ed-name-' + kind).value.trim();
  const unit = document.getElementById('ed-unit-' + kind).value.trim() || 'шт.';
  const price = parseFloat(String(document.getElementById('ed-price-' + kind).value).replace(',', '.'));

  if (!name || isNaN(price)) {
    alert('Заполните наименование и цену!');
    return;
  }

  if (idx >= 0 && prices[kind][idx]) {
    prices[kind][idx] = { category, name, unit, price };
  } else {
    prices[kind].push({ category, name, unit, price });
  }

  expandedCats[kind][category] = true;
  savePrices();
  updateCategoryLists();
  document.getElementById('ed-idx-' + kind).value = '-1';
  document.getElementById('ed-name-' + kind).value = '';
  document.getElementById('ed-price-' + kind).value = '';
  document.getElementById('ed-title-' + kind).textContent = '➕ Добавить позицию в прайс';
  renderList(kind);
}

function deletePriceItem(kind, idx) {
  if (!confirm('Удалить эту позицию из прайса?')) return;
  prices[kind].splice(idx, 1);
  delete quantities[kind][idx];
  savePrices();
  updateCategoryLists();
  renderList(kind);
  updateDock();
}

function renderSmeta() {
  updateSmeta();
}

function updateSmeta() {
  const listEl = document.getElementById('smeta-items-list');
  if (!listEl) return;
  listEl.innerHTML = '';
  const curr = typeof getCurrSymbol === 'function' ? getCurrSymbol() : currentCurrency;

  let workSum = 0;
  let matSum = 0;
  let totalRows = 0;

  ['work', 'material'].forEach(kind => {
    const keys = Object.keys(quantities[kind] || {}).filter(k => parseFloat(quantities[kind][k]) > 0);
    if (!keys.length) return;

    const sub = document.createElement('div');
    sub.style.cssText = 'font-size:12px; font-weight:800; color:#3b82f6; text-transform:uppercase; margin:8px 0 6px;';
    sub.textContent = kind === 'work' ? '🛠 Электромонтажные работы' : '📦 Материалы и оборудование';
    listEl.appendChild(sub);

    keys.forEach(idx => {
      const item = prices[kind][idx];
      const q = parseFloat(quantities[kind][idx]);
      if (!item || !q) return;

      totalRows++;
      const rowSum = q * parseFloat(item.price);
      if (kind === 'work') workSum += rowSum;
      else matSum += rowSum;

      const row = document.createElement('div');
      row.className = 'smeta-row';

      const left = document.createElement('div');
      left.style.flex = '1';

      const title = document.createElement('div');
      title.style.cssText = 'font-weight:700; font-size:13.5px; color:var(--primary);';
      title.textContent = item.name;

      const meta = document.createElement('div');
      meta.style.cssText = 'font-size:12px; color:var(--muted); margin-top:2px;';
      meta.textContent = Number(item.price).toFixed(2) + ' ' + curr + ' × ' + q + ' ' + item.unit + ' = ' + rowSum.toFixed(2) + ' ' + curr;

      left.appendChild(title);
      left.appendChild(meta);

      const right = document.createElement('div');
      right.style.cssText = 'display:flex; align-items:center; gap:6px;';

      const qInp = document.createElement('input');
      qInp.type = 'number';
      qInp.setAttribute('step', 'any');
      qInp.setAttribute('inputmode', 'decimal');
      qInp.value = q;
      qInp.style.cssText = 'width:58px; padding:6px; border:1.5px solid #cbd5e1; border-radius:8px; text-align:center; font-weight:700; font-size:16px;';
      qInp.onfocus = function() { this.select(); };
      qInp.onchange = () => {
        const val = parseFloat(qInp.value.replace(',', '.'));
        if (isNaN(val) || val <= 0) delete quantities[kind][idx];
        else quantities[kind][idx] = val;
        updateSmeta();
        renderList(kind);
        updateDock();
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.textContent = '✕';
      delBtn.style.cssText = 'background:#fee2e2; color:#dc2626; border:none; border-radius:8px; width:30px; height:30px; font-weight:800; cursor:pointer;';
      delBtn.onclick = () => {
        delete quantities[kind][idx];
        updateSmeta();
        renderList(kind);
        updateDock();
      };

      right.appendChild(qInp);
      right.appendChild(delBtn);
      row.appendChild(left);
      row.appendChild(right);
      listEl.appendChild(row);
    });
  });

  if (totalRows === 0) {
    listEl.innerHTML = '<div style="text-align:center; color:var(--muted); padding:18px 0; font-size:13px;">Смета пуста. Выберите позиции во вкладках «Работа» или «Материал».</div>';
  }

  const subTotal = workSum + matSum;
  const percent = getSmetaPercent();
  const delta = subTotal * (percent / 100);
  const grand = Math.max(0, subTotal + delta);

  document.getElementById('lbl-breakdown').textContent =
    'Работы: ' + workSum.toFixed(2) + ' ' + curr + ' | Материалы: ' + matSum.toFixed(2) + ' ' + curr;

  const pctInfo = document.getElementById('lbl-percent-info');
  if (pctInfo) {
    if (percent !== 0 && subTotal > 0) {
      const sign = percent > 0 ? '+' : '';
      const label = percent > 0 ? 'Надбавка' : 'Скидка';
      pctInfo.style.display = 'block';
      pctInfo.style.color = percent > 0 ? '#10b981' : '#ef4444';
      pctInfo.textContent = label + ' (' + sign + percent + '%): ' + sign + delta.toFixed(2) + ' ' + curr;
    } else {
      pctInfo.style.display = 'none';
    }
  }

  document.getElementById('lbl-final').textContent = 'ИТОГО: ' + grand.toFixed(2) + ' ' + curr;
}

function resetAll() {
  if (!confirm('Очистить текущую смету?')) return;
  quantities = { work: {}, material: {} };
  activeObjectId = null;
  const pctInp = document.getElementById('smeta-percent');
  if (pctInp) pctInp.value = '';
  updateActiveBadge();
  renderList('work');
  renderList('material');
  updateSmeta();
  updateDock();
}

function updateActiveBadge() {
  const badge = document.getElementById('active-obj-badge');
  if (!badge) return;
  if (!activeObjectId) {
    badge.style.display = 'none';
    return;
  }
  const objs = JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]');
  const found = objs.find(o => o.id === activeObjectId);
  if (found) {
    badge.style.display = 'block';
    badge.textContent = '📂 Редактируется объект: ' + (found.client || 'Без названия');
  } else {
    badge.style.display = 'none';
  }
}

function saveCurrentObject() {
  const hasItems = Object.keys(quantities.work).length > 0 || Object.keys(quantities.material).length > 0;
  if (!hasItems) {
    alert('Смета пуста — добавьте хотя бы одну позицию.');
    return;
  }

  const clientInput = document.getElementById('client');
  let clientName = (clientInput?.value || '').trim();
  if (!clientName) {
    clientName = 'Объект от ' + new Date().toLocaleDateString('ru-RU') + ' ' + new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (clientInput) clientInput.value = clientName;
  }

  const totals = calcTotals();
  const objs = JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]');
  const payload = {
    id: activeObjectId || ('obj_' + Date.now()),
    date: new Date().toLocaleDateString('ru-RU'),
    client: clientName,
    currency: currentCurrency,
    percent: totals.percent,
    total: totals.finalTotal.toFixed(2),
    quantities: JSON.parse(JSON.stringify(quantities))
  };

  const existingIdx = objs.findIndex(o => o.id === payload.id);
  if (existingIdx >= 0) {
    objs[existingIdx] = payload;
  } else {
    objs.unshift(payload);
  }

  activeObjectId = payload.id;
  localStorage.setItem(STORAGE_OBJECTS, JSON.stringify(objs));
  updateActiveBadge();
  alert('💾 Смета по объекту «' + payload.client + '» сохранена!');
}

function createNewObject() {
  quantities = { work: {}, material: {} };
  activeObjectId = null;
  const clientEl = document.getElementById('client');
  const pctInp = document.getElementById('smeta-percent');
  if (clientEl) clientEl.value = '';
  if (pctInp) pctInp.value = '';
  updateActiveBadge();
  renderList('work');
  renderList('material');
  updateDock();
  switchTab('work');
}

function loadObjectToSmeta(id) {
  const objs = JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]');
  const found = objs.find(o => o.id === id);
  if (!found) return;

  quantities = JSON.parse(JSON.stringify(found.quantities || { work: {}, material: {} }));
  activeObjectId = found.id;
  const clientEl = document.getElementById('client');
  if (clientEl) clientEl.value = found.client || '';
  const pctInp = document.getElementById('smeta-percent');
  if (pctInp) pctInp.value = found.percent ? found.percent : '';

  if (found.currency) {
    currentCurrency = found.currency;
    const sel = document.getElementById('currency-select');
    if (sel) sel.value = currentCurrency;
  }

  updateActiveBadge();
  renderList('work');
  renderList('material');
  updateDock();
  switchTab('smeta');
}

function deleteSavedObject(id) {
  if (!confirm('Удалить этот сохранённый объект?')) return;
  let objs = JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]');
  objs = objs.filter(o => o.id !== id);
  localStorage.setItem(STORAGE_OBJECTS, JSON.stringify(objs));
  if (activeObjectId === id) {
    activeObjectId = null;
    updateActiveBadge();
  }
  renderObjects();
}

function renderObjects() {
  renderObjectsList();
}

function renderObjectsList() {
  const container = document.getElementById('objects-list');
  if (!container) return;
  const objs = JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]');
  container.innerHTML = '';

  if (!objs.length) {
    container.innerHTML = '<div style="text-align:center; color:var(--muted); padding:24px 0; font-size:13px;">Сохранённых объектов пока нет.</div>';
    return;
  }

  objs.forEach(obj => {
    const card = document.createElement('div');
    card.className = 'smeta-card';
    card.style.marginBottom = '10px';

    const title = document.createElement('div');
    title.style.cssText = 'font-weight:800; font-size:15px; color:var(--primary);';
    title.textContent = obj.client || 'Без названия';

    const meta = document.createElement('div');
    meta.style.cssText = 'font-size:12px; color:var(--muted); margin:4px 0 10px;';
    const pctStr = obj.percent ? ' (' + (obj.percent > 0 ? '+' : '') + obj.percent + '%)' : '';
    meta.textContent = 'Дата: ' + obj.date + ' | Итого: ' + obj.total + ' ' + (obj.currency || currentCurrency) + pctStr;

    const btns = document.createElement('div');
    btns.style.cssText = 'display:flex; gap:8px;';

    const btnOpen = document.createElement('button');
    btnOpen.type = 'button';
    btnOpen.className = 'btn-sm btn-blue';
    btnOpen.style.flex = '1';
    btnOpen.textContent = '✏️ Редактировать в смете';
    btnOpen.onclick = () => loadObjectToSmeta(obj.id);

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-sm btn-red';
    btnDel.textContent = '🗑';
    btnDel.onclick = () => deleteSavedObject(obj.id);

    btns.appendChild(btnOpen);
    btns.appendChild(btnDel);
    card.appendChild(title);
    card.appendChild(meta);
    card.appendChild(btns);
    container.appendChild(card);
  });
}

function openCalcModal() {
  const m = document.getElementById('calc-modal');
  if (m) m.style.display = 'flex';
}

function closeCalcModal() {
  const m = document.getElementById('calc-modal');
  if (m) m.style.display = 'none';
}

function runElectroCalc() {
  const kw = parseFloat(String(document.getElementById('calc-kw').value).replace(',', '.'));
  const volt = document.querySelector('input[name="calcVolt"]:checked')?.value || '220';
  const res = document.getElementById('calc-result');
  if (!res) return;

  if (isNaN(kw) || kw <= 0) {
    res.innerHTML = '<div style="font-size:13px; color:var(--muted); text-align:center;">Введите мощность в кВт для расчёта</div>';
    return;
  }

  const current = volt === '220' ? (kw * 1000) / 220 : (kw * 1000) / (1.732 * 380 * 0.92);
  let cable = '1.5 мм²';
  let breaker = '10 А';

  if (current <= 10) { cable = '1.5 мм² (медь)'; breaker = '10 А'; }
  else if (current <= 16) { cable = '1.5–2.5 мм² (медь)'; breaker = '16 А'; }
  else if (current <= 25) { cable = '2.5–4 мм² (медь)'; breaker = '25 А'; }
  else if (current <= 32) { cable = '4–6 мм² (медь)'; breaker = '32 А'; }
  else if (current <= 40) { cable = '6–10 мм² (медь)'; breaker = '40 А'; }
  else if (current <= 50) { cable = '10 мм² (медь)'; breaker = '50 А'; }
  else { cable = 'от 16 мм² (медь)'; breaker = '63 А и выше'; }

  res.innerHTML =
    '<div style="font-size:13px; color:var(--primary); font-weight:700;">Расчётный ток: ' + current.toFixed(1) + ' А</div>' +
    '<div style="font-size:13px; color:#3b82f6; font-weight:800; margin-top:4px;">Кабель: ' + cable + ' | Автомат: ' + breaker + '</div>';
}

async function exportBackup() {
  const data = {
    app: 'Amperplus',
    exportedAt: new Date().toISOString(),
    prices,
    objects: JSON.parse(localStorage.getItem(STORAGE_OBJECTS) || '[]'),
    shieldModules: JSON.parse(localStorage.getItem(STORAGE_SHIELD) || '[]')
  };
  const jsonStr = JSON.stringify(data, null, 2);
  const fileName = 'amperplus_backup_' + new Date().toISOString().slice(0, 10) + '.json';
  const blob = new Blob([jsonStr], { type: 'application/json' });

  try {
    await saveAndShareFile(blob, fileName, 'Резервная копия Amperplus');
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (msg.toLowerCase().includes('cancel') || msg.toLowerCase().includes('abort')) return;
    alert('❌ Ошибка сохранения файла: ' + msg);
  }
}

async function importBackup(input) {
  const file = input.files && input.files[0];
  if (!file) return;
  try {
    let rawText = await new Response(file).text();
    rawText = String(rawText || '').replace(/^﻿/, '').trim();
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1) {
      rawText = rawText.slice(firstBrace, lastBrace + 1);
    }

    const data = JSON.parse(rawText);
    if (!data || (!data.prices && !data.objects && !data.shieldModules)) {
      alert('❌ Выбранный файл не является резервной копией Amperplus.');
      input.value = '';
      return;
    }
    if (data.prices) {
      prices = data.prices;
      savePrices();
      updateCategoryLists();
    }
    if (data.objects) {
      localStorage.setItem(STORAGE_OBJECTS, JSON.stringify(data.objects));
    }
    if (Array.isArray(data.shieldModules) && data.shieldModules.length) {
      shieldModules = data.shieldModules;
      saveShieldModules();
    }
    renderList('work');
    renderList('material');
    renderObjectsList();
    alert('✅ База прайса и объектов успешно восстановлена!');
  } catch (err) {
    alert('❌ Ошибка чтения файла. Выберите файл формата .json, созданный кнопкой «Сохранить базу».');
  }
  input.value = '';
}

function loadShieldModules() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_SHIELD) || '[]');
    if (Array.isArray(saved) && saved.length) {
      shieldModules = saved;
      return;
    }
  } catch (e) {}
  shieldModules = [
    { label: 'Вводной автомат', poles: 2, color: '#ef4444' },
    { label: 'Реле напряжения', poles: 2, color: '#ef4444' },
    { label: 'УЗО Санузел', poles: 2, color: '#10b981' },
    { label: 'Стиральная машина', poles: 1, color: '#3b82f6' },
    { label: 'Кухня розетки', poles: 1, color: '#3b82f6' },
    { label: 'Комната розетки', poles: 1, color: '#3b82f6' },
    { label: 'Освещение', poles: 1, color: '#eab308' }
  ];
}

function saveShieldModules() {
  localStorage.setItem(STORAGE_SHIELD, JSON.stringify(shieldModules));
}

function openShieldModal() {
  loadShieldModules();
  renderShieldPreview();
  const m = document.getElementById('shield-modal');
  if (m) m.style.display = 'flex';
}

function closeShieldModal() {
  const m = document.getElementById('shield-modal');
  if (m) m.style.display = 'none';
}

function fillPresetShield() {
  shieldModules = [
    { label: 'Вводной 40А', poles: 2, color: '#ef4444' },
    { label: 'Реле напряж.', poles: 2, color: '#ef4444' },
    { label: 'Варочная панель', poles: 2, color: '#ef4444' },
    { label: 'УЗО Мокрые зоны', poles: 2, color: '#10b981' },
    { label: 'Стиральная маш.', poles: 1, color: '#3b82f6' },
    { label: 'Бойлер', poles: 1, color: '#3b82f6' },
    { label: 'Кухня фартук', poles: 1, color: '#3b82f6' },
    { label: 'Холодильник', poles: 1, color: '#3b82f6' },
    { label: 'Розетки жилые', poles: 1, color: '#3b82f6' },
    { label: 'Свет квартира', poles: 1, color: '#eab308' },
    { label: 'Роутер / Слаботоч.', poles: 1, color: '#64748b' }
  ];
  saveShieldModules();
  renderShieldPreview();
}

function clearShieldModules() {
  shieldModules = [];
  saveShieldModules();
  renderShieldPreview();
}

function addShieldModule() {
  const inp = document.getElementById('sh-label');
  const polesEl = document.getElementById('sh-poles');
  const colorEl = document.getElementById('sh-color');
  const label = (inp?.value || '').trim();
  if (!label) {
    alert('Введите подпись автомата!');
    return;
  }
  shieldModules.push({
    label,
    poles: parseInt(polesEl?.value || '1', 10),
    color: colorEl?.value || '#3b82f6'
  });
  saveShieldModules();
  if (inp) {
    inp.value = '';
    inp.focus();
  }
  renderShieldPreview();
}

function removeShieldModule(idx) {
  shieldModules.splice(idx, 1);
  saveShieldModules();
  renderShieldPreview();
}

function renderShieldPreview() {
  const box = document.getElementById('shield-preview');
  if (!box) return;
  box.innerHTML = '';
  if (!shieldModules.length) {
    box.innerHTML = '<div style="width:100%; text-align:center; color:#94a3b8; font-size:12.5px; padding:16px 0;">Добавьте автоматы или нажмите «Типовой щит»</div>';
    return;
  }
  shieldModules.forEach((mod, idx) => {
    const w = mod.poles * 46;
    const item = document.createElement('div');
    item.style.cssText = 'width:' + w + 'px; min-height:66px; background:#fff; border:1.5px solid #cbd5e1; border-radius:6px; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; position:relative; box-shadow:0 1px 2px rgba(0,0,0,0.05);';

    const bar = document.createElement('div');
    bar.style.cssText = 'height:12px; background:' + mod.color + '; color:#fff; font-size:9px; font-weight:800; display:flex; align-items:center; justify-content:center;';
    bar.textContent = mod.poles + 'P';

    const txt = document.createElement('div');
    txt.style.cssText = 'padding:3px; font-size:10px; font-weight:700; color:#0f172a; text-align:center; line-height:1.15; word-break:break-word; flex:1; display:flex; align-items:center; justify-content:center;';
    txt.textContent = mod.label;

    const del = document.createElement('button');
    del.type = 'button';
    del.textContent = '×';
    del.style.cssText = 'position:absolute; top:-2px; right:1px; border:none; background:transparent; color:#fff; font-size:12px; font-weight:900; cursor:pointer; line-height:1;';
    del.onclick = () => removeShieldModule(idx);

    item.appendChild(bar);
    item.appendChild(txt);
    item.appendChild(del);
    box.appendChild(item);
  });
}

async function exportShieldPdf() {
  if (!shieldModules.length) {
    alert('Добавьте хотя бы один модуль в щит!');
    return;
  }
  if (typeof html2pdf === 'undefined') {
    alert('Модуль PDF не загружен');
    return;
  }

  const btn = document.getElementById('btn-export-shield');
  const oldText = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Формируем PDF...';
  }

  if (typeof ensureHtml2PdfFixStyle === 'function') {
    ensureHtml2PdfFixStyle();
  }

  const clientName = (document.getElementById('client')?.value || '').trim();
  const wrapper = document.createElement('div');
  wrapper.style.cssText = 'padding:12mm; font-family:Arial, sans-serif; color:#000; background:#fff; width:190mm; box-sizing:border-box;';

  const hdr = document.createElement('div');
  hdr.style.cssText = 'font-size:13px; font-weight:700; margin-bottom:4mm; border-bottom:1px solid #cbd5e1; padding-bottom:2mm;';
  hdr.textContent = 'Маркировка электрощита (масштаб 1:1 — 18 мм / модуль)' + (clientName ? ' | Объект: ' + clientName : '');
  wrapper.appendChild(hdr);

  const hint = document.createElement('div');
  hint.style.cssText = 'font-size:10px; color:#475569; margin-bottom:6mm;';
  hint.textContent = 'Печатать в масштабе 100% (Реальный размер). Вырезать по контуру.';
  wrapper.appendChild(hint);

  const rail = document.createElement('div');
  rail.style.cssText = 'display:flex; flex-wrap:wrap; gap:0; align-items:stretch;';

  shieldModules.forEach(mod => {
    const widthMm = mod.poles * 18;
    const cell = document.createElement('div');
    cell.style.cssText = 'width:' + widthMm + 'mm; height:24mm; border:0.4mm dashed #64748b; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between; overflow:hidden; margin-bottom:4mm;';

    const topBar = document.createElement('div');
    topBar.style.cssText = 'height:5mm; background:' + mod.color + '; color:#fff; font-size:7.5pt; font-weight:700; display:flex; align-items:center; justify-content:center; letter-spacing:0.3px;';
    topBar.textContent = mod.poles + 'P';

    const body = document.createElement('div');
    body.style.cssText = 'flex:1; padding:1mm; font-size:7.5pt; font-weight:700; text-align:center; display:flex; align-items:center; justify-content:center; line-height:1.15; word-break:break-word; color:#0f172a;';
    body.textContent = mod.label;

    cell.appendChild(topBar);
    cell.appendChild(body);
    rail.appendChild(cell);
  });

  wrapper.appendChild(rail);

  const fileName = 'markirovka_shita_' + new Date().toISOString().slice(0, 10) + '.pdf';
  const opt = {
    margin: 5,
    filename: fileName,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      scrollX: 0,
      scrollY: 0,
      logging: false
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  try {
    const pdfBlob = await html2pdf().set(opt).from(wrapper).outputPdf('blob');
    await saveAndShareFile(pdfBlob, fileName, 'Маркировка электрощита PDF');
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (msg.toLowerCase().includes('cancel') || msg.toLowerCase().includes('abort')) return;
    alert('❌ Ошибка при создании PDF наклеек: ' + msg);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = oldText || '📄 Скачать / Отправить PDF наклеек (1:1)';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadState();
  updateCategoryLists();
  renderList('work');
  renderList('material');
  updateDock();

  const contractorInp = document.getElementById('contractor');
  if (contractorInp) {
    contractorInp.addEventListener('input', () => {
      localStorage.setItem('amperplus_contractor', contractorInp.value);
    });
  }
});
