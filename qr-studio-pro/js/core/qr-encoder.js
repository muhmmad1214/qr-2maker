/**
 * Pure-JS QR Code Encoder (Versions 1-10, GF(256), Reed-Solomon & Mask Penalty)
 */
(function () {
    'use strict';

    const EC_LEVELS = { L: 1, M: 0, Q: 3, H: 2 };

    const EC_CODEWORDS_PER_BLOCK = [
        [0, 0, 0, 0],
        [7, 10, 13, 17],
        [10, 16, 22, 28],
        [15, 26, 18, 22],
        [20, 18, 26, 16],
        [26, 24, 18, 22],
        [18, 16, 24, 28],
        [20, 18, 18, 26],
        [24, 22, 22, 26],
        [30, 22, 20, 24],
        [18, 26, 24, 28]
    ];

    const BLOCK_CONFIG = [
        null,
        [[1, 16, 0, 0], [1, 19, 0, 0], [1, 9, 0, 0], [1, 13, 0, 0]],
        [[1, 28, 0, 0], [1, 34, 0, 0], [1, 16, 0, 0], [1, 22, 0, 0]],
        [[1, 44, 0, 0], [1, 55, 0, 0], [2, 13, 0, 0], [2, 17, 0, 0]],
        [[2, 32, 0, 0], [1, 80, 0, 0], [4, 9, 0, 0], [2, 24, 0, 0]],
        [[2, 43, 0, 0], [1, 108, 0, 0], [2, 11, 2, 12], [2, 15, 2, 16]],
        [[4, 27, 0, 0], [2, 68, 0, 0], [4, 15, 0, 0], [4, 19, 0, 0]],
        [[4, 31, 0, 0], [2, 78, 0, 0], [4, 13, 1, 14], [2, 14, 4, 15]],
        [[2, 38, 2, 39], [2, 97, 0, 0], [4, 14, 2, 15], [4, 18, 2, 19]],
        [[3, 36, 2, 37], [2, 116, 0, 0], [4, 12, 4, 13], [4, 16, 4, 17]],
        [[4, 43, 1, 44], [2, 68, 2, 69], [6, 15, 2, 16], [6, 19, 2, 20]]
    ];

    const ALIGNMENT_CENTERS = [
        [],
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50]
    ];

    const EXP_TABLE = new Array(256);
    const LOG_TABLE = new Array(256);
    (function initGF() {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            EXP_TABLE[i] = x;
            LOG_TABLE[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        EXP_TABLE[255] = EXP_TABLE[0];
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return EXP_TABLE[(LOG_TABLE[a] + LOG_TABLE[b]) % 255];
    }

    function makeGeneratorPoly(ecLen) {
        let poly = [1];
        for (let i = 0; i < ecLen; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = EXP_TABLE[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function calcECCodewords(dataBytes, ecLen) {
        const gen = makeGeneratorPoly(ecLen);
        const rem = new Array(ecLen).fill(0);
        for (let i = 0; i < dataBytes.length; i++) {
            const factor = dataBytes[i] ^ rem[0];
            rem.shift();
            rem.push(0);
            for (let j = 0; j < ecLen; j++) {
                rem[j] ^= gfMul(gen[j + 1], factor);
            }
        }
        return rem;
    }

    function encodeUtf8(str) {
        if (typeof TextEncoder !== 'undefined') {
            return Array.from(new TextEncoder().encode(str));
        }
        const utf8 = unescape(encodeURIComponent(str));
        const out = [];
        for (let i = 0; i < utf8.length; i++) out.push(utf8.charCodeAt(i));
        return out;
    }

    function getTotalDataCapacity(version, level) {
        const ord = EC_LEVELS[level];
        const cfg = BLOCK_CONFIG[version][ord];
        return cfg[0] * cfg[1] + cfg[2] * cfg[3];
    }

    function chooseVersion(byteLen, level) {
        for (let v = 1; v <= 10; v++) {
            const cap = getTotalDataCapacity(v, level);
            const countBits = v <= 9 ? 8 : 16;
            const neededBits = 4 + countBits + byteLen * 8;
            if (neededBits <= cap * 8) return v;
        }
        return null;
    }

    function buildCodewords(bytes, version, level) {
        const ord = EC_LEVELS[level];
        const totalDataCap = getTotalDataCapacity(version, level);
        const countBits = version <= 9 ? 8 : 16;

        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) {
                bits.push((val >>> i) & 1);
            }
        };

        pushBits(0x4, 4);
        pushBits(bytes.length, countBits);
        for (let i = 0; i < bytes.length; i++) {
            pushBits(bytes[i], 8);
        }

        const maxBits = totalDataCap * 8;
        const termLen = Math.min(4, maxBits - bits.length);
        pushBits(0, termLen);

        while (bits.length % 8 !== 0) bits.push(0);

        const dataCodewords = [];
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
            dataCodewords.push(b);
        }

        let padToggle = 0;
        while (dataCodewords.length < totalDataCap) {
            dataCodewords.push(padToggle === 0 ? 0xec : 0x11);
            padToggle ^= 1;
        }

        const cfg = BLOCK_CONFIG[version][ord];
        const ecLen = EC_CODEWORDS_PER_BLOCK[version][ord];
        const dataBlocks = [];
        const ecBlocks = [];
        let cursor = 0;

        const addGroup = (numBlocks, blockSize) => {
            for (let b = 0; b < numBlocks; b++) {
                const slice = dataCodewords.slice(cursor, cursor + blockSize);
                cursor += blockSize;
                dataBlocks.push(slice);
                ecBlocks.push(calcECCodewords(slice, ecLen));
            }
        };

        addGroup(cfg[0], cfg[1]);
        addGroup(cfg[2], cfg[3]);

        const finalStream = [];
        const maxDataLen = Math.max(...dataBlocks.map(blk => blk.length));
        for (let i = 0; i < maxDataLen; i++) {
            for (let b = 0; b < dataBlocks.length; b++) {
                if (i < dataBlocks[b].length) finalStream.push(dataBlocks[b][i]);
            }
        }

        for (let i = 0; i < ecLen; i++) {
            for (let b = 0; b < ecBlocks.length; b++) {
                finalStream.push(ecBlocks[b][i]);
            }
        }

        return finalStream;
    }

    function createMatrix(version, stream, level) {
        const size = version * 4 + 17;
        const grid = Array.from({ length: size }, () => new Array(size).fill(null));
        const reserved = Array.from({ length: size }, () => new Array(size).fill(false));

        const setMod = (r, c, dark, isReserved) => {
            if (r < 0 || c < 0 || r >= size || c >= size) return;
            grid[r][c] = dark ? 1 : 0;
            if (isReserved) reserved[r][c] = true;
        };

        const placeFinder = (topR, topC) => {
            for (let r = -1; r <= 7; r++) {
                for (let c = -1; c <= 7; c++) {
                    const rr = topR + r;
                    const cc = topC + c;
                    if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
                    const onBorder = r === -1 || r === 7 || c === -1 || c === 7;
                    const outerRing = r === 0 || r === 6 || c === 0 || c === 6;
                    const innerBox = r >= 2 && r <= 4 && c >= 2 && c <= 4;
                    const dark = !onBorder && (outerRing || innerBox);
                    setMod(rr, cc, dark, true);
                }
            }
        };

        placeFinder(0, 0);
        placeFinder(0, size - 7);
        placeFinder(size - 7, 0);

        const centers = ALIGNMENT_CENTERS[version] || [];
        for (let i = 0; i < centers.length; i++) {
            for (let j = 0; j < centers.length; j++) {
                const r0 = centers[i];
                const c0 = centers[j];
                if ((r0 < 9 && c0 < 9) || (r0 < 9 && c0 > size - 10) || (r0 > size - 10 && c0 < 9)) {
                    continue;
                }
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dist = Math.max(Math.abs(dr), Math.abs(dc));
                        setMod(r0 + dr, c0 + dc, dist === 2 || dist === 0, true);
                    }
                }
            }
        }

        for (let i = 8; i < size - 8; i++) {
            const dark = i % 2 === 0;
            if (!reserved[6][i]) setMod(6, i, dark, true);
            if (!reserved[i][6]) setMod(i, 6, dark, true);
        }

        setMod(4 * version + 9, 8, true, true);

        for (let i = 0; i < 6; i++) {
            reserved[8][i] = true;
            reserved[i][8] = true;
        }
        reserved[8][7] = true;
        reserved[8][8] = true;
        reserved[7][8] = true;
        for (let i = 0; i < 8; i++) {
            reserved[8][size - 1 - i] = true;
        }
        for (let i = 0; i < 7; i++) {
            reserved[size - 1 - i][8] = true;
        }

        const bits = [];
        for (let i = 0; i < stream.length; i++) {
            for (let b = 7; b >= 0; b--) {
                bits.push((stream[i] >>> b) & 1);
            }
        }

        let bitIdx = 0;
        let upward = true;
        for (let col = size - 1; col >= 1; col -= 2) {
            if (col === 6) col = 5;
            for (let step = 0; step < size; step++) {
                const row = upward ? (size - 1 - step) : step;
                for (let cOff = 0; cOff <= 1; cOff++) {
                    const c = col - cOff;
                    if (!reserved[row][c]) {
                        const val = bitIdx < bits.length ? bits[bitIdx] : 0;
                        grid[row][c] = val;
                        bitIdx++;
                    }
                }
            }
            upward = !upward;
        }

        const maskFuncs = [
            (r, c) => (r + c) % 2 === 0,
            (r, c) => r % 2 === 0,
            (r, c) => c % 3 === 0,
            (r, c) => (r + c) % 3 === 0,
            (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
            (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
            (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
            (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
        ];

        function applyMask(maskIdx) {
            const fn = maskFuncs[maskIdx];
            const copy = grid.map(row => row.slice());
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (!reserved[r][c] && fn(r, c)) {
                        copy[r][c] ^= 1;
                    }
                }
            }
            return copy;
        }

        function writeFormatInfo(mGrid, maskIdx) {
            const formatBits = ((EC_LEVELS[level] << 3) | maskIdx) & 0x1f;
            let rem = formatBits << 10;
            const gen = 0x537;
            for (let i = 14; i >= 10; i--) {
                if ((rem >>> i) & 1) {
                    rem ^= gen << (i - 10);
                }
            }
            const info = (((formatBits << 10) | rem) ^ 0x5412) & 0x7fff;
            const bitAt = (idx) => ((info >>> (14 - idx)) & 1) === 1;

            const coordsA = [
                [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [7, 8], [8, 8],
                [8, 7], [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0]
            ];
            for (let i = 0; i < 15; i++) {
                const [r, c] = coordsA[i];
                mGrid[r][c] = bitAt(i) ? 1 : 0;
            }

            for (let i = 0; i < 8; i++) {
                mGrid[8][size - 1 - i] = bitAt(i) ? 1 : 0;
            }
            for (let i = 8; i < 15; i++) {
                mGrid[size - 15 + i][8] = bitAt(i) ? 1 : 0;
            }
        }

        function penaltyScore(mGrid) {
            let score = 0;
            for (let r = 0; r < size; r++) {
                let run = 1;
                for (let c = 1; c < size; c++) {
                    if (mGrid[r][c] === mGrid[r][c - 1]) {
                        run++;
                    } else {
                        if (run >= 5) score += 3 + (run - 5);
                        run = 1;
                    }
                }
                if (run >= 5) score += 3 + (run - 5);
            }
            for (let c = 0; c < size; c++) {
                let run = 1;
                for (let r = 1; r < size; r++) {
                    if (mGrid[r][c] === mGrid[r - 1][c]) {
                        run++;
                    } else {
                        if (run >= 5) score += 3 + (run - 5);
                        run = 1;
                    }
                }
                if (run >= 5) score += 3 + (run - 5);
            }
            for (let r = 0; r < size - 1; r++) {
                for (let c = 0; c < size - 1; c++) {
                    const v = mGrid[r][c];
                    if (v === mGrid[r][c + 1] && v === mGrid[r + 1][c] && v === mGrid[r + 1][c + 1]) {
                        score += 3;
                    }
                }
            }
            let darkCount = 0;
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (mGrid[r][c]) darkCount++;
                }
            }
            const pct = (darkCount * 100) / (size * size);
            score += Math.floor(Math.abs(pct - 50) / 5) * 10;
            return score;
        }

        let bestGrid = null;
        let bestScore = Infinity;
        for (let m = 0; m < 8; m++) {
            const candidate = applyMask(m);
            writeFormatInfo(candidate, m);
            const sc = penaltyScore(candidate);
            if (sc < bestScore) {
                bestScore = sc;
                bestGrid = candidate;
            }
        }

        return { version, size, modules: bestGrid };
    }

    function encode(text, ecLevel = 'M') {
        const safeText = text && text.length > 0 ? text : ' ';
        const bytes = encodeUtf8(safeText);
        const level = EC_LEVELS[ecLevel] !== undefined ? ecLevel : 'M';
        const version = chooseVersion(bytes.length, level);
        if (!version) {
            throw new Error('Payload exceeds Version 10 capacity for the selected error correction level.');
        }
        const stream = buildCodewords(bytes, version, level);
        return createMatrix(version, stream, level);
    }

    window.PureQR = { encode };
})();
