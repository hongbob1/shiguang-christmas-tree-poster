/* ==========================================================================
   Small, dependency-free QR Code encoder (Model 2, byte mode, ECC level M).
   Implements the standard from the ISO/IEC 18004 tables; supports versions
   1–20 (up to 666 UTF-8 bytes), which comfortably covers Snowlight links.
   ========================================================================== */
(function (global) {
  'use strict';

  const ECC_M = 0;
  const ECC_PER_BLOCK = [
    -1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26,
  ];
  const NUM_BLOCKS = [
    -1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16,
  ];

  function numRawDataModules(ver) {
    let result = (16 * ver + 128) * ver + 64;
    if (ver >= 2) {
      const numAlign = Math.floor(ver / 7) + 2;
      result -= (25 * numAlign - 10) * numAlign - 55;
      if (ver >= 7) result -= 36;
    }
    return result;
  }
  function dataCodewords(ver) {
    return Math.floor(numRawDataModules(ver) / 8) - ECC_PER_BLOCK[ver] * NUM_BLOCKS[ver];
  }
  function byteCapacity(ver) {
    const ccBits = ver <= 9 ? 8 : 16;
    return Math.floor((dataCodewords(ver) * 8 - 4 - ccBits) / 8);
  }
  function alignmentPositions(ver) {
    if (ver === 1) return [];
    const numAlign = Math.floor(ver / 7) + 2;
    // ISO/IEC 18004 alignment-grid spacing (version 32 is the lone exception).
    const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
    const size = ver * 4 + 17;
    const out = [6];
    for (let pos = size - 7; out.length < numAlign; pos -= step) out.splice(1, 0, pos);
    return out;
  }

  function gfMul(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z & 0xff;
  }
  function rsDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = gfMul(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMul(root, 0x02);
    }
    return result;
  }
  function rsRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const b of data) {
      const factor = b ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i = 0; i < divisor.length; i++) result[i] ^= gfMul(divisor[i], factor);
    }
    return result;
  }

  function encode(text) {
    const bytes = new TextEncoder().encode(String(text));
    let ver = 1;
    while (ver <= 20 && bytes.length > byteCapacity(ver)) ver++;
    if (ver > 20) throw new Error('QR: link is too long (' + bytes.length + ' bytes)');
    const size = ver * 4 + 17;
    const data = new Uint8Array(dataCodewords(ver));
    let bitLen = 0;
    const appendBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        if ((val >>> i) & 1) data[bitLen >>> 3] |= 0x80 >>> (bitLen & 7);
        bitLen++;
      }
    };
    appendBits(4, 4); // byte mode
    appendBits(bytes.length, ver <= 9 ? 8 : 16);
    for (const b of bytes) appendBits(b, 8);
    appendBits(0, Math.min(4, data.length * 8 - bitLen));
    while (bitLen % 8 !== 0) appendBits(0, 1);
    for (let pad = 0xec; bitLen < data.length * 8; pad ^= 0xec ^ 0x11) appendBits(pad, 8);

    // Split into blocks, append Reed–Solomon ECC, then interleave.
    const numBlocks = NUM_BLOCKS[ver];
    const eccLen = ECC_PER_BLOCK[ver];
    const rawCw = Math.floor(numRawDataModules(ver) / 8);
    const numShort = numBlocks - (rawCw % numBlocks);
    const shortLen = Math.floor(rawCw / numBlocks);
    const blocks = [];
    const divisor = rsDivisor(eccLen);
    let k = 0;
    for (let i = 0; i < numBlocks; i++) {
      const datLen = shortLen - eccLen + (i < numShort ? 0 : 1);
      const dat = data.slice(k, k + datLen);
      k += datLen;
      blocks.push({ dat, ecc: rsRemainder(dat, divisor) });
    }
    const all = [];
    const maxLen = Math.max(...blocks.map((b) => b.dat.length));
    for (let i = 0; i < maxLen; i++) for (const b of blocks) if (i < b.dat.length) all.push(b.dat[i]);
    for (let i = 0; i < eccLen; i++) for (const b of blocks) all.push(b.ecc[i]);

    const modules = new Uint8Array(size * size);
    const isFn = new Uint8Array(size * size);
    const setFn = (x, y, dark) => {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      modules[y * size + x] = dark ? 1 : 0;
      isFn[y * size + x] = 1;
    };
    const bit = (v, i) => ((v >>> i) & 1) !== 0;

    // timing
    for (let i = 0; i < size; i++) {
      setFn(6, i, i % 2 === 0);
      setFn(i, 6, i % 2 === 0);
    }
    const finder = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        setFn(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(size - 4, 3); finder(3, size - 4);
    const ap = alignmentPositions(ver);
    for (let i = 0; i < ap.length; i++) for (let j = 0; j < ap.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === ap.length - 1) || (i === ap.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        setFn(ap[i] + dx, ap[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
    const drawFormat = (mask) => {
      const dataBits = (ECC_M << 3) | mask;
      let rem = dataBits;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const bits = ((dataBits << 10) | rem) ^ 0x5412;
      for (let i = 0; i <= 5; i++) setFn(8, i, bit(bits, i));
      setFn(8, 7, bit(bits, 6)); setFn(8, 8, bit(bits, 7)); setFn(7, 8, bit(bits, 8));
      for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(bits, i));
      for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(bits, i));
      for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(bits, i));
      setFn(8, size - 8, true);
    };
    drawFormat(0); // reserve format modules (mask 0 will be written later)
    if (ver >= 7) {
      let rem = ver;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const bits = (ver << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const dark = bit(bits, i);
        const a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFn(a, b, dark); setFn(b, a, dark);
      }
    }

    // Place interleaved codewords in the two-module zigzag.
    let bitIndex = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFn[y * size + x] && bitIndex < all.length * 8) {
            modules[y * size + x] = ((all[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1);
            bitIndex++;
          }
        }
      }
    }

    // We use mask 0 ((x + y) % 2 == 0) for predictability; it is always valid.
    const mask = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (!isFn[y * size + x] && (x + y) % 2 === 0) modules[y * size + x] ^= 1;
    }
    drawFormat(mask);
    return { version: ver, size, modules, mask, textLength: bytes.length };
  }

  /**
   * Draw a crisp QR into a 2D context. The returned square includes the
   * mandatory 4-module quiet zone (white border) so posters can place it
   * directly on a rounded white card or on their own white paper background.
   */
  function draw(ctx, text, x, y, size, opts) {
    const q = encode(text);
    const o = opts || {};
    const quiet = 4;
    const total = q.size + quiet * 2;
    const cell = Math.max(2, Math.floor(size / total));
    const drawSize = cell * total;
    const ox = Math.round(x + (size - drawSize) / 2);
    const oy = Math.round(y + (size - drawSize) / 2);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = o.light || '#f8f5ed';
    ctx.fillRect(ox, oy, drawSize, drawSize);
    ctx.fillStyle = o.dark || '#061322';
    for (let row = 0; row < q.size; row++) for (let col = 0; col < q.size; col++) {
      if (q.modules[row * q.size + col]) ctx.fillRect(ox + (col + quiet) * cell, oy + (row + quiet) * cell, cell, cell);
    }
    ctx.restore();
    return { x: ox, y: oy, size: drawSize, totalModules: total, version: q.version };
  }

  global.SnowlightQR = { encode, draw, byteCapacity };
})(window);
