/**
 * Bộ xử lý làm đẹp da thật theo từng điểm ảnh (YCbCr Skin-Tone Mask + Edge-Preserving Smoothing):
 * - Chỉ tác động vào vùng DA (mặt, cổ, tay), KHÔNG làm cháy sáng nền, tóc, quần áo hay làm mờ mắt.
 * - Mịn da: làm mịn lỗ chân lông/khuyết điểm nhỏ nhưng vẫn giữ nguyên viền mắt, môi, tóc (edge-preserving).
 * - Trắng sáng da: nâng sáng riêng vùng da + khử nhẹ ánh vàng xỉn, giữ nguyên độ tương phản phông nền.
 * - Hồng hào: tăng sắc hồng đào tự nhiên riêng trên vùng da & môi, không phủ ám hồng lên cả bức ảnh.
 */

const retouchCache = new WeakMap();

function clamp255(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Tính trọng số xác suất điểm ảnh thuộc vùng da người (0.0 -> 1.0) trong không gian màu YCbCr.
 * Dùng hàm suy giảm mượt (smoothstep/Gaussian) để biên vùng da chuyển tự nhiên, không bị lộ viền cắt.
 */
function computeSkinWeight(r, g, b) {
  // Nhanh chóng loại các vùng quá tối (tóc đen, bóng tối) hoặc quá trắng gắt (đèn, tường trắng)
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  if (y < 42 || y > 246) return 0;
  if (r <= g - 6 || r <= b + 4) return 0;

  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

  // Dải sắc độ da chuẩn (bao phủ tốt da châu Á / Việt Nam từ trắng sáng đến da ngăm, dưới cả ánh sáng ấm/lạnh)
  if (cb < 74 || cb > 132 || cr < 130 || cr > 178) return 0;

  // Tâm sắc độ da tự nhiên: Cb ~ 105, Cr ~ 151
  const dCb = (cb - 105) / 18;
  const dCr = (cr - 151) / 16;
  const distSq = dCb * dCb + dCr * dCr;

  // Trọng số mượt dạng Gaussian
  let w = Math.exp(-0.5 * distSq);

  // Giảm nhẹ ở vùng quá tối hoặc gần cháy sáng để giữ khối gương mặt tự nhiên
  if (y < 70) w *= (y - 42) / 28;
  else if (y > 225) w *= (246 - y) / 21;

  // Loại vùng bão hòa quá gắt (áo đỏ chói, son đậm quá mức)
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const diff = maxC - minC;
  if (diff < 12) return 0;
  if (diff > 130) w *= Math.max(0, 1 - (diff - 130) / 80);

  return w > 0.08 ? Math.min(1, w * 1.18) : 0;
}

/**
 * Trả về canvas đã được làm đẹp riêng vùng da (có WeakMap cache theo ảnh + mức kéo để đạt 60fps).
 */
export function getBeautifiedSource(source, beauty, maxDim = 900) {
  const smooth = (beauty?.smooth || 0) / 100;
  const whiten = (beauty?.whiten || 0) / 100;
  const rosy = (beauty?.rosy || 0) / 100;

  if (smooth <= 0.01 && whiten <= 0.01 && rosy <= 0.01) {
    return source;
  }

  const srcW = source.videoWidth || source.naturalWidth || source.width;
  const srcH = source.videoHeight || source.naturalHeight || source.height;
  if (!srcW || !srcH) return source;

  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  let perImageMap = retouchCache.get(source);
  if (!perImageMap) {
    perImageMap = new Map();
    retouchCache.set(source, perImageMap);
  }

  const fullKey = `${w}x${h}|${beauty.smooth}|${beauty.whiten}|${beauty.rosy}`;
  if (perImageMap.has(fullKey)) {
    return perImageMap.get(fullKey);
  }

  // 1. Vẽ ảnh gốc lên canvas làm việc
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = w;
  baseCanvas.height = h;
  const baseCtx = baseCanvas.getContext('2d', { willReadFrequently: true });
  baseCtx.drawImage(source, 0, 0, w, h);

  const origImageData = baseCtx.getImageData(0, 0, w, h);
  const orig = origImageData.data;

  // 2. Nếu có bật Mịn da: tạo bản làm mờ nhẹ nhanh để trộn kiểu giữ cạnh (edge-preserving bilateral approximation)
  let blurred = null;
  if (smooth > 0.01) {
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = w;
    blurCanvas.height = h;
    const blurCtx = blurCanvas.getContext('2d', { willReadFrequently: true });
    const radiusPx = Math.max(2, (w / 420) * (2.6 + smooth * 4.4));
    blurCtx.filter = `blur(${radiusPx.toFixed(1)}px)`;
    blurCtx.drawImage(baseCanvas, 0, 0, w, h);
    blurCtx.filter = 'none';
    blurred = blurCtx.getImageData(0, 0, w, h).data;
  }

  // 3. Duyệt từng pixel — CHỈ áp dụng làm mịn / trắng sáng / hồng hào lên vùng da (skinWeight > 0)
  const edgeThreshold = 22 + smooth * 14; // Giữ sắc nét mắt, lông mi, môi, tóc

  for (let i = 0; i < orig.length; i += 4) {
    let r = orig[i];
    let g = orig[i + 1];
    let b = orig[i + 2];

    const skinW = computeSkinWeight(r, g, b);
    if (skinW <= 0) continue;

    // A) Mịn da giữ chi tiết (Edge-preserving skin smoothing)
    if (blurred && smooth > 0.01) {
      const br = blurred[i];
      const bg = blurred[i + 1];
      const bb = blurred[i + 2];

      const origLum = 0.299 * r + 0.587 * g + 0.114 * b;
      const blurLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
      const lumDiff = Math.abs(origLum - blurLum);

      if (lumDiff < edgeThreshold) {
        // Càng mịn ở vùng phẳng (lỗ chân lông/mụn nhỏ), tự động giảm ở rìa cạnh sắc
        const edgeFactor = 1 - lumDiff / edgeThreshold;
        const mix = smooth * 0.82 * skinW * edgeFactor;
        r = r + (br - r) * mix;
        g = g + (bg - g) * mix;
        b = b + (bb - b) * mix;
      }
    }

    // B) Trắng sáng riêng vùng da (Skin Whitening + khử xỉn vàng, bảo vệ highlight không bị bệt trắng)
    if (whiten > 0.01) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Đường cong gamma bảo vệ vùng sáng sẵn, nâng mạnh hơn ở vùng da tối/trung tính
      const liftStrength = whiten * skinW * (1 - lum * 0.68);
      const liftR = liftStrength * 34;
      const liftG = liftStrength * 33;
      const liftB = liftStrength * 40; // Nhích nhẹ kênh B để khử ánh vàng xỉn, ra da trắng trong kiểu Hàn

      r += liftR;
      g += liftG;
      b += liftB;
    }

    // C) Hồng hào riêng vùng da (Rosy Peach Skin Glow — không làm nền bị ám hồng)
    if (rosy > 0.01) {
      const rosyStrength = rosy * skinW;
      r += rosyStrength * 18;
      g -= rosyStrength * 4.5;
      b += rosyStrength * 5.5;
    }

    orig[i] = clamp255(r);
    orig[i + 1] = clamp255(g);
    orig[i + 2] = clamp255(b);
  }

  baseCtx.putImageData(origImageData, 0, 0);

  if (perImageMap.size > 12) {
    const firstKey = perImageMap.keys().next().value;
    perImageMap.delete(firstKey);
  }
  perImageMap.set(fullKey, baseCanvas);

  return baseCanvas;
}
