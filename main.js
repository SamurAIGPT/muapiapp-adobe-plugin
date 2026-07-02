/**
 * MuAPI Adobe UXP Plugin Main Controller (Higgsfield & Magnific Edition)
 * Supports Photoshop (PHXS), After Effects (AEFT), Premiere Pro (PPRO), and Browser Dev Mode
 */

(function () {
  'use strict';

  // State Management
  const state = {
    hostApp: 'browser', // 'phxs' | 'aeft' | 'ppro' | 'browser'
    apiKey: '',
    apiUrl: 'https://api.muapi.ai',
    isBusy: false,
    logs: [],
    catalogModels: [],
    rawFiles: {
      upscale: null,
      angles: null,
      relight: null,
      gen: null
    },
    uploadedMedia: {
      upscale: null,
      angles: null,
      relight: null,
      gen: null
    }
  };

  // DOM Elements
  const elements = {
    hostBadge: document.getElementById('hostBadge'),
    hostBadgeText: document.getElementById('hostBadgeText'),
    tabs: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    apiKeyInput: document.getElementById('apiKey'),
    apiUrlInput: document.getElementById('apiUrl'),
    btnSaveConfig: document.getElementById('btnSaveConfig'),
    btnCheckBalance: document.getElementById('btnCheckBalance'),
    balanceInfo: document.getElementById('balanceValue'),
    
    // Media Upload Elements
    upscaleFileInput: document.getElementById('upscaleFileInput'),
    upscaleUploadTrigger: document.getElementById('upscaleUploadTrigger'),
    upscalePreview: document.getElementById('upscalePreview'),
    upscalePreviewImg: document.getElementById('upscalePreviewImg'),
    upscaleRemoveBtn: document.getElementById('upscaleRemoveBtn'),

    anglesFileInput: document.getElementById('anglesFileInput'),
    anglesUploadTrigger: document.getElementById('anglesUploadTrigger'),
    anglesPreview: document.getElementById('anglesPreview'),
    anglesPreviewImg: document.getElementById('anglesPreviewImg'),
    anglesRemoveBtn: document.getElementById('anglesRemoveBtn'),

    relightFileInput: document.getElementById('relightFileInput'),
    relightUploadTrigger: document.getElementById('relightUploadTrigger'),
    relightPreview: document.getElementById('relightPreview'),
    relightPreviewImg: document.getElementById('relightPreviewImg'),
    relightRemoveBtn: document.getElementById('relightRemoveBtn'),

    genFileInput: document.getElementById('genFileInput'),
    genUploadTrigger: document.getElementById('genUploadTrigger'),
    genPreview: document.getElementById('genPreview'),
    genPreviewImg: document.getElementById('genPreviewImg'),
    genRemoveBtn: document.getElementById('genRemoveBtn'),
    img2imgUploadGroup: document.getElementById('img2imgUploadGroup'),

    // Upscale & Enhance
    upscaleModel: document.getElementById('upscaleModel'),
    upscaleScale: document.getElementById('upscaleScale'),
    upscaleCreativity: document.getElementById('upscaleCreativity'),
    creativityVal: document.getElementById('creativityVal'),
    upscaleResemblance: document.getElementById('upscaleResemblance'),
    resemblanceVal: document.getElementById('resemblanceVal'),
    upscalePrompt: document.getElementById('upscalePrompt'),
    btnUpscale: document.getElementById('btnUpscale'),

    // 3D Angles
    anglePreset: document.getElementById('anglePreset'),
    angleSubject: document.getElementById('angleSubject'),
    btnRotateAngle: document.getElementById('btnRotateAngle'),

    // Relight & Expand
    relightPreset: document.getElementById('relightPreset'),
    btnRelight: document.getElementById('btnRelight'),
    btnRemoveBg: document.getElementById('btnRemoveBg'),
    btnDecompose: document.getElementById('btnDecompose'),
    expandRatio: document.getElementById('expandRatio'),
    btnExpand: document.getElementById('btnExpand'),

    // Generative AI
    imgModel: document.getElementById('imgModel'),
    imgPrompt: document.getElementById('imgPrompt'),
    imgMode: document.getElementById('imgMode'),
    btnGenerateImage: document.getElementById('btnGenerateImage'),
    videoModel: document.getElementById('videoModel'),
    videoPrompt: document.getElementById('videoPrompt'),
    btnGenerateVideo: document.getElementById('btnGenerateVideo'),

    // Diagnostics & Footer
    logBox: document.getElementById('logBox'),
    btnClearLog: document.getElementById('btnClearLog'),
    btnReportDiag: document.getElementById('btnReportDiag'),
    progressContainer: document.getElementById('progressContainer'),
    progressBar: document.getElementById('progressBar'),
    statusLabel: document.getElementById('statusLabel'),
    statusTimer: document.getElementById('statusTimer')
  };

  // Helper to get effective API Base URL
  function getEffectiveApiUrl() {
    if (state.hostApp === 'browser' && typeof window !== 'undefined' && window.location.origin.includes('localhost')) {
      return window.location.origin;
    }
    return state.apiUrl || 'https://api.muapi.ai';
  }

  // Extract human readable error string from any error or response object
  function stringifyError(err) {
    if (!err) return 'Unknown error occurred.';
    if (typeof err === 'string') return err;
    if (err instanceof Error) return err.message;
    if (typeof err === 'object') {
      if (err.detail) return stringifyError(err.detail);
      if (err.message) return stringifyError(err.message);
      if (err.error) return stringifyError(err.error);
      try {
        return JSON.stringify(err);
      } catch (e) {
        return String(err);
      }
    }
    return String(err);
  }

  // Logging & Diagnostics
  function log(message, level = 'info') {
    const timestamp = new Date().toLocaleTimeString();
    const cleanMsg = typeof message === 'object' ? stringifyError(message) : message;
    const entry = `[${timestamp}] [${level.toUpperCase()}] ${cleanMsg}`;
    state.logs.push(entry);
    
    const div = document.createElement('div');
    div.className = `log-entry ${level}`;
    div.textContent = entry;
    elements.logBox.appendChild(div);
    elements.logBox.scrollTop = elements.logBox.scrollHeight;
  }

  // Set Progress & Status UI
  function setStatus(text, progress = null) {
    elements.statusLabel.textContent = text;
    if (progress !== null) {
      elements.progressContainer.classList.add('active');
      elements.progressBar.style.width = `${Math.min(100, Math.max(0, progress))}%`;
    } else {
      elements.progressContainer.classList.remove('active');
      elements.progressBar.style.width = '0%';
    }
  }

  // Detect Host Application
  function detectHostApp() {
    try {
      const uxp = require('uxp');
      if (uxp && uxp.host) {
        const name = uxp.host.name.toLowerCase();
        if (name.includes('photoshop')) {
          state.hostApp = 'phxs';
          elements.hostBadgeText.textContent = 'Photoshop';
          elements.hostBadge.className = 'host-badge ps';
        } else if (name.includes('after') || name.includes('ae')) {
          state.hostApp = 'aeft';
          elements.hostBadgeText.textContent = 'After Effects';
          elements.hostBadge.className = 'host-badge ae';
        } else if (name.includes('premiere')) {
          state.hostApp = 'ppro';
          elements.hostBadgeText.textContent = 'Premiere Pro';
          elements.hostBadge.className = 'host-badge pr';
        } else {
          state.hostApp = uxp.host.name;
          elements.hostBadgeText.textContent = uxp.host.name;
        }
        log(`Detected Adobe host app: ${uxp.host.name} (v${uxp.host.version})`, 'info');
        return;
      }
    } catch (e) {
      // Browser / Dev Mode
    }

    state.hostApp = 'browser';
    elements.hostBadgeText.textContent = 'DEV MODE';
    elements.hostBadge.className = 'host-badge browser';
    log('Browser Dev Mode active.', 'info');
  }

  // Upload File/Blob directly to MuAPI Cloud S3 (POST /api/v1/upload_file)
  async function uploadMediaToCdn(fileOrBlob) {
    if (elements.apiKeyInput) {
      const inputVal = elements.apiKeyInput.value.trim();
      if (inputVal) state.apiKey = inputVal;
    }

    if (!state.apiKey) {
      throw new Error('Please enter your MuAPI Key in the Settings tab.');
    }

    const baseUrl = getEffectiveApiUrl();
    log(`Uploading media file to Cloud S3 (${baseUrl}/api/v1/upload_file)...`, 'info');
    setStatus('Uploading media to Cloud S3...', 15);

    const formData = new FormData();
    const fileName = fileOrBlob.name || `asset_${Date.now()}.png`;
    formData.append('file', fileOrBlob, fileName);

    const res = await fetch(`${baseUrl}/api/v1/upload_file`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${state.apiKey}`,
        'x-api-key': state.apiKey
      },
      body: formData
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(stringifyError(errData) || `Cloud S3 upload failed HTTP ${res.status}`);
    }

    const data = await res.json();
    const cdnUrl = data.url || data.secure_url || data.file_url;
    if (!cdnUrl) {
      throw new Error('Cloud S3 upload failed: Backend response missing URL.');
    }

    log(`Cloud S3 CDN Upload Successful! Asset URL: ${cdnUrl}`, 'success');
    return cdnUrl;
  }

  // Bind File Upload Dropzones
  function setupMediaUploads() {
    const bindUpload = (triggerEl, inputEl, previewEl, previewImgEl, removeBtnEl, key) => {
      if (!triggerEl || !inputEl) return;

      triggerEl.addEventListener('click', () => inputEl.click());

      inputEl.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        // Save raw file reference for upload at task execution time
        state.rawFiles[key] = file;
        state.uploadedMedia[key] = null; // reset cached URL

        // Render local preview thumbnail instantly
        const reader = new FileReader();
        reader.onload = (evt) => {
          previewImgEl.src = evt.target.result;
          previewEl.style.display = 'flex';
          triggerEl.style.display = 'none';
        };
        reader.readAsDataURL(file);

        log(`Selected media file for ${key}: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`, 'info');
      });

      removeBtnEl.addEventListener('click', (e) => {
        e.stopPropagation();
        state.rawFiles[key] = null;
        state.uploadedMedia[key] = null;
        inputEl.value = '';
        previewImgEl.src = '';
        previewEl.style.display = 'none';
        triggerEl.style.display = 'flex';
        log(`Removed uploaded media from ${key}`, 'info');
      });
    };

    bindUpload(elements.upscaleUploadTrigger, elements.upscaleFileInput, elements.upscalePreview, elements.upscalePreviewImg, elements.upscaleRemoveBtn, 'upscale');
    bindUpload(elements.anglesUploadTrigger, elements.anglesFileInput, elements.anglesPreview, elements.anglesPreviewImg, elements.anglesRemoveBtn, 'angles');
    bindUpload(elements.relightUploadTrigger, elements.relightFileInput, elements.relightPreview, elements.relightPreviewImg, elements.relightRemoveBtn, 'relight');
    bindUpload(elements.genUploadTrigger, elements.genFileInput, elements.genPreview, elements.genPreviewImg, elements.genRemoveBtn, 'gen');
  }

  // Fetch Live Model Catalog directly from Database GET /api/v1/models
  async function fetchLiveModelCatalog() {
    try {
      const baseUrl = getEffectiveApiUrl();
      log(`Fetching model catalog from database: ${baseUrl}/api/v1/models...`, 'info');

      const res = await fetch(`${baseUrl}/api/v1/models`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(stringifyError(errData) || `HTTP ${res.status}: ${res.statusText}`);
      }

      const data = await res.json();
      const models = data.models || [];
      if (!models.length) {
        throw new Error('Database returned an empty model list.');
      }

      state.catalogModels = models;
      log(`Loaded ${models.length} active models from Database!`, 'success');

      // Populate Image Models Select (#imgModel)
      const t2iModels = models.filter(m => m.category === 'Text to Image');
      if (t2iModels.length && elements.imgModel) {
        elements.imgModel.innerHTML = t2iModels.map(m => 
          `<option value="${m.name}">${m.name}</option>`
        ).join('');
      }

      // Populate Video Models Select (#videoModel)
      const t2vModels = models.filter(m => m.category === 'Text to Video' || m.category === 'Image to Video');
      if (t2vModels.length && elements.videoModel) {
        elements.videoModel.innerHTML = t2vModels.map(m => 
          `<option value="${m.name}">${m.name}</option>`
        ).join('');
      }

      // Populate Upscale Models Select (#upscaleModel)
      const upscalerList = models.filter(m => 
        (m.name.includes('upscale') || m.name.includes('super-resolution') || m.name.includes('clarity') || m.name.includes('enhance')) &&
        m.name !== 'ai-image-upscaler'
      );
      const finalUpscalers = upscalerList.length ? upscalerList : models.filter(m => m.name === 'seedvr2-image-upscale' || m.name === 'topaz-image-upscale');
      if (elements.upscaleModel) {
        elements.upscaleModel.innerHTML = finalUpscalers.map(m => 
          `<option value="${m.name}" ${m.name === 'seedvr2-image-upscale' || m.name === 'topaz-image-upscale' ? 'selected' : ''}>${m.name}</option>`
        ).join('');
      }

    } catch (err) {
      const errMsg = stringifyError(err);
      log(`Failed to fetch models from database: ${errMsg}`, 'error');
      if (elements.imgModel) elements.imgModel.innerHTML = `<option value="">Error loading models from DB</option>`;
      if (elements.videoModel) elements.videoModel.innerHTML = `<option value="">Error loading models from DB</option>`;
      if (elements.upscaleModel) elements.upscaleModel.innerHTML = `<option value="">Error loading models from DB</option>`;
    }
  }

  // Load / Save Credentials
  function loadSettings() {
    const savedKey = localStorage.getItem('muapi_key') || '';
    const savedUrl = localStorage.getItem('muapi_url') || 'https://api.muapi.ai';
    
    state.apiKey = savedKey;
    state.apiUrl = savedUrl;

    if (elements.apiKeyInput) elements.apiKeyInput.value = savedKey;
    if (elements.apiUrlInput) elements.apiUrlInput.value = savedUrl;

    if (savedKey) {
      log('Loaded saved MuAPI credentials.', 'info');
      checkAccountBalance();
    } else {
      log('No API key entered. Enter key in Settings tab.', 'warning');
      if (elements.balanceInfo) elements.balanceInfo.textContent = 'Key missing';
    }
  }

  function saveSettings() {
    state.apiKey = elements.apiKeyInput.value.trim();
    state.apiUrl = elements.apiUrlInput.value.trim().replace(/\/+$/, '');

    localStorage.setItem('muapi_key', state.apiKey);
    localStorage.setItem('muapi_url', state.apiUrl);

    log('API credentials saved successfully.', 'success');
    checkAccountBalance();
  }

  // Check Account Balance
  async function checkAccountBalance() {
    if (elements.apiKeyInput) {
      const inputKey = elements.apiKeyInput.value.trim();
      if (inputKey) {
        state.apiKey = inputKey;
        localStorage.setItem('muapi_key', state.apiKey);
      }
    }
    if (elements.apiUrlInput) {
      state.apiUrl = elements.apiUrlInput.value.trim().replace(/\/+$/, '');
      localStorage.setItem('muapi_url', state.apiUrl);
    }

    if (!state.apiKey) {
      if (elements.balanceInfo) {
        elements.balanceInfo.textContent = 'Key missing';
        elements.balanceInfo.style.color = 'var(--warning-color)';
      }
      return;
    }

    try {
      if (elements.balanceInfo) elements.balanceInfo.textContent = 'Checking...';
      const baseUrl = getEffectiveApiUrl();
      log(`Fetching live balance from ${baseUrl}/api/v1/account/balance...`, 'info');

      const res = await fetch(`${baseUrl}/api/v1/account/balance`, {
        headers: {
          'Authorization': `Bearer ${state.apiKey}`,
          'x-api-key': state.apiKey
        }
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(stringifyError(errData) || `HTTP ${res.status}`);
      }

      const data = await res.json();
      const bal = data.balance !== undefined ? `$${data.balance.toFixed(2)} USD` : 'Active';
      const userEmail = data.email || 'Verified Account';
      
      if (elements.balanceInfo) {
        elements.balanceInfo.textContent = `${bal} (${userEmail})`;
        elements.balanceInfo.style.color = '#10b981';
      }
      log(`Production Account Verified! Balance: ${bal} (${userEmail})`, 'success');
    } catch (err) {
      const errMsg = stringifyError(err);
      if (elements.balanceInfo) {
        elements.balanceInfo.textContent = `Error: ${errMsg}`;
        elements.balanceInfo.style.color = '#ef4444';
      }
      log(`Failed to fetch account balance: ${errMsg}`, 'error');
    }
  }

  // Tab & Control Event Bindings
  function setupTabs() {
    elements.tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const targetTab = tab.getAttribute('data-tab');
        
        elements.tabs.forEach(t => t.classList.remove('active'));
        elements.tabContents.forEach(c => c.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById(targetTab).classList.add('active');
      });
    });

    if (elements.upscaleCreativity) {
      elements.upscaleCreativity.addEventListener('input', (e) => {
        elements.creativityVal.textContent = parseFloat(e.target.value).toFixed(2);
      });
    }

    if (elements.upscaleResemblance) {
      elements.upscaleResemblance.addEventListener('input', (e) => {
        elements.resemblanceVal.textContent = parseFloat(e.target.value).toFixed(2);
      });
    }

    document.querySelectorAll('.chip-options .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.chip-options .chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const input = chip.querySelector('input[type="radio"]');
        if (input) {
          input.checked = true;
          elements.upscaleScale.value = input.value;
        }
      });
    });

    document.querySelectorAll('.grid-2-chips .chip-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.grid-2-chips .chip-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const angle = card.getAttribute('data-angle');
        elements.anglePreset.value = angle;
      });
    });

    document.querySelectorAll('.segmented-control .segment-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.segmented-control .segment-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.getAttribute('data-mode');
        elements.imgMode.value = mode;

        if (elements.img2imgUploadGroup) {
          elements.img2imgUploadGroup.style.display = mode === 'img2img' ? 'block' : 'none';
        }
      });
    });
  }

  // Active Media Image Capture Helper (Uploads to Cloud S3 on demand or exports Photoshop layer)
  async function captureActiveSelection(key = 'upscale') {
    // 1. Check if user already uploaded a CDN asset URL
    if (state.uploadedMedia[key]) {
      log(`Using uploaded Cloud S3 CDN asset for ${key}: ${state.uploadedMedia[key]}`, 'info');
      return state.uploadedMedia[key];
    }

    // 2. Check if user selected a raw file in file input
    if (state.rawFiles[key]) {
      const cdnUrl = await uploadMediaToCdn(state.rawFiles[key]);
      state.uploadedMedia[key] = cdnUrl;
      return cdnUrl;
    }

    // 3. Check if running inside Photoshop
    if (state.hostApp === 'phxs') {
      try {
        log('Capturing current active layer from Photoshop...', 'info');
        const ps = require('photoshop');
        const doc = ps.app.activeDocument;
        if (!doc) throw new Error('No active document found in Photoshop. Please open a document and select a layer.');

        const uxpFs = require('uxp').storage.localFileSystem;
        const tempFolder = await uxpFs.getTemporaryFolder();
        const tempFile = await tempFolder.createFile('selection_input.png', { overwrite: true });

        await doc.saveAs.png(tempFile, { compression: 6 }, true);
        log(`Exported selection layer to temp file: ${tempFile.nativePath}`, 'success');

        const buffer = await tempFile.read({ format: require('uxp').storage.formats.binary });
        const blob = new Blob([buffer], { type: 'image/png' });
        
        // Upload Photoshop layer to Cloud S3 CDN
        const cdnUrl = await uploadMediaToCdn(blob);
        return cdnUrl;
      } catch (err) {
        log(`Photoshop layer capture error: ${err.message}`, 'warning');
        throw err;
      }
    }

    return null;
  }

  // Import Processed Media back into Host Document / Timeline
  async function importResultToHost(mediaUrl, mediaType = 'image') {
    log(`Importing generated ${mediaType} back into ${state.hostApp}...`, 'info');

    if (state.hostApp === 'phxs') {
      try {
        const ps = require('photoshop');
        const doc = ps.app.activeDocument;
        if (!doc) throw new Error('No active document in Photoshop.');

        const uxpFs = require('uxp').storage.localFileSystem;
        const tempFolder = await uxpFs.getTemporaryFolder();
        const destFile = await tempFolder.createFile(`result_${Date.now()}.png`, { overwrite: true });

        const resp = await fetch(mediaUrl);
        const arrayBuf = await resp.arrayBuffer();
        await destFile.write(arrayBuf, { format: require('uxp').storage.formats.binary });

        await ps.core.executeAsModal(async () => {
          await ps.app.open(destFile);
        }, { commandName: "Import MuAPI Layer" });

        log(`Successfully added result to Photoshop document as new layer!`, 'success');
        return;
      } catch (err) {
        log(`Photoshop layer import notice: ${err.message}`, 'warning');
      }
    }

    log(`Live task complete! Output URL: ${mediaUrl}`, 'success');
    showDevResultPreview(mediaUrl, mediaType);
  }

  function showDevResultPreview(mediaUrl, mediaType) {
    let modal = document.getElementById('devPreviewModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'devPreviewModal';
      modal.style.cssText = `
        position: fixed; inset: 0; background: rgba(0,0,0,0.85);
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        z-index: 9999; padding: 20px; box-sizing: border-box; backdrop-filter: blur(6px);
      `;
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div style="background: #181824; border: 1px solid rgba(255,255,255,0.15); border-radius: 14px; padding: 18px; max-width: 380px; width: 92%; text-align: center; color: #fff; box-shadow: 0 12px 36px rgba(0,0,0,0.85);">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <h4 style="font-size: 13px; font-weight: 700; color: #10b981; display: flex; align-items: center; gap: 6px;">✨ Live Backend Result</h4>
          <span style="font-size: 10px; background: rgba(16, 185, 129, 0.15); color: #10b981; padding: 2px 8px; border-radius: 10px;">Production</span>
        </div>
        ${mediaType === 'video' ? 
          `<video src="${mediaUrl}" controls autoplay loop style="width: 100%; max-height: 300px; object-fit: contain; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 14px;"></video>` : 
          `<img src="${mediaUrl}" style="width: 100%; max-height: 300px; object-fit: contain; border-radius: 10px; border: 1px solid rgba(255,255,255,0.1); margin-bottom: 14px;" />`
        }
        <div style="font-size: 9px; color: #9ca3af; word-break: break-all; margin-bottom: 12px;">${mediaUrl}</div>
        <div style="display: flex; gap: 8px;">
          <a href="${mediaUrl}" target="_blank" style="flex: 1; background: #252533; color: #fff; text-decoration: none; padding: 9px; border-radius: 6px; font-weight: 600; font-size: 11px; display: block;">Open Link</a>
          <button id="btnCloseModal" style="flex: 1; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #fff; border: none; padding: 9px; border-radius: 6px; font-weight: 600; cursor: pointer; font-size: 11px;">Close</button>
        </div>
      </div>
    `;

    document.getElementById('btnCloseModal').onclick = () => {
      modal.style.display = 'none';
    };
    modal.style.display = 'flex';
  }

  // Poll prediction result from backend GET /api/v1/predictions/{requestId}/result
  async function pollPredictionResult(requestId) {
    const baseUrl = getEffectiveApiUrl();
    const pollUrl = `${baseUrl}/api/v1/predictions/${requestId}/result`;
    const maxAttempts = 60; // 2 minutes

    log(`Polling live task prediction: ${requestId}...`, 'info');

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      await new Promise(r => setTimeout(r, 2000));

      const progress = Math.min(95, 20 + attempt * 2);
      setStatus(`Processing AI Task (${attempt * 2}s)...`, progress);
      if (elements.statusTimer) elements.statusTimer.textContent = `${attempt * 2}s`;

      try {
        const res = await fetch(pollUrl, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${state.apiKey}`,
            'x-api-key': state.apiKey
          }
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          log(`Poll check HTTP ${res.status}: ${errText.slice(0, 100)}`, 'warning');
          if (res.status >= 500) continue;
          throw new Error(`Poll request failed HTTP ${res.status}: ${errText}`);
        }

        const data = await res.json();
        log(`Task status [${requestId}]: ${data.status || 'processing'}`, 'info');

        const status = (data.status || '').toLowerCase();
        if (status === 'completed' || status === 'succeeded' || status === 'success') {
          const resultUrl = data.outputs?.[0] || data.images?.[0] || data.url || data.output?.url || data.output;
          if (resultUrl) {
            setStatus('Completed!', 100);
            return Array.isArray(resultUrl) ? resultUrl[0] : resultUrl;
          }
        }

        if (status === 'failed' || status === 'error') {
          const errDetail = stringifyError(data.error || data.detail || 'Backend AI generation task failed');
          throw new Error(errDetail);
        }
      } catch (err) {
        if (err.message.includes('failed')) throw err;
        log(`Poll notice: ${stringifyError(err)}`, 'warning');
      }
    }

    throw new Error('Task execution timed out on backend after 2 minutes.');
  }

  // MuAPI REST Task Execution - Directly POSTs to /api/v1/{rawModelName} from Database
  async function executeMuApiTask(rawModelName, payload) {
    if (!rawModelName) {
      alert('Please select a valid model from the dropdown.');
      return;
    }

    if (elements.apiKeyInput) {
      const inputVal = elements.apiKeyInput.value.trim();
      if (inputVal) state.apiKey = inputVal;
    }

    if (!state.apiKey) {
      log('Error: Please enter your MuAPI Key in Settings tab first.', 'error');
      alert('Please enter your MuAPI Key in the Settings tab.');
      return;
    }

    state.isBusy = true;
    setStatus('Submitting task to MuAPI backend...', 10);

    const endpoint = `/api/v1/${rawModelName}`;

    try {
      const baseUrl = getEffectiveApiUrl();
      log(`POST Request to ${baseUrl}${endpoint}...`, 'info');

      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${state.apiKey}`,
          'x-api-key': state.apiKey
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        const parsedErr = stringifyError(errJson);
        throw new Error(parsedErr || `HTTP ${res.status}: ${res.statusText}`);
      }

      const data = await res.json();
      log(`Task created! Request ID: ${data.request_id || data.id || 'direct'}`, 'success');

      // Check if output returned directly
      const directUrl = data.output || (data.images && data.images[0]) || (data.outputs && data.outputs[0]) || (data.video && data.video.url);
      if (directUrl) {
        setStatus('Completed!', 100);
        return Array.isArray(directUrl) ? directUrl[0] : directUrl;
      }

      // Extract request_id and poll live backend predictions result endpoint
      const requestId = data.request_id || data.id;
      if (requestId) {
        return await pollPredictionResult(requestId);
      }

      throw new Error('Backend returned invalid response shape without request_id or output URL.');

    } catch (err) {
      const cleanErr = stringifyError(err);
      log(`Task execution failed: ${cleanErr}`, 'error');
      alert(`AI Task Execution Failed: ${cleanErr}`);
      throw err;
    } finally {
      state.isBusy = false;
    }
  }

  // Feature Action Event Bindings
  function setupActions() {
    // 1. Precision Upscale
    elements.btnUpscale.addEventListener('click', async () => {
      try {
        const modelName = elements.upscaleModel ? elements.upscaleModel.value : 'super-resolution';
        const scale = parseInt(elements.upscaleScale.value);
        const creativity = parseFloat(elements.upscaleCreativity.value);
        const resemblance = parseFloat(elements.upscaleResemblance.value);
        const prompt = elements.upscalePrompt.value.trim();

        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('upscale');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Image" to select a media file from your computer (or open a document layer in Photoshop).');
          return;
        }

        log(`Sending Precision Upscale via [${modelName}] (Scale: ${scale}x)...`, 'info');

        const payload = { scale, creativity, resemblance, image_url: imgUrl, images_list: [imgUrl] };
        if (prompt) payload.prompt = prompt;

        const resultUrl = await executeMuApiTask(modelName, payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Upscale failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // 2. 3D Angle Rotation
    elements.btnRotateAngle.addEventListener('click', async () => {
      try {
        const angle = elements.anglePreset.value;
        const subject = elements.angleSubject.value;

        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('angles');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Subject Image" to select a media file from your computer.');
          return;
        }

        log(`Rotating subject camera angle to [${angle}] (Subject: ${subject})...`, 'info');

        const payload = {
          prompt: `rotate camera angle to ${angle} view of ${subject}`,
          image_url: imgUrl,
          images_list: [imgUrl]
        };

        const resultUrl = await executeMuApiTask('flux-2-dev-edit', payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Camera angle rotation failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // 3. Relight
    elements.btnRelight.addEventListener('click', async () => {
      try {
        const preset = elements.relightPreset.value;

        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('relight');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Image" to select a media file from your computer.');
          return;
        }

        log(`Applying Relight effect [${preset}]...`, 'info');

        const payload = {
          prompt: `relight scene with ${preset}`,
          image_url: imgUrl,
          images_list: [imgUrl]
        };

        const resultUrl = await executeMuApiTask('flux-2-dev-edit', payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Relight failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // 4. Outpaint Expand
    elements.btnExpand.addEventListener('click', async () => {
      try {
        const ratio = elements.expandRatio.value;

        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('relight');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Image" to select a media file from your computer.');
          return;
        }

        log(`Outpainting canvas expand to ${ratio}...`, 'info');

        const payload = {
          aspect_ratio: ratio,
          image_url: imgUrl,
          images_list: [imgUrl]
        };

        const resultUrl = await executeMuApiTask('outpaint', payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Canvas expand failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // 5. Remove BG & Layer Decompose
    elements.btnRemoveBg.addEventListener('click', async () => {
      try {
        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('relight');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Image" to select a media file from your computer.');
          return;
        }

        log('Sending Remove Background task to MuAPI...', 'info');

        const payload = {
          image_url: imgUrl,
          images_list: [imgUrl]
        };

        const resultUrl = await executeMuApiTask('remove-bg', payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Background removal failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    elements.btnDecompose.addEventListener('click', async () => {
      try {
        let imgUrl = null;
        try {
          imgUrl = await captureActiveSelection('relight');
        } catch (e) {}

        if (!imgUrl) {
          alert('Please click "Upload Image" to select a media file from your computer.');
          return;
        }

        log('Decomposing layer into foreground/background components...', 'info');

        const payload = {
          image_url: imgUrl,
          images_list: [imgUrl]
        };

        const resultUrl = await executeMuApiTask('remove-bg', payload);
        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Layer decompose failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // Generative Suite
    elements.btnGenerateImage.addEventListener('click', async () => {
      try {
        const prompt = elements.imgPrompt.value.trim();
        if (!prompt) {
          alert('Please enter a creative prompt.');
          return;
        }
        const model = elements.imgModel.value;

        const payload = { prompt: prompt };
        if (elements.imgMode && elements.imgMode.value === 'img2img') {
          let refImg = null;
          try {
            refImg = await captureActiveSelection('gen');
          } catch (e) {}
          if (refImg) {
            payload.image_url = refImg;
            payload.images_list = [refImg];
          }
        }

        log(`Generating image with ${model}...`, 'info');
        const resultUrl = await executeMuApiTask(model, payload);

        if (resultUrl) await importResultToHost(resultUrl, 'image');
      } catch (err) {
        log(`Image generation failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    elements.btnGenerateVideo.addEventListener('click', async () => {
      try {
        const prompt = elements.videoPrompt.value.trim();
        if (!prompt) {
          alert('Please enter a motion prompt.');
          return;
        }
        const model = elements.videoModel.value;

        log(`Generating video motion with ${model}...`, 'info');
        const resultUrl = await executeMuApiTask(model, { prompt: prompt });

        if (resultUrl) await importResultToHost(resultUrl, 'video');
      } catch (err) {
        log(`Video generation failed: ${stringifyError(err)}`, 'error');
      } finally {
        setStatus('Ready');
      }
    });

    // Config & Diagnostics
    elements.btnSaveConfig.addEventListener('click', saveSettings);
    elements.btnCheckBalance.addEventListener('click', checkAccountBalance);

    elements.btnClearLog.addEventListener('click', () => {
      elements.logBox.innerHTML = '';
      state.logs = [];
      log('Log cleared.', 'info');
    });

    elements.btnReportDiag.addEventListener('click', async () => {
      try {
        log('Preparing diagnostic report payload...', 'info');
        const report = {
          plugin_version: '1.0.0 Pro Suite',
          host_app: state.hostApp,
          logs: state.logs,
          timestamp: new Date().toISOString()
        };

        log('Diagnostic Telemetry Payload:\n' + JSON.stringify(report, null, 2), 'warning');
        alert('Diagnostic report generated in console logs.');
      } catch (err) {
        log(`Diagnostic export error: ${stringifyError(err)}`, 'error');
      }
    });
  }

  // Global Error Handlers
  window.onerror = function (msg, url, lineNo, columnNo, error) {
    log(`Global Error: ${msg} [Line ${lineNo}:${columnNo}]`, 'error');
    return false;
  };

  window.addEventListener('unhandledrejection', function (event) {
    log(`Unhandled Promise Rejection: ${stringifyError(event.reason)}`, 'error');
  });

  // Initialize Plugin
  document.addEventListener('DOMContentLoaded', async () => {
    detectHostApp();
    setupMediaUploads();
    setupTabs();
    setupActions();
    loadSettings();
    await fetchLiveModelCatalog();
    log('MuAPI UXP Pro Suite initialized with DB catalog.', 'success');
  });

})();
