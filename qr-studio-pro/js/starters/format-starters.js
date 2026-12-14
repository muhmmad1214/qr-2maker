/**
 * Format Starters (including IBAN-aware Payment builder linked to assets/ibans/)
 */
(function () {
    'use strict';

    const FORMAT_STARTERS = [
        {
            id: 'custom',
            label: 'Custom / Plain Text',
            fields: [
                { key: 'text', label: 'Plain Text or Custom Value', type: 'textarea', placeholder: 'Enter any plain text, note, or custom value...', default: 'Welcome to QR Studio' }
            ],
            build: (d) => (d.text !== undefined ? String(d.text) : 'Welcome to QR Studio')
        },
        {
            id: 'url',
            label: 'Website URL',
            fields: [
                { key: 'url', label: 'Website URL', type: 'url', placeholder: 'https://example.com', default: 'https://example.com' }
            ],
            build: (d) => {
                const v = (d.url || '').trim();
                if (!v) return 'https://example.com';
                return /^https?:\/\//i.test(v) ? v : `https://${v}`;
            }
        },
        {
            id: 'wifi',
            label: 'Wi-Fi Network',
            fields: [
                { key: 'ssid', label: 'Network Name (SSID)', type: 'text', placeholder: 'Studio_WiFi', default: 'Studio_WiFi' },
                { key: 'enc', label: 'Security', type: 'select', options: ['WPA', 'WEP', 'nopass'], default: 'WPA' },
                { key: 'pass', label: 'Password', type: 'text', placeholder: 'Password123', default: 'Password123' },
                { key: 'hidden', label: 'Hidden Network', type: 'checkbox', default: false }
            ],
            build: (d) => {
                const esc = (s) => (s || '').replace(/([\;,:"])/g, '\$1');
                const t = d.enc || 'WPA';
                const p = t === 'nopass' ? '' : `P:${esc(d.pass)};`;
                const h = d.hidden ? 'H:true;' : '';
                return `WIFI:T:${t};S:${esc(d.ssid)};${p}${h};`;
            }
        },
        {
            id: 'vcard',
            label: 'vCard Contact',
            fields: [
                { key: 'name', label: 'Full Name', type: 'text', placeholder: 'Alex Morgan', default: 'Alex Morgan' },
                { key: 'phone', label: 'Phone', type: 'tel', placeholder: '+14155550190', default: '+14155550190' },
                { key: 'email', label: 'Email', type: 'email', placeholder: 'alex@example.com', default: 'alex@example.com' },
                { key: 'org', label: 'Company', type: 'text', placeholder: 'Studio Labs', default: 'Studio Labs' }
            ],
            build: (d) => [
                'BEGIN:VCARD',
                'VERSION:3.0',
                `FN:${(d.name || 'Contact').trim()}`,
                d.org ? `ORG:${d.org.trim()}` : '',
                d.phone ? `TEL:${d.phone.trim()}` : '',
                d.email ? `EMAIL:${d.email.trim()}` : '',
                'END:VCARD'
            ].filter(Boolean).join('\n')
        },
        {
            id: 'whatsapp',
            label: 'WhatsApp Message',
            fields: [
                { key: 'phone', label: 'Phone Number (digits with country code)', type: 'text', placeholder: '14155550144', default: '14155550144' },
                { key: 'msg', label: 'Pre-filled Message', type: 'text', placeholder: 'Hello! How can I help?', default: 'Hello! How can I help?' }
            ],
            build: (d) => {
                const digits = (d.phone || '').replace(/[^0-9]/g, '');
                const q = d.msg ? `?text=${encodeURIComponent(d.msg)}` : '';
                return `https://wa.me/${digits}${q}`;
            }
        },
        {
            id: 'email',
            label: 'Email',
            fields: [
                { key: 'to', label: 'Recipient Email', type: 'email', placeholder: 'hello@example.com', default: 'hello@example.com' },
                { key: 'subject', label: 'Subject', type: 'text', placeholder: 'Hello', default: 'Hello' },
                { key: 'body', label: 'Body', type: 'text', placeholder: 'Message content', default: '' }
            ],
            build: (d) => {
                const params = [];
                if (d.subject) params.push(`subject=${encodeURIComponent(d.subject)}`);
                if (d.body) params.push(`body=${encodeURIComponent(d.body)}`);
                return `mailto:${(d.to || '').trim()}${params.length ? `?${params.join('&')}` : ''}`;
            }
        },
        {
            id: 'phone',
            label: 'Phone Call',
            fields: [
                { key: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+14155550199', default: '+14155550199' }
            ],
            build: (d) => `tel:${(d.phone || '').trim().replace(/\s+/g, '')}`
        },
        {
            id: 'sms',
            label: 'SMS',
            fields: [
                { key: 'phone', label: 'Phone Number', type: 'tel', placeholder: '+14155550199', default: '+14155550199' },
                { key: 'msg', label: 'SMS Text', type: 'text', placeholder: 'Hello via SMS', default: 'Hello via SMS' }
            ],
            build: (d) => `SMSTO:${(d.phone || '').trim()}:${(d.msg || '').trim()}`
        },
        {
            id: 'payment',
            label: 'Payment & IBAN',
            fields: [
                { key: 'method', label: 'Payment Type', type: 'select', options: ['Bank Transfer (IBAN)', 'Payment Link', 'UPI / Wallet'], default: 'Bank Transfer (IBAN)' },
                { key: 'bankName', label: 'Bank / Institution Name', type: 'text', placeholder: 'e.g., Meezan Bank / HBL / SEPA', default: 'Meezan Bank Limited' },
                { key: 'account', label: 'IBAN / Account # / Payment Link', type: 'text', placeholder: 'PK36MEZN0001234567890123', default: 'PK36MEZN0001234567890123' },
                { key: 'beneficiary', label: 'Account Holder / Payee Name', type: 'text', placeholder: 'Recipient or Business Name', default: 'QR Studio Account' },
                { key: 'amount', label: 'Amount (optional)', type: 'text', placeholder: 'e.g., 5000 or 25.00', default: '' },
                { key: 'reference', label: 'Reference / Note (optional)', type: 'text', placeholder: 'Invoice # or payment note', default: '' }
            ],
            build: (d) => {
                const method = d.method || 'Bank Transfer (IBAN)';
                const bank = (d.bankName || '').trim();
                const acct = (d.account || '').trim();
                const payee = (d.beneficiary || '').trim();
                const amt = d.amount && Number(d.amount) > 0 ? String(Number(d.amount)) : (d.amount || '').trim();
                const ref = (d.reference || '').trim();

                if (method === 'Payment Link') {
                    if (!acct) return 'https://example.com/pay';
                    return /^https?:\/\//i.test(acct) ? acct : `https://${acct}`;
                }

                if (method === 'UPI / Wallet') {
                    const params = [];
                    if (acct) params.push(`pa=${encodeURIComponent(acct)}`);
                    if (payee) params.push(`pn=${encodeURIComponent(payee)}`);
                    if (amt) params.push(`am=${encodeURIComponent(amt)}`);
                    if (ref) params.push(`tn=${encodeURIComponent(ref)}`);
                    return `upi://pay?${params.join('&')}`;
                }

                const cleanIban = window.QRStudioIban ? window.QRStudioIban.normalizeIban(acct) : acct;
                return [
                    'PAYMENT:BANK_IBAN',
                    bank ? `BANK:${bank}` : '',
                    payee ? `PAYEE:${payee}` : '',
                    cleanIban ? `IBAN:${cleanIban}` : '',
                    amt ? `AMOUNT:${amt}` : '',
                    ref ? `REF:${ref}` : ''
                ].filter(Boolean).join('\n');
            }
        },
        {
            id: 'geo',
            label: 'Geo Location',
            fields: [
                { key: 'lat', label: 'Latitude', type: 'text', placeholder: '37.7749', default: '37.7749' },
                { key: 'lng', label: 'Longitude', type: 'text', placeholder: '-122.4194', default: '-122.4194' },
                { key: 'label', label: 'Label (optional)', type: 'text', placeholder: 'San Francisco', default: 'San Francisco' }
            ],
            build: (d) => {
                const lat = (d.lat || '0').trim();
                const lng = (d.lng || '0').trim();
                const q = d.label ? `?q=${encodeURIComponent(d.label.trim())}` : '';
                return `geo:${lat},${lng}${q}`;
            }
        },
        {
            id: 'event',
            label: 'Event',
            fields: [
                { key: 'title', label: 'Event Title', type: 'text', placeholder: 'Design Workshop', default: 'Design Workshop' },
                { key: 'location', label: 'Location', type: 'text', placeholder: 'Studio A', default: 'Studio A' },
                { key: 'start', label: 'Start Date & Time', type: 'datetime-local', default: '2026-12-20T10:00' },
                { key: 'end', label: 'End Date & Time', type: 'datetime-local', default: '2026-12-20T11:00' }
            ],
            build: (d) => {
                const fmt = (dt) => {
                    const c = (dt || '20261220T100000').replace(/[-:]/g, '');
                    return c.length === 13 ? `${c}00` : c;
                };
                return [
                    'BEGIN:VCALENDAR',
                    'VERSION:2.0',
                    'BEGIN:VEVENT',
                    `SUMMARY:${(d.title || 'Event').trim()}`,
                    d.location ? `LOCATION:${d.location.trim()}` : '',
                    `DTSTART:${fmt(d.start)}`,
                    `DTEND:${fmt(d.end)}`,
                    'END:VEVENT',
                    'END:VCALENDAR'
                ].filter(Boolean).join('\n');
            }
        },
        {
            id: 'json',
            label: 'JSON / Config',
            fields: [
                { key: 'jsonText', label: 'JSON Configuration', type: 'textarea', placeholder: '{"env":"prod","deviceId":"QR-01"}', default: '{"env":"prod","deviceId":"QR-01"}' }
            ],
            build: (d) => {
                const raw = (d.jsonText || '{}').trim();
                try {
                    return JSON.stringify(JSON.parse(raw), null, 2);
                } catch (_) {
                    return raw;
                }
            }
        }
    ];

    function getStarterById(id) {
        return FORMAT_STARTERS.find(s => s.id === id) || FORMAT_STARTERS[0];
    }

    window.QRStudioStarters = {
        FORMAT_STARTERS,
        getStarterById
    };
})();
