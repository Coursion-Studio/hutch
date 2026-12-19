(() => {
  const show = (intro) => {
    document.querySelectorAll('[data-promo-price]').forEach((el) => { el.textContent = intro.price; });
    document.documentElement.classList.add('promo-on');
  };
  fetch('promo.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((p) => {
      const intro = p && p.v === 1 && p.intro;
      if (intro && intro.active === true && typeof intro.price === 'string') show(intro);
    })
    .catch(() => {});
})();
