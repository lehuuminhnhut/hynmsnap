/**
 * Tạo 4 ảnh mẫu aesthetic trực tiếp bằng Canvas (0 byte tải mạng)
 * giúp người dùng test nhanh Studio Editor hoặc quay demo ngay lập tức mà chưa cần bật cam.
 */
export function createDemoPhotos(count = 4) {
  const scenes = [
    {
      bg: ['#FCE7F3', '#FBCFE8'],
      title: 'POSE 01',
      emoji: '✌️',
      sub: 'Noel vibes ✨',
      accent: '#DB2777',
    },
    {
      bg: ['#FEF3C7', '#FDE68A'],
      title: 'POSE 02',
      emoji: '🫶',
      sub: 'Seoul soft mood',
      accent: '#D97706',
    },
    {
      bg: ['#DBEAFE', '#BFDBFE'],
      title: 'POSE 03',
      emoji: '🧸',
      sub: 'Cute winter day',
      accent: '#2563EB',
    },
    {
      bg: ['#FFE4E6', '#FECDD3'],
      title: 'POSE 04',
      emoji: '🎄',
      sub: 'hynmsnap studio',
      accent: '#E11D48',
    },
    {
      bg: ['#EDE9FE', '#DDD6FE'],
      title: 'POSE 05',
      emoji: '🎀',
      sub: 'Sweet memories',
      accent: '#7C3AED',
    },
    {
      bg: ['#DCFCE7', '#BBF7D0'],
      title: 'POSE 06',
      emoji: '✨',
      sub: 'Besties forever',
      accent: '#15803D',
    },
  ];

  return Array.from({ length: count }, (_, idx) => {
    const scene = scenes[idx % scenes.length];
    const c = document.createElement('canvas');
    c.width = 800;
    c.height = 600;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 800, 600);
    grad.addColorStop(0, scene.bg[0]);
    grad.addColorStop(1, scene.bg[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 600);

    // Soft decorative circles
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(160, 130, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(650, 480, 120, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '136px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    ctx.fillText(scene.emoji, 400, 275);

    ctx.fillStyle = scene.accent;
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText(scene.title, 400, 415);

    ctx.fillStyle = '#44403C';
    ctx.font = '600 24px "Be Vietnam Pro", sans-serif';
    ctx.fillText(scene.sub, 400, 462);

    return c.toDataURL('image/jpeg', 0.92);
  });
}
