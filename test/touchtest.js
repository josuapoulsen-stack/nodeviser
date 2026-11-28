// Touch-test: kør i browserkonsollen på appen (afspilleren skal være åben på side 1 af et stykke med flere sider).
// Simulerer iPad-berøringer og tjekker om siden skifter.
(async function () {
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var info = function () { return $('pageInfo').textContent; };
  var player = $('player');
  function T(target, id, x, y) { return new Touch({ identifier: id, target: target, clientX: x, clientY: y }); }
  function fire(target, type, changed, all) {
    target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: changed }));
  }
  // Som på iPad: berøringen går til det element der faktisk ligger under fingeren
  function surface() { return document.elementFromPoint(500, 400); }
  // Gå til side 1 af første stykke via menuen
  async function reset() { $('btnMenu').click(); await wait(50); $('mList').querySelector('button').click(); await wait(700); }
  async function tap(x, y, dx, dy) {
    var el = surface(), a = T(el, 1, x, y), b = T(el, 1, x + (dx || 0), y + (dy || 0));
    fire(el, 'touchstart', [a], [a]); await wait(80);
    fire(el, 'touchend', [b], []); await wait(500);
  }
  var res = [];
  // Hvert tryk skal flytte præcis én side frem (fra side 1 til side 2)
  async function check(name, fn) {
    await reset(); var before = info(); await fn(); await wait(200); var after = info();
    var ok = /side 1\//.test(before) && /side 2\//.test(after);
    res.push((ok ? 'OK    ' : 'FEJL  ') + name + '  [' + before.replace(/^.*side /, 'side ') + ' → ' + after.replace(/^.*side /, 'side ') + ']');
  }

  await check('Almindeligt tryk', function () { return tap(500, 400); });
  await check('Tryk hvor fingeren glider 35 px nedad', function () { return tap(500, 400, 0, 35); });
  await check('Tryk hvor fingeren glider 40 px til siden', function () { return tap(500, 400, 40, 0); });
  await check('Tryk mens en anden finger/håndflade hviler på skærmen', async function () {
    var el = surface(), palm = T(el, 7, 950, 700), f = T(el, 1, 500, 400);
    fire(el, 'touchstart', [palm], [palm]); await wait(50);
    fire(el, 'touchstart', [f], [palm, f]); await wait(80);
    fire(el, 'touchend', [f], [palm]); await wait(500);
    fire(el, 'touchend', [palm], []);
  });
  await check('Tryk lige mens siden bliver tegnet om (fx efter at have drejet iPad)', async function () {
    var el = surface(), a = T(el, 1, 500, 400);
    fire(el, 'touchstart', [a], [a]);
    $('stage').style.right = '2px';                                 // ny størrelse => nyt lærred under fingeren
    window.dispatchEvent(new Event('resize')); await wait(1200);
    if (el.tagName === 'CANVAS' && el.parentNode) res.push('(advarsel: lærredet blev ikke udskiftet i testen)');
    // Safari sender touchend til det element fingeren startede på – også hvis det er fjernet fra siden
    fire(el, 'touchend', [a], []); await wait(500);
    $('stage').style.right = '';
    window.dispatchEvent(new Event('resize')); await wait(800);
  });
  await check('Tryk efter et afbrudt tryk (touchcancel, fx systemgestus)', async function () {
    var el = surface(), a = T(el, 1, 500, 400);
    fire(el, 'touchstart', [a], [a]); fire(el, 'touchcancel', [a], []); await wait(100);
    await tap(500, 400);
  });
  await check('Stryg til venstre = næste', function () { return tap(700, 400, -120, 5); });

  // Menuen: på iPad kommer der kun et "click" efter touchend, hvis touchend IKKE er blokeret (preventDefault)
  async function menuTouch(name, el) {
    var a = T(el, 3, 10, 10);
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [a], targetTouches: [a], changedTouches: [a] }));
    var ok = el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [a] }));
    res.push((ok ? 'OK    ' : 'FEJL  ') + name + (ok ? '' : '  [trykket blokeres – knappen reagerer ikke på iPad]'));
  }
  await reset();
  $('btnMenu').click(); await wait(100);
  await menuTouch('Menu: „Fortsæt spillet"', $('mClose'));
  await menuTouch('Menu: vælg et stykke', $('mList').querySelector('button'));
  await menuTouch('Menu: „Tilbage til listen"', $('mExit'));
  await menuTouch('Menu: tryk på mørk baggrund', $('menu'));
  $('mClose').click(); await wait(100);
  console.log(res.join('\n'));
  return res;
})();
