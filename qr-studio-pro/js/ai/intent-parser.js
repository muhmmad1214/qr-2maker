/**
 * AI Prompt Intent Parser (Local Rule/NLP + IBAN Detection)
 */
(function () {
    'use strict';

    function parseIntentLocally(promptText) {
        const raw = promptText.trim();
        const lower = raw.toLowerCase();

        // IBAN / Bank Payment detection
        const ibanMatch = raw.match(/([A-Z]{2}[0-9]{2}[A-Z0-9]{10,30})/i);
        if (ibanMatch || lower.includes('iban') || lower.includes('bank transfer')) {
            const iban = ibanMatch
                ? (window.QRStudioIban ? window.QRStudioIban.normalizeIban(ibanMatch[1]) : ibanMatch[1].toUpperCase())
                : 'PK36MEZN0001234567890123';
            return {
                formatName: 'Payment & IBAN',
                starterId: 'payment',
                payload: `PAYMENT:BANK_IBAN\nIBAN:${iban}`,
                caption: `IBAN: ${iban.slice(0, 8)}...`,
                fg: '#14532d',
                bg: '#f0fdf4',
                shape: 'square',
                note: `Detected IBAN (${iban}) and built a structured bank transfer QR payload.`
            };
        }

        // Wi-Fi
        if (lower.includes('wifi') || lower.includes('wi-fi') || lower.includes('ssid')) {
            const ssidMatch = raw.match(/(?:network|wifi|wi-fi|ssid)\s*(?:named|name)?\s*[:=-]?\s*["']?([a-zA-Z0-9_.-]+)["']?/i);
            const passMatch = raw.match(/(?:password|pass|pwd|pin)\s*[:=-]?\s*["']?([^\s"',]+)["']?/i);
            const ssid = ssidMatch ? ssidMatch[1] : 'Studio_WiFi';
            const pass = passMatch ? passMatch[1] : '';
            const esc = (s) => s.replace(/([\\;,:"])/g, '\\$1');
            return {
                formatName: 'Wi-Fi Network',
                starterId: 'wifi',
                payload: `WIFI:T:${pass ? 'WPA' : 'nopass'};S:${esc(ssid)};${pass ? `P:${esc(pass)};` : ''};`,
                caption: `Wi-Fi: ${ssid}`,
                fg: '#1d4ed8',
                bg: '#eff6ff',
                shape: 'soft',
                note: `Detected Wi-Fi Network ("${ssid}"), suggested caption "Wi-Fi: ${ssid}", and applied a cobalt accent (#1D4ED8).`
            };
        }

        // vCard Contact
        if (lower.includes('vcard') || lower.includes('contact')) {
            const nameMatch = raw.match(/(?:for|contact)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
            const phoneMatch = raw.match(/(\+?\d[\d\s-]{8,16})/);
            const emailMatch = raw.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
            const orgMatch = raw.match(/(?:company|org)\s+([a-zA-Z0-9 .&-]{2,30})/i);
            const fullName = nameMatch ? nameMatch[1].trim() : 'Alex Morgan';
            const lines = [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `FN:${fullName}`,
                orgMatch ? `ORG:${orgMatch[1].trim()}` : '',
                phoneMatch ? `TEL:${phoneMatch[1].trim()}` : '',
                emailMatch ? `EMAIL:${emailMatch[0]}` : '',
                'END:VCARD'
            ].filter(Boolean);
            return {
                formatName: 'vCard Contact',
                starterId: 'vcard',
                payload: lines.join('\n'),
                caption: fullName,
                fg: '#161614',
                bg: '#ffffff',
                shape: 'soft',
                note: `Detected vCard Contact for ${fullName}, suggested caption "${fullName}", and set an editorial ink palette (#161614).`
            };
        }

        // WhatsApp
        if (lower.includes('whatsapp') || /\bwa\b/.test(lower)) {
            const phoneMatch = raw.match(/(\+?\d[\d\s-]{8,16})/);
            const msgMatch = raw.match(/(?:with message|message|msg)\s+(.+)$/i);
            const digits = phoneMatch ? phoneMatch[1].replace(/[^0-9]/g, '') : '14155550144';
            const msg = msgMatch ? msgMatch[1].trim() : 'Hello! How can I help?';
            return {
                formatName: 'WhatsApp Message',
                starterId: 'whatsapp',
                payload: `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`,
                caption: 'WhatsApp Support',
                fg: '#14532d',
                bg: '#f0fdf4',
                shape: 'soft',
                note: `Detected WhatsApp Message for +${digits}, suggested caption "WhatsApp Support", and applied a forest pine accent (#14532D).`
            };
        }

        // Event Invite
        if (lower.includes('event') || lower.includes('invite') || lower.includes('launch')) {
            const titleMatch = raw.match(/(?:for)\s+([a-zA-Z0-9 ]{2,35}?)(?=\s+(?:at|starting|on)\b|$)/i);
            const locMatch = raw.match(/(?:at)\s+([a-zA-Z0-9 ,.-]{2,35}?)(?=\s+(?:starting|on)\b|$)/i);
            const dtMatch = raw.match(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
            const title = titleMatch ? titleMatch[1].trim() : 'Event Invite';
            const loc = locMatch ? locMatch[1].trim() : '';
            const dtStr = (dtMatch ? dtMatch[1] : '2026-12-22T14:00').replace(/[-:]/g, '') + '00';
            const ics = [
                'BEGIN:VCALENDAR',
                'VERSION:2.0',
                'BEGIN:VEVENT',
                `SUMMARY:${title}`,
                loc ? `LOCATION:${loc}` : '',
                `DTSTART:${dtStr}`,
                'END:VEVENT',
                'END:VCALENDAR'
            ].filter(Boolean).join('\n');
            return {
                formatName: 'Event',
                starterId: 'event',
                payload: ics,
                caption: title,
                fg: '#7c2d12',
                bg: '#fff7ed',
                shape: 'soft',
                note: `Detected Event ("${title}"), suggested caption "${title}", and applied a terracotta accent (#7C2D12).`
            };
        }

        // URL
        const urlMatch = raw.match(/(https?:\/\/[^\s]+|www\.[^\s]+)/i);
        if (urlMatch) {
            const url = urlMatch[1].startsWith('http') ? urlMatch[1] : `https://${urlMatch[1]}`;
            return {
                formatName: 'Website URL',
                starterId: 'url',
                payload: url,
                caption: lower.includes('portfolio') ? 'Portfolio' : 'Scan Link',
                fg: '#1d4ed8',
                bg: '#ffffff',
                shape: 'square',
                note: `Detected Website URL, suggested caption "${lower.includes('portfolio') ? 'Portfolio' : 'Scan Link'}", and paired cobalt ink (#1D4ED8) with crisp white.`
            };
        }

        return {
            formatName: 'Custom / Plain Text',
            starterId: 'custom',
            payload: raw,
            caption: '',
            fg: '#161614',
            bg: '#ffffff',
            shape: 'square',
            note: 'Encoded your prompt directly as Custom / Plain Text with editorial ink (#161614) on white.'
        };
    }

    async function runAiGeneration() {
        const { state, showToast } = window.QRStudioState;
        const promptEl = document.getElementById('ai-prompt-textarea');
        const promptText = promptEl.value.trim();
        if (!promptText) {
            showToast('Please enter a prompt first.', true);
            return;
        }

        const btn = document.getElementById('ai-create-btn');
        const btnText = document.getElementById('ai-create-btn-text');
        btn.disabled = true;
        btnText.textContent = 'Generating...';

        const result = parseIntentLocally(promptText);
        state.starterId = result.starterId;
        state.payload = result.payload;
        state.style.caption = result.caption;
        state.style.fg = result.fg;
        state.style.bg = result.bg;
        state.style.shape = result.shape;

        document.getElementById('ai-matched-type-label').textContent = result.formatName;
        document.getElementById('ai-note-text').textContent = result.note;

        window.QRStudioUI.renderStarterSelectorAndFields();
        window.QRStudioUI.syncStyleControls();
        window.QRStudioUI.refreshPreviews();

        btn.disabled = false;
        btnText.textContent = 'Generate with AI';
        showToast(`Generated ${result.formatName} QR code.`);
    }

    window.QRStudioAI = {
        parseIntentLocally,
        runAiGeneration
    };
})();
