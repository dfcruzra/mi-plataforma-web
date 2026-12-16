let frame;
export function waves(canvas) {
  cancelAnimationFrame(frame);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let mouse = 0,
    target = 0;
  canvas.parentElement.onpointermove = (e) =>
    (target = e.clientY / innerHeight - 0.5);
  function draw(time) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    mouse += (target - mouse) * 0.045;
    const phase = time / 4200;
    for (let j = 0; j < 24; j++) {
      ctx.beginPath();
      for (let x = 0; x < w + 10; x += 8) {
        const y =
          h * 0.67 +
          Math.cos((x / w) * 6 + phase + j * 0.045) * 54 +
          Math.sin((x / w) * 10 + mouse * 2 + j * 0.04) * 36 +
          j * 3;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "rgba(67,216,198,.046)";
      ctx.stroke();
    }
    for (let i = 0; i < 100; i++) {
      const x = (((i * 137.36) % 101) / 101) * w,
        y =
          (((i * 53.71) % 97) / 97) * h + 12 * Math.cos(phase + i) + mouse * 18;
      ctx.fillStyle = `rgba(154,244,224,${0.3 + 0.23 * Math.sin(i + phase)})`;
      ctx.fillRect(x, y, i % 7 ? 1 : 2, i % 7 ? 1 : 2);
    }
    if (!reduce) frame = requestAnimationFrame(draw);
  }
  draw(0);
}
