// Das Wort wandert beim Scrollen leicht zur Seite, der Rest erscheint beim Hereinscrollen.
(() => {
  const hero = document.querySelector(".hero");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (hero && !still) {
    let warte = false;
    const messen = () => {
      warte = false;
      const p = Math.min(1, Math.max(0, scrollY / hero.offsetHeight));
      hero.style.setProperty("--p", p.toFixed(3));
    };
    addEventListener("scroll", () => { if (!warte) { warte = true; requestAnimationFrame(messen); } }, { passive: true });
    messen();
  }
  const ziele = document.querySelectorAll(".schirm, .drei li, .preiskarte, details, h2");
  ziele.forEach((e) => e.classList.add("rein"));
  if (still || !("IntersectionObserver" in window)) { ziele.forEach((e) => e.classList.add("da")); return; }
  const io = new IntersectionObserver((liste) => {
    for (const l of liste) if (l.isIntersecting) { l.target.classList.add("da"); io.unobserve(l.target); }
  }, { rootMargin: "0px 0px -8% 0px" });
  ziele.forEach((e) => io.observe(e));
})();
