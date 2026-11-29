// Test af starttone, noter, mørk tilstand, metronom, tonesporing, tegning og skærmlås.
// Kør i konsollen på bibliotekssiden (lokal server) med mindst ét stykke på 3 sider først i køen.
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();   // luk velkomstguiden
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
  function T(target, id, x, y) { return new Touch({ identifier: id, target: target, clientX: x, clientY: y }); }
  function fire(el, type, ch, all) { return el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: all, targetTouches: all, changedTouches: ch })); }
  async function touchEl(el, holdMs) {
    var r = el.getBoundingClientRect(), t = T(el, 31, r.left + r.width / 2, r.bottom - 12);
    fire(el, 'touchstart', [t], [t]); await wait(holdMs || 60); fire(el, 'touchend', [t], []); await wait(120);
  }
  function key(m) { return document.querySelector('#pKeys [data-m="' + m + '"]'); }
  function meta() { var q = JSON.parse(localStorage.getItem('nodeviser.queue'))[0]; return (JSON.parse(localStorage.getItem('nodeviser.meta') || '{}'))[q.id] || {}; }
  window.confirm = function () { return true; };

  // Start rent for stykke 1
  var q0 = JSON.parse(localStorage.getItem('nodeviser.queue'))[0];
  var mAll = JSON.parse(localStorage.getItem('nodeviser.meta') || '{}'); delete mAll[q0.id]; localStorage.setItem('nodeviser.meta', JSON.stringify(mAll));
  ok($('optWake').checked && $('optTone').checked && !$('optMetro').checked, 'Standard-indstillinger (skærm tændt, starttone til, metronom fra)');
  // Siden er indlæst før meta blev ryddet – genindlæs ikke; start afspilleren
  $('btnStart').click(); await wait(1500);
  ok(getComputedStyle($('btnTone')).display !== 'none' && getComputedStyle($('btnMetro')).display === 'none', 'Starttone-knap vises, metronom-knap skjult');

  // ---- 1. STARTTONE ----
  await touchEl($('btnTone'));
  ok(/open/.test($('piano').className) && $('pSave').className.indexOf('hidden') < 0, 'Tryk på tom starttone-knap åbner tonevælgeren');
  for (var m of [60, 64, 67]) await touchEl(key(m));
  ok(document.querySelectorAll('#pKeys .sel').length === 3 && /C4 E4 G4/.test($('pNote').textContent), 'Vælg C-E-G på klaveret', $('pNote').textContent);
  await touchEl(key(64));
  ok(document.querySelectorAll('#pKeys .sel').length === 2, 'Tryk igen fravælger en tone');
  await touchEl(key(64));
  await touchEl($('pMode'));
  ok($('pMode').textContent === 'Akkord', 'Skift „spil som"', $('pMode').textContent);
  await touchEl($('pSave')); await wait(200);
  ok(JSON.stringify(meta().start) === '[60,64,67]' && meta().startMode === 'chord' && !/open/.test($('piano').className), 'Gem starttone', JSON.stringify(meta()));
  ok($('toneLabel').textContent === 'C E G', 'Knappen viser tonerne', $('toneLabel').textContent);
  // Lyd: lyt på udgangen
  var comp = null, origC = AudioContext.prototype.createDynamicsCompressor;
  await touchEl($('btnTone')); await wait(150);
  ok(/playing/.test($('btnTone').className), 'Tryk spiller starttonen (knappen lyser)');
  await wait(3000);
  ok(!/playing/.test($('btnTone').className), 'Knappen slukker når tonen er spillet');
  // hold = rediger (knappen fyldes med guld undervejs)
  var tb0 = $('btnTone'), rb = tb0.getBoundingClientRect(), th = T(tb0, 33, rb.left + 20, rb.top + 20);
  fire(tb0, 'touchstart', [th], [th]); await wait(300);
  ok(/holding/.test(tb0.className) && !/open/.test($('piano').className), 'Mens man holder, fyldes knappen (redigering ikke åbnet endnu)');
  await wait(400); fire(tb0, 'touchend', [th], []); await wait(150);
  ok(!/holding/.test(tb0.className), 'Hold-effekten forsvinder igen');
  ok(/open/.test($('piano').className) && document.querySelectorAll('#pKeys .sel').length === 3, 'Hold på knappen åbner vælgeren med de gemte toner');
  $('pClose').click(); await wait(200);
  ok($('pSave').className.indexOf('hidden') >= 0 && JSON.stringify(meta().start) === '[60,64,67]', 'Luk uden at gemme beholder tonerne');

  // ---- 2. MENU + NOTE + STYKKE-INDSTILLINGER (⚙ i listen på forsiden) ----
  $('btnMenu').click(); await wait(50);
  var menuBtns = Array.prototype.map.call(document.querySelectorAll('#menu .panel > button.mbtn'), function (b) { return b.textContent; });
  ok(menuBtns.join('|') === '← Tilbage til start' && $('mList').querySelectorAll('button[data-q]:not(.mark)').length >= 2, 'Menuen har kun sangene + „Tilbage til start"', menuBtns.join(' | '));
  $('mExit').click(); await wait(300);
  ok(/♪ C E G/.test(document.querySelector('#list .row .name small').textContent), 'Listen viser stykkets starttone (♪ C E G)', document.querySelector('#list .row .name small').textContent);
  document.querySelector('#list .row [data-act="piece"]').click(); await wait(100);
  ok($('pieceDlg').className === '' && $('pdTone').textContent === 'C4 E4 G4' && $('pdPickTone').style.display === 'none', '⚙ åbner stykke-indstillinger med starttonen', $('pdTone').textContent);
  $('pdNote').value = 'Solo: Maria\nLangsom intro'; $('pdTempo').value = '72'; $('pdBeats').value = '3';
  $('pdSave').click(); await wait(200);
  ok(meta().note === 'Solo: Maria\nLangsom intro' && meta().tempo === 72 && meta().beats === 3, 'Note og tempo gemt');
  ok(/📝/.test(document.querySelector('#list .row .name small').textContent) && /♩ 72/.test(document.querySelector('#list .row .name small').textContent), 'Listen viser 📝 og ♩ 72');
  document.querySelector('#list .row .name').click(); await wait(1300);
  ok($('noteCard').className === 'ctl' && /Solo: Maria/.test($('noteCard').textContent), 'Noten vises, når stykket starter');
  var pi = $('pageInfo').textContent;
  await touchEl($('noteCard'));
  ok(/hidden/.test($('noteCard').className) && $('pageInfo').textContent === pi, 'Tryk på noten lukker den (og bladrer ikke)');
  $('btnMenu').click(); await wait(50); $('mList').querySelectorAll('button[data-q]:not(.mark)')[1].click(); await wait(1500);
  $('btnMenu').click(); await wait(50); $('mList').querySelectorAll('button[data-q]:not(.mark)')[0].click(); await wait(1500);
  ok($('noteCard').className === 'ctl', 'Noten vises igen, når man kommer tilbage til stykket');
  $('btnNext').click(); await wait(600);
  ok($('noteCard').className === 'ctl', 'Bladring inden for samme stykke viser ikke noten igen (den bliver stående)');

  // ---- 3. MØRK SCENETILSTAND ----
  $('optDark').click(); await wait(200);   // indstillingen på forsiden (virker også mens noderne er åbne)
  var cv = document.querySelector('#stage canvas.page');
  ok(/dark/.test($('player').className) && /invert/.test(getComputedStyle(cv).filter), 'Mørk tilstand vender farverne', getComputedStyle(cv).filter);
  $('optDark').click(); await wait(100);
  ok(!/dark/.test($('player').className), 'Mørk tilstand slået fra igen');

  // ---- 4. METRONOM ----
  $('mExit').click(); await wait(200);
  $('optMetro').click(); await wait(50);
  $('btnMenu').click(); await wait(50); $('mList').querySelector('button[data-q]:not(.mark)').click();
  $('mExit').click(); await wait(100); $('btnStart').click(); await wait(1200);
  ok(getComputedStyle($('btnMetro')).display !== 'none', 'Metronom-knap vises når den er slået til');
  await touchEl($('btnMetro')); await wait(300);
  ok(/open/.test($('metro').className) && $('mtBpm').textContent === '72' && $('mtDots').children.length === 3, 'Metronomen glider op med stykkets tempo 72 i 3/4', $('mtBpm').textContent + ' · ' + $('mtDots').children.length + ' slag');
  await touchEl(document.querySelector('#mtBody [data-d="5"]'));
  ok($('mtBpm').textContent === '77', '+5', $('mtBpm').textContent);
  await touchEl($('mtStart')); await wait(1300);
  var lit = document.querySelectorAll('#mtDots i.on').length;
  ok(/run/.test($('mtStart').className) && lit === 1, 'Metronomen kører og slagene blinker', lit + ' lyser');
  await touchEl($('mtStart'));
  ok(!/run/.test($('mtStart').className), 'Stop');
  // Lukket panel: metronomen spiller videre, indtil man trykker Stop
  await touchEl($('mtStart')); await wait(300);
  await touchEl($('mtClose')); await wait(500);
  ok(!/open/.test($('metro').className) && /run/.test($('btnMetro').className), 'Panel lukket: metronomen spiller videre (♩ lyser)');
  var beats = 0, mo = new MutationObserver(function () { if (/beat/.test($('btnMetro').className)) beats++; });
  mo.observe($('btnMetro'), { attributes: true }); await wait(1600); mo.disconnect();
  ok(beats >= 1, '♩-knappen blinker i takt mens panelet er lukket', beats + ' blink');
  var pageA = $('pageInfo').textContent; $('btnNext').click(); await wait(600);
  ok(/run/.test($('btnMetro').className), 'Bladring stopper ikke metronomen');
  $('btnPrev').click(); await wait(600);
  await touchEl($('btnMetro')); await wait(300);
  ok(/open/.test($('metro').className) && /Stop/.test($('mtStart').textContent), 'Tryk ♩ åbner panelet igen – den kører stadig');
  await touchEl($('mtStart'));
  ok(!/run/.test($('btnMetro').className) && /Start/.test($('mtStart').textContent), 'Stop stopper den (♩ slukker)');
  // Tap tempo: 4 tryk med 500 ms = 120 BPM
  for (var i = 0; i < 4; i++) { await touchEl($('mtTap'), 20); await wait(500 - 140); }
  var tb = +$('mtBpm').textContent;
  ok(tb > 105 && tb < 135, 'Tap-tempo ≈ 120', tb);
  await touchEl($('mtSaveTempo'));
  ok(meta().tempo === tb, 'Gem tempo til stykket', meta().tempo);
  $('btnPiano').click(); await wait(300);
  ok(/open/.test($('piano').className) && !/open/.test($('metro').className), 'Klaveret lukker metronomen (kun ét panel ad gangen)');

  // ---- 5. TONESPORING (simuleret mikrofon) ----
  var genCtx = new AudioContext(), osc = genCtx.createOscillator(), dest = genCtx.createMediaStreamDestination();
  osc.type = 'sawtooth'; osc.connect(dest); osc.start();
  navigator.mediaDevices.getUserMedia = function () { return Promise.resolve(dest.stream); };
  async function sing(f) { osc.frequency.setValueAtTime(f, genCtx.currentTime); await wait(900); return $('pNote').textContent; }
  await touchEl($('pMic')); await wait(400);
  ok(/on/.test($('pMic').className), 'Mikrofon-knappen tændt');
  var txt = await sing(440);
  ok(/A4/.test(txt) && key(69) && /sing/.test(key(69).className) && /good/.test($('pNote').className), 'Synger 440 Hz → A4, grøn, tangenten lyser', txt);
  txt = await sing(452);
  ok(/A4/.test(txt) && /\+4\d ¢|\+3\d ¢/.test(txt) && /off|ok/.test($('pNote').className), 'Synger 452 Hz → A4 ca. +47 ¢ (for højt)', txt);
  txt = await sing(196);
  ok(/G3/.test(txt) && /sing/.test(key(55).className), 'Synger 196 Hz → G3', txt);
  txt = await sing(110);
  ok(/A2/.test(txt) && key(45) && /sing/.test(key(45).className), 'Bas 110 Hz → A2, klaveret skifter oktav', txt + ' · ' + $('pRange').textContent);
  txt = await sing(880);
  ok(/A5/.test(txt) && key(81) && /sing/.test(key(81).className), 'Sopran 880 Hz → A5', txt + ' · ' + $('pRange').textContent);
  osc.stop(); await wait(900);
  ok(/Syng en tone/.test($('pNote').textContent) && !document.querySelector('#pKeys .sing'), 'Stilhed → „Syng en tone …"');
  $('pClose').click(); await wait(200);
  ok(!/on/.test($('pMic').className), 'Lukning af klaveret slukker mikrofonen');

  // ---- 6. TEGNING ----
  $('btnDraw').click(); await wait(300);
  ok(/drawing/.test($('player').className) && $('drawBar').className === 'ctl', 'Tegnetilstand med værktøjslinje');
  var pg = document.querySelector('#stage .pg'), r = pg.getBoundingClientRect(), key0 = pg.getAttribute('data-key');
  function pe(type, x, y, kind) { $('drawLayer').dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: kind === 'pen' ? 9 : 8, pointerType: kind || 'touch', clientX: x, clientY: y, isPrimary: true })); }
  async function stroke(x1, y1, x2, y2, kind) {
    pe('pointerdown', x1, y1, kind);
    for (var s = 1; s <= 10; s++) { pe('pointermove', x1 + (x2 - x1) * s / 10, y1 + (y2 - y1) * s / 10, kind); }
    pe('pointerup', x2, y2, kind); await wait(250);
  }
  function inkPixels() {
    var o = document.querySelector('#stage .pg canvas.ann'), d = o.getContext('2d').getImageData(0, 0, o.width, o.height).data, n = 0;
    for (var i = 3; i < d.length; i += 16) if (d[i] > 0) n++; return n;
  }
  function stored(k) { return new Promise(function (res) { var o = indexedDB.open('nodeviser'); o.onsuccess = function () { var g = o.result.transaction('ann').objectStore('ann').get(k); g.onsuccess = function () { res(g.result || []); }; }; }); }
  var pageBefore = $('pageInfo').textContent;
  await stroke(r.left + r.width * 0.2, r.top + r.height * 0.3, r.left + r.width * 0.7, r.top + r.height * 0.35);
  var px = inkPixels(), st = await stored(key0);
  ok(px > 20 && st.length === 1 && st[0].c === '#d32f2f', 'Streg tegnes og gemmes (rød)', px + ' px, ' + st.length + ' streg');
  ok($('pageInfo').textContent === pageBefore, 'Tegning bladrer ikke');
  await touchEl(document.querySelector('#drawBar [data-tool="hl"]'));
  await stroke(r.left + r.width * 0.2, r.top + r.height * 0.5, r.left + r.width * 0.8, r.top + r.height * 0.5);
  st = await stored(key0);
  ok(st.length === 2 && st[1].t === 'hl', 'Overstregning (gul)');
  await touchEl($('dUndo')); await wait(150);
  st = await stored(key0);
  ok(st.length === 1, 'Fortryd fjerner sidste streg');
  await touchEl(document.querySelector('#drawBar [data-tool="erase"]'));
  await stroke(r.left + r.width * 0.45, r.top + r.height * 0.25, r.left + r.width * 0.45, r.top + r.height * 0.4);
  st = await stored(key0);
  ok(st.length === 0, 'Viskelæder sletter stregen');
  await touchEl($('dUndo')); await wait(150);
  st = await stored(key0);
  ok(st.length === 1, 'Fortryd bringer den slettede streg tilbage');
  // Apple Pencil: efter blyant tegner fingeren ikke
  await touchEl(document.querySelector('#drawBar [data-tool="pen"][data-color="#1e5bd8"]'));
  await stroke(r.left + r.width * 0.2, r.top + r.height * 0.6, r.left + r.width * 0.6, r.top + r.height * 0.6, 'pen');
  await stroke(r.left + r.width * 0.2, r.top + r.height * 0.7, r.left + r.width * 0.6, r.top + r.height * 0.7, 'touch');
  st = await stored(key0);
  ok(st.length === 2 && st[1].c === '#1e5bd8', 'Med Apple Pencil: blyant tegner, hånden ignoreres', st.length + ' streger');
  // Pil virker stadig i tegnetilstand
  $('btnNext').click(); await wait(600);
  ok($('pageInfo').textContent !== pageBefore, 'Pilene bladrer i tegnetilstand');
  $('btnPrev').click(); await wait(600);
  ok(inkPixels() > 20, 'Tegningen er der stadig efter bladring frem og tilbage');
  await touchEl($('dDone')); await wait(200);
  ok(!/drawing/.test($('player').className), 'Færdig afslutter tegnetilstand');
  var before2 = $('pageInfo').textContent, el = document.elementFromPoint(innerWidth / 2, innerHeight * 0.4), t2 = T(el, 41, innerWidth / 2, innerHeight * 0.4);
  fire(el, 'touchstart', [t2], [t2]); await wait(50); fire(el, 'touchend', [t2], []); await wait(600);
  ok($('pageInfo').textContent !== before2, 'Tryk bladrer igen efter tegning');
  $('btnPrev').click(); await wait(500);

  // ---- 7. SKÆRMLÅS ----
  var v = document.querySelector('video[title="Holder skærmen tændt"]');
  ok(v && !v.paused, 'Skærm holdes tændt (lydløs video kører)', v ? (v.paused ? 'pause' : 'kører') : 'ingen video');
  $('mExit').click(); await wait(300);
  ok(v && v.paused, 'Slås fra når man forlader noderne');
  $('optWake').click(); await wait(50); $('btnStart').click(); await wait(1000);
  ok(v.paused, 'Fravalgt: skærmen holdes ikke tændt');
  $('mExit').click(); $('optWake').click(); $('optMetro').click();
  return res;
})();
