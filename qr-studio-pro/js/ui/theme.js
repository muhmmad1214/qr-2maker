/**
 * Black & White Theme Controller
 */
(function () {
    'use strict';

    function applyTheme(isBlackWhite) {
        const { state } = window.QRStudioState;
        state.bwTheme = Boolean(isBlackWhite);
        document.body.classList.toggle('bw-theme', state.bwTheme);

        const btn = document.getElementById('bw-theme-toggle');
        const label = document.getElementById('bw-theme-label');
        const swatch = document.getElementById('bw-theme-swatch');

        if (btn) btn.setAttribute('aria-pressed', String(state.bwTheme));
        if (label) label.textContent = state.bwTheme ? 'White' : 'B&W';
        if (swatch) {
            swatch.className = state.bwTheme
                ? 'w-3.5 h-3.5 rounded-full border border-white bg-black inline-block'
                : 'w-3.5 h-3.5 rounded-full border border-[#161614] bg-white inline-block';
        }
    }

    function toggle() {
        const { state, showToast } = window.QRStudioState;
        applyTheme(!state.bwTheme);
        showToast(state.bwTheme ? 'Switched to Black theme.' : 'Switched to White studio theme.');
    }

    window.QRStudioTheme = {
        applyTheme,
        toggle
    };
})();
