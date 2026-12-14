/**
 * Canvas & SVG QR Code Renderers
 */
(function () {
    'use strict';

    function drawRoundedRect(ctx, x, y, w, h, r) {
        const rad = Math.max(0, Math.min(r, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
    }

    function getCanvasDimensions(pixelSize, caption) {
        const trimmed = (caption || '').trim();
        const captionHeight = trimmed ? Math.round(pixelSize * 0.13) : 0;
        return { width: pixelSize, height: pixelSize + captionHeight, captionHeight, captionText: trimmed };
    }

    function renderQrToCanvas(canvas, qrObj, pixelSize, style) {
        const { state, isFinderModule } = window.QRStudioState;
        const { width, height, captionHeight, captionText } = getCanvasDimensions(pixelSize, style.caption);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);

        ctx.fillStyle = style.bg;
        ctx.fillRect(0, 0, width, height);

        const count = qrObj.size;
        const quiet = 4;
        const total = count + quiet * 2;
        const cell = pixelSize / total;
        const offset = quiet * cell;

        ctx.fillStyle = style.fg;

        for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
                if (!qrObj.modules[r][c]) continue;
                const x = offset + c * cell;
                const y = offset + r * cell;

                if (isFinderModule(count, r, c) || style.shape === 'square') {
                    ctx.fillRect(x, y, cell + 0.35, cell + 0.35);
                } else if (style.shape === 'dots') {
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
            const logoBox = pixelSize * 0.22;
            const lx = (pixelSize - logoBox) / 2;
            const ly = (pixelSize - logoBox) / 2;
            const pad = pixelSize * 0.015;

            ctx.fillStyle = style.bg;
            drawRoundedRect(ctx, lx - pad, ly - pad, logoBox + pad * 2, logoBox + pad * 2, logoBox * 0.22);
            ctx.fill();

            ctx.save();
            drawRoundedRect(ctx, lx, ly, logoBox, logoBox, logoBox * 0.16);
            ctx.clip();
            ctx.drawImage(state.logoImageElement, lx, ly, logoBox, logoBox);
            ctx.restore();
        }

        if (captionText && captionHeight > 0) {
            const fontSize = Math.max(12, Math.round(pixelSize * 0.042));
            ctx.fillStyle = style.fg;
            ctx.font = `600 ${fontSize}px Inter, -apple-system, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(captionText, width / 2, pixelSize + captionHeight * 0.42, width * 0.88);
        }

        ctx.restore();
    }

    function buildQrSvg(qrObj, pixelSize, style) {
        const { isFinderModule } = window.QRStudioState;
        const { width, height, captionHeight, captionText } = getCanvasDimensions(pixelSize, style.caption);
        const count = qrObj.size;
        const quiet = 4;
        const total = count + quiet * 2;
        const cell = pixelSize / total;

        const parts = [
            `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
            `<rect width="100%" height="100%" fill="${style.bg}"/>`
        ];

        for (let r = 0; r < count; r++) {
            for (let c = 0; c < count; c++) {
                if (!qrObj.modules[r][c]) continue;
                const x = (quiet + c) * cell;
                const y = (quiet + r) * cell;

                if (isFinderModule(count, r, c) || style.shape === 'square') {
                    parts.push(`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cell + 0.3).toFixed(2)}" height="${(cell + 0.3).toFixed(2)}" fill="${style.fg}"/>`);
                } else if (style.shape === 'dots') {
                    const cx = (x + cell / 2).toFixed(2);
                    const cy = (y + cell / 2).toFixed(2);
                    const rad = (cell * 0.43).toFixed(2);
                    parts.push(`<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${style.fg}"/>`);
                } else {
                    const sx = (x + cell * 0.06).toFixed(2);
                    const sy = (y + cell * 0.06).toFixed(2);
                    const sw = (cell * 0.88).toFixed(2);
                    const sr = (cell * 0.32).toFixed(2);
                    parts.push(`<rect x="${sx}" y="${sy}" width="${sw}" height="${sw}" rx="${sr}" fill="${style.fg}"/>`);
                }
            }
        }

        if (style.logoDataUrl) {
            const logoBox = pixelSize * 0.22;
            const lx = (pixelSize - logoBox) / 2;
            const ly = (pixelSize - logoBox) / 2;
            const pad = pixelSize * 0.015;
            parts.push(`<rect x="${(lx - pad).toFixed(2)}" y="${(ly - pad).toFixed(2)}" width="${(logoBox + pad * 2).toFixed(2)}" height="${(logoBox + pad * 2).toFixed(2)}" rx="${(logoBox * 0.22).toFixed(2)}" fill="${style.bg}"/>`);
            parts.push(`<image href="${style.logoDataUrl}" x="${lx.toFixed(2)}" y="${ly.toFixed(2)}" width="${logoBox.toFixed(2)}" height="${logoBox.toFixed(2)}" preserveAspectRatio="xMidYMid slice"/>`);
        }

        if (captionText && captionHeight > 0) {
            const fontSize = Math.max(12, Math.round(pixelSize * 0.042));
            const escaped = captionText
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;');
            const ty = (pixelSize + captionHeight * 0.42).toFixed(2);
            parts.push(`<text x="${(width / 2).toFixed(2)}" y="${ty}" text-anchor="middle" dominant-baseline="middle" fill="${style.fg}" font-family="Inter, -apple-system, sans-serif" font-size="${fontSize}" font-weight="600">${escaped}</text>`);
        }

        parts.push('</svg>');
        return parts.join('\n');
    }

    window.QRStudioRenderer = {
        drawRoundedRect,
        getCanvasDimensions,
        renderQrToCanvas,
        buildQrSvg
    };
})();
