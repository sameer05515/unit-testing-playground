(() => {
  const canvas = document.getElementById("fireworks");
  const ctx = canvas.getContext("2d");
  let width, height, particles = [];
  const colors = ["#f6d58a", "#ff8eb5", "#9edcff", "#c7a6ff", "#ffffff"];
  function resize() {
    width = canvas.width = window.innerWidth * devicePixelRatio;
    height = canvas.height = window.innerHeight * devicePixelRatio;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  }
  function burst(x, y) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 55; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        life: 55 + Math.random() * 25, age: 0, color, size: 1 + Math.random() * 2 });
    }
  }
  function animate() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    particles = particles.filter(p => p.age < p.life);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.025; p.age++;
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(animate);
  }
  resize();
  window.addEventListener("resize", resize);
  setInterval(() => burst(50 + Math.random() * (window.innerWidth - 100), 70 + Math.random() * window.innerHeight * .45), 1250);
  setTimeout(() => burst(window.innerWidth * .5, window.innerHeight * .25), 300);
  animate();
})();