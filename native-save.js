let _pendingShare = null;

function getMimeTypeByName(fileName, fallback) {
  const lower = String(fileName || '').toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.json')) return 'application/json';
  return fallback || 'application/octet-stream';
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 15000);
}

function openShareReadyModal(file, blob, fileName, titleText) {
  _pendingShare = { file, blob, fileName, titleText };
  const modal = document.getElementById('share-ready-modal');
  const nameEl = document.getElementById('share-ready-filename');
  const sendBtn = document.getElementById('btn-share-ready-send');
  const dlBtn = document.getElementById('btn-share-ready-download');

  if (!modal || !sendBtn || !dlBtn) {
    triggerBlobDownload(blob, fileName);
    return;
  }

  if (nameEl) nameEl.textContent = 'Файл: ' + fileName;

  sendBtn.onclick = async () => {
    if (!_pendingShare) return;
    const { file: f, blob: b, fileName: fn, titleText: tt } = _pendingShare;
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [f] }))) {
        await navigator.share({
          files: [f],
          title: tt || fn
        });
        closeShareReadyModal();
      } else {
        triggerBlobDownload(b, fn);
        closeShareReadyModal();
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      triggerBlobDownload(b, fn);
      closeShareReadyModal();
    }
  };

  dlBtn.onclick = () => {
    if (!_pendingShare) return;
    triggerBlobDownload(_pendingShare.blob, _pendingShare.fileName);
    closeShareReadyModal();
  };

  modal.style.display = 'flex';
}

function closeShareReadyModal() {
  const modal = document.getElementById('share-ready-modal');
  if (modal) modal.style.display = 'none';
  _pendingShare = null;
}

async function saveAndShareFile(blob, fileName, titleText) {
  const mimeType = blob.type || getMimeTypeByName(fileName);
  const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });

  let file = null;
  try {
    file = new File([typedBlob], fileName, {
      type: mimeType,
      lastModified: Date.now()
    });
  } catch (e) {
    file = null;
  }

  const canShareFiles = !!(
    file &&
    typeof navigator.share === 'function' &&
    (!navigator.canShare || navigator.canShare({ files: [file] }))
  );

  if (canShareFiles) {
    try {
      await navigator.share({
        files: [file],
        title: titleText || fileName
      });
      return true;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        return true;
      }
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        openShareReadyModal(file, typedBlob, fileName, titleText);
        return true;
      }
    }
  }

  triggerBlobDownload(typedBlob, fileName);
  return true;
}

async function saveAndShareNativeFile(blob, fileName, titleText) {
  return saveAndShareFile(blob, fileName, titleText);
}
