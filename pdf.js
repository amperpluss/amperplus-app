function escapeHtmlPdf(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSmetaBlankHtml() {
  const curr = typeof getCurrSymbol === 'function' ? getCurrSymbol() : (typeof currentCurrency !== 'undefined' ? currentCurrency : 'BYN');
  const contractor = (document.getElementById('contractor')?.value || '').trim() || 'Не указан';
  const client = (document.getElementById('client')?.value || '').trim() || 'Не указан';
  const dateStr = new Date().toLocaleDateString('ru-RU');

  let workRows = '';
  let matRows = '';
  let workSum = 0;
  let matSum = 0;
  let nWork = 0;
  let nMat = 0;

  Object.keys(quantities.work || {}).forEach(idx => {
    const q = parseFloat(quantities.work[idx] || 0);
    const item = prices.work[idx];
    if (q > 0 && item) {
      nWork++;
      const sum = q * parseFloat(item.price || 0);
      workSum += sum;
      workRows +=
        '<tr>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#475569;">' + nWork + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 5px; color:#0f172a; word-wrap:break-word; overflow-wrap:break-word;">' + escapeHtmlPdf(item.name) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#334155;">' + escapeHtmlPdf(item.unit) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#334155;">' + q + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 3px; text-align:right; color:#334155; white-space:nowrap;">' + Number(item.price).toFixed(2) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 4px; text-align:right; color:#0f172a; font-weight:600; white-space:nowrap;">' + sum.toFixed(2) + '</td>' +
        '</tr>';
    }
  });

  Object.keys(quantities.material || {}).forEach(idx => {
    const q = parseFloat(quantities.material[idx] || 0);
    const item = prices.material[idx];
    if (q > 0 && item) {
      nMat++;
      const sum = q * parseFloat(item.price || 0);
      matSum += sum;
      matRows +=
        '<tr>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#475569;">' + nMat + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 5px; color:#0f172a; word-wrap:break-word; overflow-wrap:break-word;">' + escapeHtmlPdf(item.name) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#334155;">' + escapeHtmlPdf(item.unit) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 2px; text-align:center; color:#334155;">' + q + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 3px; text-align:right; color:#334155; white-space:nowrap;">' + Number(item.price).toFixed(2) + '</td>' +
        '<td style="border:1px solid #cbd5e1; padding:5px 4px; text-align:right; color:#0f172a; font-weight:600; white-space:nowrap;">' + sum.toFixed(2) + '</td>' +
        '</tr>';
    }
  });

  const subTotal = workSum + matSum;
  const percent = typeof getSmetaPercent === 'function' ? getSmetaPercent() : 0;
  const delta = subTotal * (percent / 100);
  const grandTotal = Math.max(0, subTotal + delta);

  let html =
    '<div style="font-family:Arial, sans-serif; color:#0f172a; background:#ffffff; padding:8px; font-size:11px; line-height:1.35; width:740px; max-width:100%; box-sizing:border-box;">' +
    '<div style="font-size:13.5px; font-weight:800; color:#0f172a; text-transform:uppercase; border-bottom:2px solid #0f172a; padding-bottom:5px; margin-bottom:8px;">' +
    'СМЕТА НА ЭЛЕКТРОМОНТАЖНЫЕ РАБОТЫ И МАТЕРИАЛЫ от ' + dateStr +
    '</div>' +
    '<div style="margin-bottom:10px; font-size:11.5px; color:#1e293b; line-height:1.45;">' +
    '<div>Подрядчик: ' + escapeHtmlPdf(contractor) + '</div>' +
    '<div>Заказчик / Объект: ' + escapeHtmlPdf(client) + '</div>' +
    '</div>' +
    '<table style="width:100%; table-layout:fixed; border-collapse:collapse; font-size:10px;">' +
    '<colgroup>' +
    '<col style="width:7%;" />' +
    '<col style="width:41%;" />' +
    '<col style="width:10%;" />' +
    '<col style="width:10%;" />' +
    '<col style="width:15%;" />' +
    '<col style="width:17%;" />' +
    '</colgroup>' +
    '<thead>' +
    '<tr style="background:#0f172a; color:#ffffff; font-weight:700;">' +
    '<th style="border:1px solid #0f172a; padding:6px 2px; text-align:center;">№</th>' +
    '<th style="border:1px solid #0f172a; padding:6px 4px; text-align:left;">Наименование</th>' +
    '<th style="border:1px solid #0f172a; padding:6px 2px; text-align:center;">Ед.</th>' +
    '<th style="border:1px solid #0f172a; padding:6px 2px; text-align:center;">Кол.</th>' +
    '<th style="border:1px solid #0f172a; padding:6px 3px; text-align:right;">Цена</th>' +
    '<th style="border:1px solid #0f172a; padding:6px 4px; text-align:right;">Сумма</th>' +
    '</tr>' +
    '</thead>' +
    '<tbody>';

  if (workRows) {
    html +=
      '<tr><td colspan="6" style="border:1px solid #cbd5e1; background:#e2e8f0; padding:5px 6px; font-weight:800; color:#0f172a;">Электромонтажные работы</td></tr>' +
      workRows +
      '<tr>' +
      '<td colspan="4" style="border:1px solid #cbd5e1; padding:6px 5px; font-weight:700; color:#0f172a;">Итого по разделу «Работы»:</td>' +
      '<td colspan="2" style="border:1px solid #cbd5e1; padding:6px 4px; text-align:right; font-weight:800; color:#0f172a; white-space:nowrap;">' + workSum.toFixed(2) + ' ' + escapeHtmlPdf(curr) + '</td>' +
      '</tr>';
  }

  if (matRows) {
    html +=
      '<tr><td colspan="6" style="border:1px solid #cbd5e1; background:#e2e8f0; padding:5px 6px; font-weight:800; color:#0f172a;">Материалы и оборудование</td></tr>' +
      matRows +
      '<tr>' +
      '<td colspan="4" style="border:1px solid #cbd5e1; padding:6px 5px; font-weight:700; color:#0f172a;">Итого по разделу «Материалы»:</td>' +
      '<td colspan="2" style="border:1px solid #cbd5e1; padding:6px 4px; text-align:right; font-weight:800; color:#0f172a; white-space:nowrap;">' + matSum.toFixed(2) + ' ' + escapeHtmlPdf(curr) + '</td>' +
      '</tr>';
  }

  if (percent !== 0 && subTotal > 0) {
    const sign = percent > 0 ? '+' : '';
    const rowTitle = (percent > 0 ? 'Надбавка' : 'Скидка') + ' (' + sign + percent + '%):';
    html +=
      '<tr style="background:#f8fafc;">' +
      '<td colspan="4" style="border:1px solid #cbd5e1; padding:6px 5px; font-weight:700; color:#334155;">' + rowTitle + '</td>' +
      '<td colspan="2" style="border:1px solid #cbd5e1; padding:6px 4px; text-align:right; font-weight:700; color:#334155; white-space:nowrap;">' + sign + delta.toFixed(2) + ' ' + escapeHtmlPdf(curr) + '</td>' +
      '</tr>';
  }

  html +=
    '<tr style="background:#fef08a;">' +
    '<td colspan="4" style="border:1px solid #cbd5e1; padding:7px 5px; font-weight:900; font-size:11px; color:#0f172a;">ИТОГО К ОПЛАТЕ:</td>' +
    '<td colspan="2" style="border:1px solid #cbd5e1; padding:7px 4px; text-align:right; font-weight:900; font-size:11px; color:#0f172a; white-space:nowrap;">' + grandTotal.toFixed(2) + ' ' + escapeHtmlPdf(curr) + '</td>' +
    '</tr>' +
    '</tbody></table></div>';

  return html;
}

function showBlank() {
  const hasWork = Object.keys(quantities.work || {}).some(k => parseFloat(quantities.work[k]) > 0);
  const hasMat = Object.keys(quantities.material || {}).some(k => parseFloat(quantities.material[k]) > 0);
  if (!hasWork && !hasMat) {
    alert('Смета пуста — выберите хотя бы одну позицию!');
    return;
  }
  const paper = document.getElementById('blank-paper-content');
  const modal = document.getElementById('blank-modal');
  if (paper) {
    paper.innerHTML = buildSmetaBlankHtml();
    const inner = paper.firstElementChild;
    if (inner) inner.style.width = '100%';
  }
  if (modal) modal.style.display = 'flex';
}

function closeBlank() {
  const modal = document.getElementById('blank-modal');
  if (modal) modal.style.display = 'none';
}

function ensureHtml2PdfFixStyle() {
  if (document.getElementById('html2pdf-top-fix')) return;
  const st = document.createElement('style');
  st.id = 'html2pdf-top-fix';
  st.textContent =
    '.html2pdf__overlay { position: fixed !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important; width: 780px !important; height: auto !important; margin: 0 !important; padding: 0 !important; }' +
    '.html2pdf__container { position: static !important; top: 0 !important; left: 0 !important; right: auto !important; bottom: auto !important; margin: 0 !important; padding: 0 !important; width: 760px !important; height: auto !important; }';
  document.head.appendChild(st);
}

async function downloadSmetaPdf() {
  if (typeof html2pdf === 'undefined') {
    alert('Модуль генерации PDF не загружен');
    return;
  }

  const btn = document.getElementById('btn-download-pdf');
  const oldText = btn ? btn.textContent : '';
  if (btn) {
    btn.disabled = true;
    btn.textContent = '⏳ Формируем PDF...';
  }

  ensureHtml2PdfFixStyle();

  const htmlString = buildSmetaBlankHtml();
  const fileName = 'smeta_amperplus_' + new Date().toISOString().slice(0, 10) + '.pdf';
  const opt = {
    margin: 8,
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
    const pdfBlob = await html2pdf().set(opt).from(htmlString, 'string').outputPdf('blob');
    await saveAndShareFile(pdfBlob, fileName, 'Смета Amperplus PDF');
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (msg.toLowerCase().includes('cancel') || msg.toLowerCase().includes('abort')) return;
    alert('❌ Ошибка при создании PDF: ' + msg);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = oldText || '📥 Скачать / Отправить PDF';
    }
  }
}
