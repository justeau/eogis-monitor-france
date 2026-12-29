// Fixed texts, buttons of the page, keyboard, then the start of everything. This file runs last.

// Shows everything again, from the state.
function render() {
  credits();
  renderSide();
  renderPanel();
  drawMap();
  renderSources();
}
document.documentElement.dataset.theme = state.theme;
applyAccent();
document
  .querySelectorAll('[data-t]')
  .forEach(
    n => (n.textContent = { searchPh: 'Commune, code postal, lieu', sources: 'Sources' }[n.dataset.t]),
  );
const labelButton = (s, k) => {
  const n = $(s);
  n.setAttribute('aria-label', k);
  n.title = k;
};
labelButton('#themeBtn', 'Apparence');
labelButton('#compass', 'Remettre le nord en haut');
labelButton('#toolBtn', 'Mesurer et annoter');
labelButton('[data-z=in]', 'Zoomer');
labelButton('[data-z=out]', 'Dézoomer');
labelButton('[data-z=home]', 'Voir la métropole');
$('#q').placeholder = 'Commune, code postal, département, gare…';
$('#q').setAttribute('aria-label', 'Rechercher');
$('#res').setAttribute('aria-label', 'Résultats');
$('#side').setAttribute('aria-label', 'Thèmes');
$('#srcPop').setAttribute('aria-label', 'Sources');
$('#toolPop').setAttribute('aria-label', 'Mesurer et annoter');
$('#searchBtn').onclick = openSearch;
$('#q').oninput = doSearch;
$('#search').addEventListener('click', e => {
  if (e.target === $('#search')) $('#search').close();
});
$('#q').onkeydown = e => {
  const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (d && results.length) {
    e.preventDefault();
    activeResult = (activeResult + d + results.length) % results.length;
    markActive();
  }
  if (e.key === 'Enter' && results[activeResult]) {
    e.preventDefault();
    $('#search').close();
    results[activeResult]();
  }
};
addEventListener('keydown', e => {
  if (
    ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
    (e.key === '/' && !/INPUT/.test(document.activeElement.tagName))
  ) {
    e.preventDefault();
    openSearch();
  } else if (!$('#search').open && $('#lookPop').hidden && $('#srcPop').hidden && handleToolKey(e))
    e.preventDefault();
  else if (e.key === 'Escape' && !$('#search').open) {
    if (!$('#lookPop').hidden) toggleAppearance(false);
    else if (!$('#srcPop').hidden) toggleSources(false);
    else if (state.place) closePlace();
    else if (state.era != null) {
      stopEra();
      state.era = null;
      renderEra();
      drawMap();
      credits();
    }
  }
});
$('#srcBtn').onclick = () => toggleSources();
$('#themeBtn').onclick = () => toggleAppearance();
addEventListener('pointerdown', e => {
  if (!$('#srcPop').hidden && !e.target.closest('#srcPop,#srcBtn')) toggleSources(false);
  if (!$('#lookPop').hidden && !e.target.closest('#lookPop,#themeBtn')) toggleAppearance(false);
});
$('#zoom').onclick = e => {
  const z = e.target.closest('button')?.dataset.z;
  if (!map || !z) return;
  z === 'in' ? map.zoomIn() : z === 'out' ? map.zoomOut() : fitTo(TERRITORIES[0][1], 10);
};

// ---------- The page starts here ----------
$('#wait').remove();
initTools();
initMap();
if (state.commune != null) state.fitWhenReady = communeCode();
render();
renderEra();
setInterval(() => {
  if (!document.hidden) render();
}, 5 * MIN);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) render();
});
addEventListener('online', () => {
  for (const ms of [1000, 10000])
    setTimeout(() => {
      retryFailed();
      render();
    }, ms);
});
// For the console of the browser, to look inside: eogis.S is the state.
window.eogis = {
  S: state,
  C: communes,
  L: requests,
  IND: INDICATORS,
  LAY: LAYERS,
  DOMAINS: TOPICS,
  openCom: c => openCommune(communeIndex.get(c)),
  setDom: openTopic,
  setEra,
  depVal: departmentValue,
  frVal: franceValue,
};
