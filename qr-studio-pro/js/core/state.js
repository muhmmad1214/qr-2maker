/**
 * Shared Application State, Style Defaults, Toast & Utility Helpers
 */
(function () {
    'use strict';

    const DEFAULT_STYLE = {
        fg: '#161614',
        bg: '#ffffff',
        shape: 'square',
        logoDataUrl: null,
        logoName: '',
        ecc: 'M',
        resolution: 512,
        caption: ''
    };

    const state = {
        activeTab: 'payloads',
        bwTheme: false,
        starterId: 'custom',
        starterFields: {},
        payload: 'Welcome to QR Studio',
        style: { ...DEFAULT_STYLE },
        logoImageElement: null,
        latestQr: null,
        rawOpen: { payloads: true, ai: true }
    };

    let toastTimer = null;
    function showToast(msg, isError = false) {
        const banner = document.getElementById('toast-banner');
        const dot = document.getElementById('toast-dot');
        const text = document.getElementById('toast-message');
        if (!banner || !dot || !text) return;
        text.textContent = msg;
        dot.className = `w-2 h-2 rounded-full shrink-0 ${isError ? 'bg-rose-400' : 'bg-emerald-400'}`;
        banner.classList.remove('opacity-0', 'translate-y-2');
        banner.classList.add('opacity-100', 'translate-y-0');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            banner.classList.remove('opacity-100', 'translate-y-0');
            banner.classList.add('opacity-0', 'translate-y-2');
        }, 2600);
    }

    function isFinderModule(size, r, c) {
        return (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    }

    function byteLengthUtf8(str) {
        if (typeof TextEncoder !== 'undefined') {
            return new TextEncoder().encode(str).length;
        }
        return unescape(encodeURIComponent(str)).length;
    }

    window.QRStudioState = {
        DEFAULT_STYLE,
        state,
        showToast,
        isFinderModule,
        byteLengthUtf8
    };
})();
