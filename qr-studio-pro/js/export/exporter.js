/**
 * Clipboard Copy & High-Resolution PNG / SVG Download Handlers
 */
(function () {
    'use strict';

    function copyPayload() {
        const { state, showToast } = window.QRStudioState;
        const ta = document.createElement('textarea');
        ta.value = state.payload || '';
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try {
            document.execCommand('copy');
            showToast('Payload copied to clipboard.');
        } catch (_) {
            showToast('Could not copy payload.', true);
        }
        document.body.removeChild(ta);
    }

    function downloadPng() {
        const { state, showToast, isFinderModule } = window.QRStudioState;
        const { drawRoundedRect, getCanvasDimensions } = window.QRStudioRenderer;

        if (!state.latestQr) window.QRStudioUI.refreshPreviews();
        if (!state.latestQr) return;

        const px = Math.min(1024, Math.max(300, Number(state.style.resolution) || 512));
        const { width, height, captionHeight, captionText } = getCanvasDimensions(px, state.style.caption);
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = width;
        exportCanvas.height = height;

        const ctx = exportCanvas.getContext('2d');
        ctx.fillStyle = state.style.bg;
        ctx.fillRect(0, 0, width, height);

        const count = state.latestQr.size;
        const quiet = 4;
        const total = count + quiet * 2;
        const cell = px / total;
        const offset = quiet * cell;
        ctx.fillStyle = state.style.fg;

        for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
                if (!state.latestQr.modules[r][c]) continue;
                const x = offset + c * cell;
                const y = offset + r * cell;
                if (isFinderModule(count, r, c) || state.style.shape === 'square') {
                    ctx.fillRect(x, y, cell + 0.4, cell + 0.4);
                } else if (state.style.shape === 'dots') {
                    ctx.beginPath();
                    ctx.arc(x + cell / 2, y + cell / 2, cell * 0.43, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    drawRoundedRect(ctx, x + cell * 0.06, y + cell * 0.06, cell * 0.88, cell * 0.88, cell * 0.32);
                    ctx.fill();
                }
            }
        }

        if (state.logoImageElement) {
            const logoBox = px * 0.22;
            const lx = (px - logoBox) / 2;
            const ly = (px - logoBox) / 2;
            const pad = px * 0.015;
            ctx.fillStyle = state.style.bg;
            drawRoundedRect(ctx, lx - pad, ly - pad, logoBox + pad * 2, logoBox + pad * 2, logoBox * 0.22);
            ctx.fill();
            ctx.save();
            drawRoundedRect(ctx, lx, ly, logoBox, logoBox, logoBox * 0.16);
            ctx.clip();
            ctx.drawImage(state.logoImageElement, lx, ly, logoBox, logoBox);
            ctx.restore();
        }

        if (captionText && captionHeight > 0) {
            const fontSize = Math.max(12, Math.round(px * 0.042));
            ctx.fillStyle = state.style.fg;
            ctx.font = `600 ${fontSize}px Inter, -apple-system, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(captionText, width / 2, px + captionHeight * 0.42, width * 0.88);
        }

        const link = document.createElement('a');
        link.download = `qr-studio-${px}px.png`;
        link.href = exportCanvas.toDataURL('image/png');
        link.click();
        showToast(`Downloaded PNG (${px}px).`);
    }

    function downloadSvg() {
        const { state, showToast } = window.QRStudioState;
        const { buildQrSvg } = window.QRStudioRenderer;

        if (!state.latestQr) window.QRStudioUI.refreshPreviews();
        if (!state.latestQr) return;

        const px = Math.min(1024, Math.max(300, Number(state.style.resolution) || 512));
        const svg = buildQrSvg(state.latestQr, px, state.style);
        const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.download = 'qr-studio.svg';
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        showToast('Downloaded SVG.');
    }

    window.QRStudioExporter = {
        copyPayload,
        downloadPng,
        downloadSvg
    };
})();
