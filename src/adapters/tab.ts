/** Tab title and a favicon drawn as a small progress ring in the phase colour. */
export function createTabIndicator(favicon: HTMLLinkElement | null) {
  let lastTitle = '';
  let lastIcon = '';
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const g = canvas.getContext('2d');

  return {
    update(title: string, color: string, progress: number) {
      if (title !== lastTitle) document.title = lastTitle = title;
      const key = `${color}|${Math.round(progress * 24)}`;
      if (!favicon || !g || key === lastIcon) return;
      lastIcon = key;
      g.clearRect(0, 0, 32, 32);
      g.lineWidth = 5;
      g.strokeStyle = 'rgba(128,128,136,.35)';
      g.beginPath();
      g.arc(16, 16, 12, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = color;
      g.beginPath();
      g.arc(16, 16, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(progress, 0.02));
      g.stroke();
      g.fillStyle = color;
      g.beginPath();
      g.arc(16, 16, 6, 0, Math.PI * 2);
      g.fill();
      favicon.href = canvas.toDataURL();
    },
  };
}
