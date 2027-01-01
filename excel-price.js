// Модуль офлайн-импорта и экспорта прайса в Excel (.xlsx / .csv)

function safeGetItemCat(item) {
  if (typeof getItemCat === 'function') return getItemCat(item);
  return (item && (item.category || item.cat)) || 'Разное';
}

function safeSavePrices() {
  if (typeof savePrices === 'function') {
    savePrices();
  } else {
    try { localStorage.setItem('amperplus_prices', JSON.stringify(prices)); } catch (e) {}
  }
}

function safeRefreshPriceUi() {
  if (typeof updateCategoryLists === 'function') updateCategoryLists();
  if (typeof renderList === 'function') {
    renderList('work');
    renderList('material');
  }
  if (typeof updateDock === 'function') updateDock();
}

async function exportPriceExcel() {
  if (typeof XLSX === 'undefined') {
    alert('Библиотека Excel (xlsx.full.min.js) не загружена!');
    return;
  }

  const wb = XLSX.utils.book_new();

  const buildSheet = (items) => {
    const rows = [['Категория', 'Наименование', 'Ед. изм.', 'Цена']];
    (items || []).forEach(item => {
      rows.push([
        safeGetItemCat(item),
        item.name || '',
        item.unit || 'шт.',
        Number(item.price || 0)
      ]);
    });
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = [{ wch: 24 }, { wch: 42 }, { wch: 10 }, { wch: 12 }];
    return ws;
  };

  XLSX.utils.book_append_sheet(wb, buildSheet(prices.work), 'Работы');
  XLSX.utils.book_append_sheet(wb, buildSheet(prices.material), 'Материалы');

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });
  const fileName = 'Amperplus_Price_' + new Date().toISOString().slice(0, 10) + '.xlsx';

  if (typeof saveAndShareNativeFile === 'function') {
    const handled = await saveAndShareNativeFile(blob, fileName, 'Прайс Amperplus (Excel)');
    if (handled) return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function parsePriceNumber(val) {
  if (typeof val === 'number') return val;
  if (val === null || val === undefined || val === '') return NaN;
  const cleaned = String(val)
    .replace(/\s+/g, '')
    .replace(',', '.')
    .replace(/[^\d.-]/g, '');
  return parseFloat(cleaned);
}

function parseExcelSheetRows(rows) {
  const result = [];
  if (!rows || !rows.length) return result;

  let headerIdx = -1;
  let colCat = -1, colName = -1, colUnit = -1, colPrice = -1;

  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i].map(c => String(c || '').trim().toLowerCase());
    const idxName = row.findIndex(c => /наимен|назв|работ|материал|позиц|товар/.test(c));
    const idxPrice = row.findIndex(c => /цен|стоим|прайс|тариф/.test(c));

    if (idxName !== -1 && idxPrice !== -1) {
      headerIdx = i;
      colName = idxName;
      colPrice = idxPrice;
      colCat = row.findIndex(c => /катег|раздел|групп/.test(c));
      colUnit = row.findIndex(c => /ед|изм/.test(c));
      break;
    }
  }

  const startRow = headerIdx >= 0 ? headerIdx + 1 : 0;

  for (let i = startRow; i < rows.length; i++) {
    const r = rows[i];
    if (!r || !r.length) continue;

    let category = 'Разное';
    let name = '';
    let unit = 'шт.';
    let price = NaN;

    if (headerIdx >= 0) {
      if (colCat >= 0 && r[colCat]) category = String(r[colCat]).trim();
      name = String(r[colName] || '').trim();
      if (colUnit >= 0 && r[colUnit]) unit = String(r[colUnit]).trim();
      price = parsePriceNumber(r[colPrice]);
    } else {
      const nonEmpty = r.map(c => String(c || '').trim()).filter(Boolean);
      if (nonEmpty.length < 2) continue;

      if (nonEmpty.length >= 4) {
        category = nonEmpty[0];
        name = nonEmpty[1];
        unit = nonEmpty[2];
        price = parsePriceNumber(nonEmpty[3]);
      } else if (nonEmpty.length === 3) {
        name = nonEmpty[0];
        unit = nonEmpty[1];
        price = parsePriceNumber(nonEmpty[2]);
      } else {
        name = nonEmpty[0];
        price = parsePriceNumber(nonEmpty[1]);
      }
    }

    if (!name || isNaN(price) || price < 0) continue;
    result.push({ category: category || 'Разное', name, unit: unit || 'шт.', price });
  }

  return result;
}

function mergePriceList(existing, incoming, mode) {
  const current = Array.isArray(existing) ? existing : [];
  if (mode === 'replace') return incoming.slice();

  const keyOf = (x) => (safeGetItemCat(x) + '|' + (x.name || '')).trim().toLowerCase();
  const map = new Map();

  if (mode === 'sync') {
    // Оставляем только позиции, которые есть в Excel (удаляем отсутствующие), обновляя цены/ед.
    const incomingMap = new Map(incoming.map(item => [keyOf(item), item]));
    current.forEach(item => {
      const k = keyOf(item);
      if (incomingMap.has(k)) {
        const upd = incomingMap.get(k);
        map.set(k, Object.assign({}, item, upd));
        incomingMap.delete(k);
      }
    });
    incomingMap.forEach((item, k) => map.set(k, item));
    return Array.from(map.values());
  }

  // mode === 'append': обновляем совпадения и добавляем новые позиции
  current.forEach(item => map.set(keyOf(item), item));
  incoming.forEach(item => {
    const k = keyOf(item);
    map.set(k, Object.assign({}, map.get(k) || {}, item));
  });
  return Array.from(map.values());
}

async function importPriceExcel(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  if (typeof XLSX === 'undefined') {
    alert('Библиотека Excel (xlsx.full.min.js) не загружена!');
    input.value = '';
    return;
  }

  try {
    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });

    let importedWork = [];
    let importedMat = [];

    if (wb.SheetNames.length >= 2) {
      wb.SheetNames.forEach((sheetName, idx) => {
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '' });
        const parsed = parseExcelSheetRows(rows);
        if (/матер/i.test(sheetName)) {
          importedMat = importedMat.concat(parsed);
        } else if (/работ/i.test(sheetName)) {
          importedWork = importedWork.concat(parsed);
        } else if (idx === 0) {
          importedWork = importedWork.concat(parsed);
        } else if (idx === 1) {
          importedMat = importedMat.concat(parsed);
        }
      });
    } else {
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const parsed = parseExcelSheetRows(rows);
      const isMatTab = document.getElementById('tab-material')?.classList.contains('active');
      if (isMatTab) importedMat = parsed;
      else importedWork = parsed;
    }

    const totalFound = importedWork.length + importedMat.length;
    if (totalFound === 0) {
      alert('❌ Не удалось найти позиции с ценами.\n\nНажмите «📊 Прайс в Excel», чтобы скачать готовый шаблон, и заполните его.');
      input.value = '';
      return;
    }

    const choice = (prompt(
      'Найдено позиций:\n' +
      '🛠 Работы: ' + importedWork.length + '\n' +
      '📦 Материалы: ' + importedMat.length + '\n\n' +
      'Выберите режим загрузки:\n' +
      '1 — Добавить/обновить (сохранить старые и удалить лишнее нельзя)\n' +
      '2 — Синхронизировать (удалить позиции, которых нет в файле)\n' +
      '3 — Полностью заменить прайс',
      '1'
    ) || '').trim();

    if (!['1', '2', '3'].includes(choice)) {
      input.value = '';
      return;
    }

    const mode = choice === '3' ? 'replace' : (choice === '2' ? 'sync' : 'append');

    if (importedWork.length || mode === 'replace' || mode === 'sync') {
      prices.work = mergePriceList(prices.work, importedWork, mode);
    }
    if (importedMat.length || mode === 'replace' || mode === 'sync') {
      prices.material = mergePriceList(prices.material, importedMat, mode);
    }
    if (mode === 'replace') {
      quantities = { work: {}, material: {} };
    }

    safeSavePrices();
    safeRefreshPriceUi();

    alert('✅ Прайс из Excel успешно загружен!');
  } catch (err) {
    alert('❌ Ошибка чтения Excel: ' + (err && err.message ? err.message : err));
  }

  input.value = '';
}
