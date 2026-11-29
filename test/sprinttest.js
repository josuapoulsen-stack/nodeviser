// Sprint: bogmærker, 🎯 sluttone-tjek, mappevalg uden sti, backup (del 1). Kør på forsiden med de 3 testnoder i køen.
// Gendannelsen tjekkes bagefter med sprinttest-restore (efter genstart).
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
  window.confirm = function () { return true; };
  var info = function () { return $('pageInfo').textContent; };

  // ---- Bogmærker ----
  document.querySelector('#list .row .name').click(); await wait(1300);   // Bach (3 sider)
  $('btnNext').click(); await wait(500);                                    // side 3 (vandret: opslag 1–2 → 3)
  var pageNow = +(/side (\d+)/.exec(info()) || [0, 0])[1];
  window.prompt = function () { return 'Coda'; };
  $('btnMenu').click(); await wait(80);
  var add = document.querySelector('#mList [data-addmark]');
  ok(add && /side 3/.test(add.textContent), 'Menuen tilbyder „＋ Bogmærke på side 3"', add ? add.textContent : '-');
  add.click(); await wait(200);
  var mk = document.querySelector('#mList .mark[data-p]');
  ok(mk && /Coda/.test(mk.textContent) && /side 3/.test(mk.textContent), 'Bogmærket vises under sangen i menuen', mk ? mk.textContent : '-');
  $('mList').querySelector('button[data-q="0"]:not(.mark)').click(); await wait(600);   // til side 1
  ok(/side 1/.test(info()), 'Tilbage på side 1', info());
  $('btnMenu').click(); await wait(80); document.querySelector('#mList .mark[data-p]').click(); await wait(600);
  ok(/side 3/.test(info()), 'Tryk på bogmærket → hopper til side 3', info());

  // ---- 🎯 Sluttone-tjek (simuleret kor i mikrofonen) ----
  var q0 = JSON.parse(localStorage.getItem('nodeviser.queue'))[0].id;
  var genCtx = new AudioContext(), osc = genCtx.createOscillator(), dest = genCtx.createMediaStreamDestination();
  osc.type = 'sawtooth'; osc.connect(dest); osc.start();
  navigator.mediaDevices.getUserMedia = function () { return Promise.resolve(dest.stream); };
  function hz(midi, cents) { return 440 * Math.pow(2, (midi - 69 + cents / 100) / 12); }
  async function sing(f) { osc.frequency.setValueAtTime(f, genCtx.currentTime); await wait(1500); return $('pNote').textContent; }
  $('btnPiano').click(); await wait(400);
  $('pDrift').click(); await wait(300);
  ok(/Sæt starttone/.test($('toast').textContent) && !/on/.test($('pDrift').className), 'Uden start-/sluttone: beder om at sætte en', $('toast').textContent);
  $('pClose').click();
  // Sæt starttone C-E-G (sluttone = C som standard)
  var meta = JSON.parse(localStorage.getItem('nodeviser.meta') || '{}');
  // (via appen: hold ♪ → vælg C4 E4 G4 → Gem)
  var b = $('btnTone'), r = b.getBoundingClientRect(), t = new Touch({ identifier: 3, target: b, clientX: r.left + 10, clientY: r.top + 10 });
  b.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t], changedTouches: [t] })); await wait(700);
  b.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [t] })); await wait(300);
  for (var m of [60, 64, 67]) {
    var k = document.querySelector('#pKeys [data-m="' + m + '"]'), kr = k.getBoundingClientRect(), kt = new Touch({ identifier: 4, target: k, clientX: kr.left + 5, clientY: kr.bottom - 10 });
    k.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [kt], changedTouches: [kt] })); await wait(40);
    k.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], changedTouches: [kt] })); await wait(60);
  }
  $('pSave').click(); await wait(300);
  $('btnPiano').click(); await wait(400);
  $('pDrift').click(); await wait(500);
  ok(/on/.test($('pDrift').className) && /on/.test($('pMic').className), '🎯 tænder mikrofonen med sluttone C');
  var t1 = await sing(hz(60, -25));
  ok(/C: Faldet 2\d ¢/.test(t1) && /off|ok/.test($('pNote').className), 'Koret synger C 25 ¢ for lavt → „Faldet ~25 ¢"', t1);
  var t2 = await sing(hz(48, 3));
  ok(/C: Ren ✓/.test(t2) && /good/.test($('pNote').className), 'C i en anden oktav, næsten ren → „Ren ✓"', t2);
  var t3 = await sing(hz(72, 40));
  ok(/C: Steget 3\d ¢|C: Steget 4\d ¢/.test(t3), 'For højt → „Steget"', t3);
  var t4 = await sing(hz(64, 0));
  ok(/Syng\/hold sluttonen C/.test(t4), 'Synger E (ikke sluttonen) → beder om sluttonen', t4);
  osc.stop(); $('pDrift').click(); $('pClose').click(); await wait(200);
  $('mExit').click(); await wait(400);
  // Sluttone sat eksplicit til D i ⚙
  document.querySelector('#list .row [data-act="piece"]').click(); await wait(150);
  ok(/Coda/.test($('pdMarks').textContent), '⚙ viser bogmærket', $('pdMarks').textContent);
  $('pdEnd').value = '2'; $('pdSave').click(); await wait(200);
  var mm = JSON.parse(localStorage.getItem('nodeviser.meta'))[q0];
  ok(mm.endPc === 2 && mm.marks && mm.marks.length === 1, 'Sluttone D og bogmærke gemt', JSON.stringify({ endPc: mm.endPc, marks: mm.marks }));
  ok(/🔖 1/.test(document.querySelector('#list .row .name small').textContent), 'Listen viser 🔖 1');

  // ---- Mappevalg: filer uden mappenavn i stien (som iPad'en kan finde på) ----
  var pdfBlob = await fetch('test/' + encodeURIComponent('Bach - Air.pdf')).then(function (x) { return x.blob(); });
  var dt = new DataTransfer();
  var f1 = new File([pdfBlob], 'Rod-node.pdf'); Object.defineProperty(f1, 'webkitRelativePath', { value: '' });
  var f2 = new File([pdfBlob], 'Under-node.pdf'); Object.defineProperty(f2, 'webkitRelativePath', { value: '/Undermappe/Under-node.pdf' });
  var f3 = new File(['x'], 'noter.txt'); Object.defineProperty(f3, 'webkitRelativePath', { value: '' });
  dt.items.add(f1); dt.items.add(f2); dt.items.add(f3);
  $('dirInput').files = dt.files; $('dirInput').dispatchEvent(new Event('change')); await wait(900);
  var grps = Array.prototype.map.call(document.querySelectorAll('#impTree .gname'), function (g) { return g.value; });
  var fl = Array.prototype.map.call(document.querySelectorAll('#impTree .impfile'), function (l) { return l.textContent.trim(); });
  ok($('imp').className === '' && fl.length === 2 && fl.some(function (x) { return /Rod-node/.test(x); }), 'Filer direkte i den valgte mappe kommer med', grps.join(', ') + ' · ' + fl.join(', '));
  ok(/fandt 2 PDF'er og 0 MIDI.*1 andre filer sprunget over/.test($('status').textContent), 'Status fortæller hvad der blev fundet', $('status').textContent);
  $('impCancel').click();
  var dt0 = new DataTransfer();
  $('dirInput').files = dt0.files; $('dirInput').dispatchEvent(new Event('change')); await wait(200);
  ok(/tom|ingen filer/.test($('status').textContent), 'Tom mappe → forklaring', $('status').textContent);

  // ---- Backup (del 1): lav backup og fang filen ----
  document.querySelector('#tabs [data-tab="settings"]').click();
  var captured = null, origURL = URL.createObjectURL;
  URL.createObjectURL = function (b) { if (b && /backup/.test(b.name || '')) captured = b; return origURL.call(URL, b); };
  var origShare = navigator.canShare; navigator.canShare = function () { return false; };
  $('bkMake').click();
  for (var i = 0; i < 50 && !/Backup klar/.test($('bkInfo').textContent); i++) await wait(200);
  ok(/Backup klar: 3 noder/.test($('bkInfo').textContent), 'Backup pakket', $('bkInfo').textContent);
  $('bkSave').click(); await wait(300);
  ok(captured && /^FreeScore-backup-\d{4}-\d\d-\d\d\.zip$/.test(captured.name), 'Backup-fil klar til at gemme', captured ? captured.name + ' · ' + Math.round(captured.size / 1024) + ' kB' : '-');
  URL.createObjectURL = origURL; navigator.canShare = origShare;
  window.__bk = captured;
  window.__expect = { queue: localStorage.getItem('nodeviser.queue'), meta: JSON.parse(localStorage.getItem('nodeviser.meta'))[q0] };
  return res;
})();
