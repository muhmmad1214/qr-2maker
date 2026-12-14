/**
 * IBAN & Bank Preset Registry (linked from assets/ibans/)
 * Provides validation, formatting, and quick presets for payment QR codes.
 */
(function () {
    'use strict';

    const IBAN_PRESETS = [
        {
            id: 'meezan-demo',
            label: 'Meezan Bank (Sample)',
            bankName: 'Meezan Bank Limited',
            account: 'PK36MEZN0001234567890123',
            beneficiary: 'QR Studio Account'
        },
        {
            id: 'hbl-demo',
            label: 'HBL (Sample)',
            bankName: 'Habib Bank Limited',
            account: 'PK14HABB0000123456789012',
            beneficiary: 'Studio Operations'
        },
        {
            id: 'mcb-demo',
            label: 'MCB (Sample)',
            bankName: 'MCB Bank Limited',
            account: 'PK87MUCB0000987654321098',
            beneficiary: 'Digital Services'
        },
        {
            id: 'sepa-demo',
            label: 'SEPA DE (Sample)',
            bankName: 'Demo SEPA Bank',
            account: 'DE89370400440532013000',
            beneficiary: 'Northstar Studio'
        }
    ];

    function normalizeIban(value) {
        return String(value || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    }

    function formatIbanGrouped(value) {
        const clean = normalizeIban(value);
        return clean.replace(/(.{4})/g, '$1 ').trim();
    }

    function looksLikeIban(value) {
        const clean = normalizeIban(value);
        return /^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$/.test(clean);
    }

    window.QRStudioIban = {
        presets: IBAN_PRESETS,
        normalizeIban,
        formatIbanGrouped,
        looksLikeIban
    };
})();
