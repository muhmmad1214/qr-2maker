/**
 * UI Controller, IBAN Preset Chips, Starter Fields & Event Bindings
 */
(function () {
    'use strict';

    function initStarterDefaults() {
        const { state } = window.QRStudioState;
        const { FORMAT_STARTERS } = window.QRStudioStarters;
        FORMAT_STARTERS.forEach(st => {
            state.starterFields[st.id] = {};
            st.fields.forEach(f => {
                state.starterFields[st.id][f.key] = f.default !== undefined ? f.default : '';
            });
        });
    }

    function switchTopTab(tabName) {
        const { state } = window.QRStudioState;
        state.activeTab = tabName === 'ai' ? 'ai' : 'payloads';

        const isPayloads = state.activeTab === 'payloads';
        const payloadsPanel = document.getElementById('panel-payloads');
        const aiPanel = document.getElementById('panel-ai');
        const payloadsBtn = document.getElementById('tab-btn-payloads');
        const aiBtn = document.getElementById('tab-btn-ai');

        if (payloadsPanel) {
            payloadsPanel.classList.toggle('hidden', !isPayloads);
            payloadsPanel.classList.toggle('grid', isPayloads);
        }
        if (aiPanel) {
            aiPanel.classList.toggle('hidden', isPayloads);
            aiPanel.classList.toggle('grid', !isPayloads);
        }

        if (payloadsBtn) {
            payloadsBtn.className = isPayloads
                ? 'primary-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1d4ed8] text-white transition-all'
                : 'primary-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#5c5c56] hover:text-[#161614] transition-all';
        }
        if (aiBtn) {
            aiBtn.className = !isPayloads
                ? 'primary-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#1d4ed8] text-white transition-all'
                : 'primary-tab px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#5c5c56] hover:text-[#161614] transition-all';
        }

        refreshPreviews();
    }

    function selectStarter(starterId, rebuildPayloadFromTemplate) {
        const { state } = window.QRStudioState;
        const starter = window.QRStudioStarters.getStarterById(starterId);
        state.starterId = starter.id;

        if (!state.starterFields[starter.id]) {
            state.starterFields[starter.id] = {};
        }

        if (rebuildPayloadFromTemplate) {
            starter.fields.forEach(f => {
                state.starterFields[starter.id][f.key] = f.default !== undefined ? f.default : '';
            });
            state.payload = starter.build(state.starterFields[starter.id]);
        }

        renderStarterSelectorAndFields();
        refreshPreviews();
    }

    function renderStarterSelectorAndFields() {
        const { state } = window.QRStudioState;
        const { FORMAT_STARTERS, getStarterById } = window.QRStudioStarters;
        const starter = getStarterById(state.starterId);

        const selectEl = document.getElementById('starter-select');
        const chipsEl = document.getElementById('starter-chips');
        const titleEl = document.getElementById('starter-helper-title');
        const fieldsEl = document.getElementById('starter-helper-fields');
        const editorEl = document.getElementById('custom-payload-editor');

        if (selectEl) {
            selectEl.innerHTML = FORMAT_STARTERS.map(s =>
                `<option value="${s.id}" ${s.id === starter.id ? 'selected' : ''}>${s.label}</option>`
            ).join('');
        }

        if (chipsEl) {
            chipsEl.innerHTML = FORMAT_STARTERS.map(s => {
                const active = s.id === starter.id;
                const cls = active
                    ? 'px-3 py-1.5 rounded-xl text-xs font-bold bg-[#1d4ed8] text-white border border-[#1d4ed8] transition-colors'
                    : 'px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#f6f5f1] hover:bg-[#efede6] text-[#161614] border border-[#e6e4dd] transition-colors';
                return `<button type="button" data-starter-id="${s.id}" class="starter-chip ${cls}">${s.label}</button>`;
            }).join('');

            chipsEl.querySelectorAll('.starter-chip').forEach(btn => {
                btn.addEventListener('click', () => {
                    selectStarter(btn.getAttribute('data-starter-id'), true);
                });
            });
        }

        if (titleEl) {
            titleEl.textContent = `${starter.label} Fields`;
        }

        if (!state.starterFields[starter.id]) {
            state.starterFields[starter.id] = {};
        }
        const fieldValues = state.starterFields[starter.id];

        if (fieldsEl) {
            fieldsEl.innerHTML = '';

            // If Payment & IBAN starter is selected, render IBAN quick presets from assets/ibans/
            if (starter.id === 'payment' && window.QRStudioIban && Array.isArray(window.QRStudioIban.presets)) {
                const ibanBar = document.createElement('div');
                ibanBar.className = 'p-3 rounded-2xl bg-[#f6f5f1] border border-[#e6e4dd] space-y-2';
                ibanBar.innerHTML = `<div class="text-[11px] font-bold text-[#5c5c56]">Quick IBAN Presets (assets/ibans/)</div>`;
                const btnWrap = document.createElement('div');
                btnWrap.className = 'flex flex-wrap gap-1.5';

                window.QRStudioIban.presets.forEach(preset => {
                    const pBtn = document.createElement('button');
                    pBtn.type = 'button';
                    pBtn.className = 'px-2.5 py-1 rounded-lg bg-white hover:border-[#1d4ed8] border border-[#e6e4dd] text-[11px] font-semibold text-[#161614] transition-colors';
                    pBtn.textContent = preset.label;
                    pBtn.addEventListener('click', () => {
                        fieldValues.method = 'Bank Transfer (IBAN)';
                        fieldValues.bankName = preset.bankName;
                        fieldValues.account = preset.account;
                        fieldValues.beneficiary = preset.beneficiary;
                        state.payload = starter.build(fieldValues);
                        renderStarterSelectorAndFields();
                        refreshPreviews();
                        window.QRStudioState.showToast(`Loaded IBAN: ${preset.account}`);
                    });
                    btnWrap.appendChild(pBtn);
                });

                ibanBar.appendChild(btnWrap);
                fieldsEl.appendChild(ibanBar);
            }

            starter.fields.forEach(field => {
                const val = fieldValues[field.key] !== undefined ? fieldValues[field.key] : '';
                const wrap = document.createElement('div');

                if (field.type === 'checkbox') {
                    const row = document.createElement('label');
                    row.className = 'inline-flex items-center gap-2.5 text-xs font-semibold text-[#161614] cursor-pointer';
                    const cb = document.createElement('input');
                    cb.type = 'checkbox';
                    cb.checked = Boolean(val);
                    cb.className = 'w-4 h-4 rounded accent-[#1d4ed8]';
                    cb.addEventListener('change', () => {
                        fieldValues[field.key] = cb.checked;
                        state.payload = starter.build(fieldValues);
                        refreshPreviews();
                    });
                    const span = document.createElement('span');
                    span.textContent = field.label;
                    row.appendChild(cb);
                    row.appendChild(span);
                    wrap.appendChild(row);
                } else if (field.type === 'select') {
                    const lbl = document.createElement('label');
                    lbl.className = 'block text-xs font-semibold text-[#161614] mb-1';
                    lbl.textContent = field.label;
                    const sel = document.createElement('select');
                    sel.className = 'w-full px-3 py-2 rounded-xl bg-[#f6f5f1] border border-[#e6e4dd] focus:bg-white focus:border-[#1d4ed8] focus:outline-none text-xs font-semibold text-[#161614]';
                    (field.options || []).forEach(opt => {
                        const o = document.createElement('option');
                        o.value = opt;
                        o.textContent = opt;
                        if (opt === val) o.selected = true;
                        sel.appendChild(o);
                    });
                    sel.addEventListener('change', () => {
                        fieldValues[field.key] = sel.value;
                        state.payload = starter.build(fieldValues);
                        refreshPreviews();
                    });
                    wrap.appendChild(lbl);
                    wrap.appendChild(sel);
                } else if (field.type === 'textarea') {
                    const lbl = document.createElement('label');
                    lbl.className = 'block text-xs font-semibold text-[#161614] mb-1';
                    lbl.textContent = field.label;
                    const ta = document.createElement('textarea');
                    ta.rows = 3;
                    ta.value = val;
                    ta.placeholder = field.placeholder || '';
                    ta.className = 'w-full px-3.5 py-2 rounded-xl bg-[#f6f5f1] border border-[#e6e4dd] focus:bg-white focus:border-[#1d4ed8] focus:outline-none font-mono text-xs text-[#161614]';
                    ta.addEventListener('input', () => {
                        fieldValues[field.key] = ta.value;
                        state.payload = starter.build(fieldValues);
                        refreshPreviews();
                    });
                    wrap.appendChild(lbl);
                    wrap.appendChild(ta);
                } else {
                    const lbl = document.createElement('label');
                    lbl.className = 'block text-xs font-semibold text-[#161614] mb-1';
                    lbl.textContent = field.label;
                    const inp = document.createElement('input');
                    inp.type = field.type || 'text';
                    inp.value = val;
                    inp.placeholder = field.placeholder || '';
                    inp.className = 'w-full px-3.5 py-2 rounded-xl bg-[#f6f5f1] border border-[#e6e4dd] focus:bg-white focus:border-[#1d4ed8] focus:outline-none text-xs sm:text-sm text-[#161614]';
                    inp.addEventListener('input', () => {
                        fieldValues[field.key] = inp.value;
                        state.payload = starter.build(fieldValues);
                        refreshPreviews();
                    });
                    wrap.appendChild(lbl);
                    wrap.appendChild(inp);
                }

                fieldsEl.appendChild(wrap);
            });
        }

        if (editorEl && document.activeElement !== editorEl) {
            editorEl.value = state.payload || '';
        }
    }

    function syncStyleControls() {
        const { state } = window.QRStudioState;
        const fg = state.style.fg || '#161614';
        const bg = state.style.bg || '#ffffff';

        const fgPicker = document.getElementById('fg-color-picker');
        const fgHex = document.getElementById('fg-color-hex');
        const fgBadge = document.getElementById('fg-hex-badge');
        const bgPicker = document.getElementById('bg-color-picker');
        const bgHex = document.getElementById('bg-color-hex');
        const bgBadge = document.getElementById('bg-hex-badge');

        if (fgPicker) fgPicker.value = fg;
        if (fgHex && document.activeElement !== fgHex) fgHex.value = fg.toUpperCase();
        if (fgBadge) fgBadge.textContent = fg.toUpperCase();

        if (bgPicker) bgPicker.value = bg;
        if (bgHex && document.activeElement !== bgHex) bgHex.value = bg.toUpperCase();
        if (bgBadge) bgBadge.textContent = bg.toUpperCase();

        const aiFgPicker = document.getElementById('ai-fg-picker');
        const aiFgHex = document.getElementById('ai-fg-hex');
        const aiBgPicker = document.getElementById('ai-bg-picker');
        const aiBgHex = document.getElementById('ai-bg-hex');
        if (aiFgPicker) aiFgPicker.value = fg;
        if (aiFgHex) aiFgHex.textContent = fg.toUpperCase();
        if (aiBgPicker) aiBgPicker.value = bg;
        if (aiBgHex) aiBgHex.textContent = bg.toUpperCase();

        document.querySelectorAll('.shape-btn').forEach(btn => {
            const active = btn.getAttribute('data-shape') === state.style.shape;
            btn.className = active
                ? 'shape-btn py-2 px-3 rounded-xl text-xs font-semibold border bg-[#1d4ed8] text-white border-[#1d4ed8] transition-colors'
                : 'shape-btn py-2 px-3 rounded-xl text-xs font-semibold border bg-[#f6f5f1] hover:bg-[#efede6] text-[#161614] border-[#e6e4dd] transition-colors';
        });

        const logoLabel = document.getElementById('center-logo-label');
        const clearLogoBtn = document.getElementById('clear-logo-btn');
        if (logoLabel) {
            logoLabel.textContent = state.style.logoName
                ? state.style.logoName
                : 'Upload center logo image (PNG, JPG, SVG)';
        }
        if (clearLogoBtn) {
            clearLogoBtn.classList.toggle('hidden', !state.style.logoDataUrl);
        }

        const eccSelect = document.getElementById('ecc-select');
        if (eccSelect) eccSelect.value = state.style.ecc;

        const resRange = document.getElementById('resolution-range');
        const resLabel = document.getElementById('resolution-value-label');
        if (resRange) resRange.value = String(state.style.resolution);
        if (resLabel) resLabel.textContent = `${state.style.resolution}px`;

        const capInput = document.getElementById('qr-caption-input');
        const aiCapInput = document.getElementById('ai-caption-input');
        if (capInput && document.activeElement !== capInput) {
            capInput.value = state.style.caption || '';
        }
        if (aiCapInput && document.activeElement !== aiCapInput) {
            aiCapInput.value = state.style.caption || '';
        }

        const pDrawer = document.getElementById('payloads-raw-drawer');
        const pCaret = document.getElementById('payloads-raw-caret');
        const pToggle = document.getElementById('payloads-raw-toggle');
        if (pDrawer) pDrawer.classList.toggle('hidden', !state.rawOpen.payloads);
        if (pCaret) pCaret.textContent = state.rawOpen.payloads ? '▾' : '▸';
        if (pToggle) pToggle.setAttribute('aria-expanded', String(state.rawOpen.payloads));

        const aDrawer = document.getElementById('ai-raw-drawer');
        const aCaret = document.getElementById('ai-raw-caret');
        const aToggle = document.getElementById('ai-raw-toggle');
        if (aDrawer) aDrawer.classList.toggle('hidden', !state.rawOpen.ai);
        if (aCaret) aCaret.textContent = state.rawOpen.ai ? '▾' : '▸';
        if (aToggle) aToggle.setAttribute('aria-expanded', String(state.rawOpen.ai));
    }

    function refreshPreviews() {
        const { state, byteLengthUtf8, showToast } = window.QRStudioState;
        const { renderQrToCanvas } = window.QRStudioRenderer;

        const payloadText = state.payload && state.payload.length > 0 ? state.payload : ' ';
        const byteCountEl = document.getElementById('payload-byte-count');
        if (byteCountEl) {
            byteCountEl.textContent = `${byteLengthUtf8(state.payload || '')} bytes`;
        }

        const customEditor = document.getElementById('custom-payload-editor');
        if (customEditor && document.activeElement !== customEditor) {
            customEditor.value = state.payload || '';
        }
        const aiEditor = document.getElementById('ai-payload-editor');
        if (aiEditor && document.activeElement !== aiEditor) {
            aiEditor.value = state.payload || '';
        }

        const pRawOut = document.getElementById('payloads-raw-output');
        const aRawOut = document.getElementById('ai-raw-output');
        if (pRawOut) pRawOut.textContent = payloadText;
        if (aRawOut) aRawOut.textContent = payloadText;

        try {
            const qrObj = window.PureQR.encode(payloadText, state.style.ecc);
            state.latestQr = qrObj;

            const matrixText = `v${qrObj.version} • ${qrObj.size}×${qrObj.size}`;
            const pPill = document.getElementById('payloads-matrix-pill');
            const aPill = document.getElementById('ai-matrix-pill');
            if (pPill) pPill.textContent = matrixText;
            if (aPill) aPill.textContent = matrixText;

            const previewSize = 264;
            const pCanvas = document.getElementById('payloads-qr-canvas');
            const aCanvas = document.getElementById('ai-qr-canvas');
            if (pCanvas) {
                renderQrToCanvas(pCanvas, qrObj, previewSize, state.style);
                pCanvas.style.width = `${previewSize}px`;
                pCanvas.style.height = 'auto';
            }
            if (aCanvas) {
                renderQrToCanvas(aCanvas, qrObj, previewSize, state.style);
                aCanvas.style.width = `${previewSize}px`;
                aCanvas.style.height = 'auto';
            }
        } catch (err) {
            const msg = err && err.message ? err.message : 'Unable to encode payload.';
            const pPill = document.getElementById('payloads-matrix-pill');
            const aPill = document.getElementById('ai-matrix-pill');
            if (pPill) pPill.textContent = 'Too long';
            if (aPill) aPill.textContent = 'Too long';
            showToast(msg, true);
        }
    }

    function bindEvents() {
        const { state, DEFAULT_STYLE, showToast } = window.QRStudioState;

        document.getElementById('bw-theme-toggle').addEventListener('click', () => {
            window.QRStudioTheme.toggle();
        });

        document.querySelectorAll('.primary-tab').forEach(btn => {
            btn.addEventListener('click', () => switchTopTab(btn.getAttribute('data-tab')));
        });

        document.getElementById('ai-open-payload-tab-btn').addEventListener('click', () => {
            switchTopTab('payloads');
        });

        document.getElementById('starter-select').addEventListener('change', e => {
            selectStarter(e.target.value, true);
        });

        document.getElementById('apply-starter-template-btn').addEventListener('click', () => {
            selectStarter(state.starterId, true);
            showToast('Starter template restored.');
        });

        document.getElementById('custom-payload-editor').addEventListener('input', e => {
            state.payload = e.target.value;
            refreshPreviews();
        });

        document.getElementById('ai-payload-editor').addEventListener('input', e => {
            state.payload = e.target.value;
            refreshPreviews();
        });

        document.getElementById('qr-caption-input').addEventListener('input', e => {
            state.style.caption = e.target.value;
            syncStyleControls();
            refreshPreviews();
        });

        document.getElementById('ai-caption-input').addEventListener('input', e => {
            state.style.caption = e.target.value;
            syncStyleControls();
            refreshPreviews();
        });

        document.querySelectorAll('.preset-swatch').forEach(btn => {
            btn.addEventListener('click', () => {
                state.style.fg = btn.getAttribute('data-fg');
                state.style.bg = btn.getAttribute('data-bg');
                syncStyleControls();
                refreshPreviews();
            });
        });

        const fgPicker = document.getElementById('fg-color-picker');
        const fgHex = document.getElementById('fg-color-hex');
        const bgPicker = document.getElementById('bg-color-picker');
        const bgHex = document.getElementById('bg-color-hex');

        fgPicker.addEventListener('input', () => {
            state.style.fg = fgPicker.value;
            syncStyleControls();
            refreshPreviews();
        });
        fgHex.addEventListener('input', () => {
            const v = fgHex.value.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(v)) {
                state.style.fg = v;
                syncStyleControls();
                refreshPreviews();
            }
        });

        bgPicker.addEventListener('input', () => {
            state.style.bg = bgPicker.value;
            syncStyleControls();
            refreshPreviews();
        });
        bgHex.addEventListener('input', () => {
            const v = bgHex.value.trim();
            if (/^#[0-9a-fA-F]{6}$/.test(v)) {
                state.style.bg = v;
                syncStyleControls();
                refreshPreviews();
            }
        });

        document.getElementById('ai-fg-picker').addEventListener('input', e => {
            state.style.fg = e.target.value;
            syncStyleControls();
            refreshPreviews();
        });
        document.getElementById('ai-bg-picker').addEventListener('input', e => {
            state.style.bg = e.target.value;
            syncStyleControls();
            refreshPreviews();
        });

        document.querySelectorAll('.shape-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                state.style.shape = btn.getAttribute('data-shape');
                syncStyleControls();
                refreshPreviews();
            });
        });

        const logoInput = document.getElementById('center-logo-input');
        logoInput.addEventListener('change', () => {
            const file = logoInput.files && logoInput.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
                const img = new Image();
                img.onload = () => {
                    state.style.logoDataUrl = reader.result;
                    state.style.logoName = file.name;
                    state.logoImageElement = img;
                    if (state.style.ecc !== 'H') {
                        state.style.ecc = 'H';
                    }
                    syncStyleControls();
                    refreshPreviews();
                    showToast(`Logo applied: ${file.name}`);
                };
                img.src = reader.result;
            };
            reader.readAsDataURL(file);
        });

        document.getElementById('clear-logo-btn').addEventListener('click', () => {
            state.style.logoDataUrl = null;
            state.style.logoName = '';
            state.logoImageElement = null;
            logoInput.value = '';
            syncStyleControls();
            refreshPreviews();
            showToast('Center logo cleared.');
        });

        document.getElementById('ecc-select').addEventListener('change', e => {
            state.style.ecc = e.target.value;
            refreshPreviews();
        });

        const resRange = document.getElementById('resolution-range');
        resRange.addEventListener('input', () => {
            const val = Math.min(1024, Math.max(300, Number(resRange.value) || 512));
            state.style.resolution = val;
            document.getElementById('resolution-value-label').textContent = `${val}px`;
            refreshPreviews();
        });

        document.getElementById('reset-customization-btn').addEventListener('click', () => {
            state.style = { ...DEFAULT_STYLE };
            state.logoImageElement = null;
            logoInput.value = '';
            syncStyleControls();
            refreshPreviews();
            showToast('Visual styling reset to default.');
        });

        document.getElementById('payloads-raw-toggle').addEventListener('click', () => {
            state.rawOpen.payloads = !state.rawOpen.payloads;
            syncStyleControls();
        });
        document.getElementById('ai-raw-toggle').addEventListener('click', () => {
            state.rawOpen.ai = !state.rawOpen.ai;
            syncStyleControls();
        });

        document.getElementById('ai-create-btn').addEventListener('click', window.QRStudioAI.runAiGeneration);
        document.getElementById('ai-prompt-textarea').addEventListener('keydown', e => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                window.QRStudioAI.runAiGeneration();
            }
        });
        document.querySelectorAll('.sample-chip').forEach(btn => {
            btn.addEventListener('click', () => {
                const samplePrompt = btn.getAttribute('data-prompt') || '';
                document.getElementById('ai-prompt-textarea').value = samplePrompt;
                window.QRStudioAI.runAiGeneration();
            });
        });

        document.getElementById('payloads-copy-btn').addEventListener('click', window.QRStudioExporter.copyPayload);
        document.getElementById('ai-copy-btn').addEventListener('click', window.QRStudioExporter.copyPayload);

        document.getElementById('payloads-download-png').addEventListener('click', window.QRStudioExporter.downloadPng);
        document.getElementById('ai-download-png').addEventListener('click', window.QRStudioExporter.downloadPng);

        document.getElementById('payloads-download-svg').addEventListener('click', window.QRStudioExporter.downloadSvg);
        document.getElementById('ai-download-svg').addEventListener('click', window.QRStudioExporter.downloadSvg);
    }

    window.QRStudioUI = {
        initStarterDefaults,
        switchTopTab,
        selectStarter,
        renderStarterSelectorAndFields,
        syncStyleControls,
        refreshPreviews,
        bindEvents
    };

    window.addEventListener('load', () => {
        initStarterDefaults();
        window.QRStudioTheme.applyTheme(false);
        bindEvents();
        renderStarterSelectorAndFields();
        syncStyleControls();
        switchTopTab('payloads');
        refreshPreviews();
    });
})();
