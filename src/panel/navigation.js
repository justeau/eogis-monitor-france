// Moving around: to a commune, a department, a place, a topic, and back.

function openCommune(i, go = true) {
  state.commune = i;
  state.tab = 'com';
  state.place = null;
  state.showAll = 0;
  state.recent = [communes.c[i], ...state.recent.filter(c => c !== communes.c[i])].slice(0, 8);
  savePrefs();
  if (go) {
    if (GET.outline(communes.c[i]).v) state.fitWhenReady = communes.c[i];
    else {
      state.fitWhenReady = communes.c[i];
      flyTo(communes.x[i], communes.y[i], 11);
    }
  }
  render();
  $('.body').scrollTop = 0;
}
function closeCommune() {
  state.commune = null;
  state.tab = 'fr';
  state.place = null;
  state.showAll = 0;
  savePrefs();
  render();
}
function goToDepartment(d) {
  const box = DEPARTMENTS[d].box,
    camera = map?.cameraForBounds(
      [
        [box[0], box[1]],
        [box[2], box[3]],
      ],
      { padding: 20 },
    );
  if (camera)
    flyTo(camera.center.lng, camera.center.lat, Math.min(10, Math.max(COMMUNE_ZOOM + 0.05, camera.zoom)));
}
function openPlace(p, go = true) {
  if (!p) return;
  state.place = p;
  if (go && map) flyTo(p.x, p.y, Math.max(map.getZoom(), 12));
  renderPanel();
  drawMap();
}
function closePlace() {
  state.place = null;
  renderPanel();
  drawMap();
}
function openTopic(d) {
  state.topic = d;
  state.place = null;
  state.showAll = 0;
  savePrefs();
  render();
  $('.body').scrollTop = 0;
}
function showIndicator(k) {
  for (const o in state.layers[state.topic]) if (LAYERS[o].ind) state.layers[state.topic][o] = 0;
  state.layers[state.topic][k] = 1;
  savePrefs();
  render();
  if (map?.getZoom() > 11) map.easeTo({ zoom: 9.5, duration: reducedMotion() ? 0 : 900 });
}
function toggleLayer(k) {
  state.layers[state.topic][k] = shows(k) ? 0 : 1;
  if (shows(k) && LAYERS[k].ind)
    for (const o in state.layers[state.topic]) if (o !== k && LAYERS[o].ind) state.layers[state.topic][o] = 0;
  savePrefs();
  if (k === 'shop' && shows(k) && state.commune != null && !requests['sho' + communeCode()])
    return loadShops(state.commune);
  render();
}
