// Touch-test: kør i browserkonsollen på appen (afspilleren skal være åben på side 1 af et stykke med flere sider).
// Simulerer iPad-berøringer og tjekker om siden skifter.
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();   // luk velkomstguiden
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
  async function reset() { $('btnMenu').click(); await wait(50); $('mList').querySelector('button[data-q]:not(.mark)').click(); await wait(700); }
  async function tap(x, y, dx, dy) {
    var el = document.elementFromPoint(x, y), a = T(el, 1, x, y), b = T(el, 1, x + (dx || 0), y + (dy || 0));
    fire(el, 'touchstart', [a], [a]); await wait(80);
    fire(el, 'touchend', [b], []); await wait(500);
  }
  var res = [];
  // Hvert tryk skal flytte præcis én side frem (fra side 1 til side 2)
  async function check(name, fn) {
    await reset(); var before = info(); await fn(); await wait(200); var after = info();
    // Lodret: side 1 → 2. Vandret opslag: side 1–2 → 3
    var spread = /side 1–2\//.test(before);
    var ok = spread ? /side 3(–4)?\//.test(after) : (/side 1\//.test(before) && /side 2\//.test(after));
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

  // ---- Klaver ----
  var H = window.innerHeight, W = window.innerWidth;
  function pianoOpen() { return /open/.test($('piano').className); }
  async function swipe(x1, y1, x2, y2) {
    var el = document.elementFromPoint(x1, y1), a = T(el, 5, x1, y1), b = T(el, 5, x2, y2);
    fire(el, 'touchstart', [a], [a]); await wait(40);
    fire(el, 'touchmove', [b], [b]); await wait(40);
    fire(el, 'touchend', [b], []); await wait(400);
  }
  await reset();
  var p0 = info();
  await swipe(W / 2, H - 60, W / 2 + 5, H - 260);
  res.push((pianoOpen() && info() === p0 ? 'OK    ' : 'FEJL  ') + 'Stryg op fra bunden åbner klaveret (og bladrer ikke)');
  // Klaveret husker sidste oktav – stil det på C3–C5 til testen
  for (var oc = 0; oc < 5 && !/^C3/.test($('pRange').textContent); oc++) {
    ($('pRange').textContent.charAt(1) > '3' ? $('pOctDown') : $('pOctUp')).click(); await wait(30);
  }
  var a4 = document.querySelector('#pKeys [data-m="69"]');
  if (a4) {
    var r = a4.getBoundingClientRect(), k = T(a4, 8, r.left + r.width / 2, r.bottom - 15);
    fire(a4, 'touchstart', [k], [k]); await wait(50);
    var down = /down/.test(a4.className), txt = $('pNote').textContent;
    fire(a4, 'touchend', [k], []); await wait(50);
    res.push((down && /^A4 · 440 Hz/.test(txt) && !/down/.test(a4.className) ? 'OK    ' : 'FEJL  ') + 'Tryk på tangent spiller A4  [' + txt + ']');
  } else res.push('FEJL  Ingen A4-tangent');
  // Akkord: C4 + E4 + G4 samtidig
  var ks = [60, 64, 67].map(function (m) { return document.querySelector('#pKeys [data-m="' + m + '"]'); });
  var tt = ks.map(function (el, i) { var r = el.getBoundingClientRect(); return T(el, 20 + i, r.left + r.width / 2, r.bottom - 15); });
  ks.forEach(function (el, i) { fire(el, 'touchstart', [tt[i]], tt.slice(0, i + 1)); });
  await wait(50);
  var nd = document.querySelectorAll('#pKeys .down').length;
  ks.forEach(function (el, i) { fire(el, 'touchend', [tt[i]], []); });
  res.push((nd === 3 ? 'OK    ' : 'FEJL  ') + 'Akkord med 3 fingre  [' + nd + ' tangenter nede]');
  // Sort tangent
  var bk = document.querySelector('#pKeys .bk'), br = bk.getBoundingClientRect(), hit = document.elementFromPoint(br.left + br.width / 2, br.top + 10);
  res.push((hit === bk ? 'OK    ' : 'FEJL  ') + 'Sort tangent kan rammes (' + bk.getAttribute('data-m') + ')');
  // Oktav op
  var rng = $('pRange').textContent; $('pOctUp').click(); await wait(50);
  res.push(($('pRange').textContent !== rng ? 'OK    ' : 'FEJL  ') + 'Oktav-skift  [' + rng + ' → ' + $('pRange').textContent + ']');
  $('pOctDown').click();
  // Tryk på noden over klaveret bladrer stadig
  var p1 = info(); await tap(W / 2, H * 0.2);
  res.push((info() !== p1 && pianoOpen() ? 'OK    ' : 'FEJL  ') + 'Tryk på noden over klaveret bladrer (klaver bliver)');
  // Stryg ned på top-bjælken lukker (vent til klaveret er helt gledet op – animationen kan gå langsomt i baggrunden)
  for (var wi = 0; wi < 30 && $('pHead').getBoundingClientRect().top + 30 > H; wi++) await wait(100);
  var hr = $('pHead').getBoundingClientRect();
  await swipe(W / 2, hr.top + 20, W / 2, hr.top + 140);
  res.push((!pianoOpen() ? 'OK    ' : 'FEJL  ') + 'Stryg ned lukker klaveret');
  // Stryg op midt på skærmen = stadig næste side (ikke klaver)
  await reset(); var p2 = info();
  await swipe(W / 2, H * 0.45, W / 2, H * 0.2);
  res.push((!pianoOpen() && info() !== p2 ? 'OK    ' : 'FEJL  ') + 'Stryg op midt på skærmen åbner ikke klaveret');
  // Greb-knappen åbner/lukker
  $('btnPiano').click(); await wait(300); var o1 = pianoOpen();
  $('pClose').click(); await wait(300);
  res.push((o1 && !pianoOpen() ? 'OK    ' : 'FEJL  ') + 'Grebet nederst åbner, ✕ lukker');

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
  await menuTouch('Menu: vælg et stykke', $('mList').querySelector('button[data-q]:not(.mark)'));
  await menuTouch('Menu: „Tilbage til listen"', $('mExit'));
  await menuTouch('Menu: tryk på mørk baggrund', $('menu'));
  $('mClose').click(); await wait(100);
  console.log(res.join('\n'));
  return res;
})();
