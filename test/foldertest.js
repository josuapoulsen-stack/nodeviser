// Mappe/zip-test. Kør i konsollen på bibliotekssiden (lokal server).
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();   // luk velkomstguiden
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  window.confirm = function () { return true; };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra ? '  [' + extra + ']' : '')); }
  async function pick(names) {
    var dt = new DataTransfer();
    for (var n of names) {
      var b = await fetch('test/' + encodeURIComponent(n)).then(function (r) { return r.blob(); });
      dt.items.add(new File([b], n, { type: /\.zip$/.test(n) ? 'application/zip' : 'application/pdf' }));
    }
    $('fileInput').files = dt.files; $('fileInput').dispatchEvent(new Event('change'));
    await wait(800);
  }
  async function go() { $('impGo').click(); for (var i = 0; i < 60 && /Henter/.test($('status').textContent + '…'); i++) await wait(150); await wait(800); }
  function groupNames() { return Array.prototype.map.call(document.querySelectorAll('#impTree .gname'), function (e) { return e.value; }); }
  function folders() { return JSON.parse(localStorage.getItem('nodeviser.setlists') || '[]').filter(function (s) { return s.kind === 'folder'; }); }
  function qlen() { return document.querySelectorAll('#list .row').length; }

  // Start rent
  $('btnClear').click(); localStorage.setItem('nodeviser.setlists', '[]'); location.hash = ''; await wait(200);

  // 1) Zip med undermapper → valgvindue
  await pick(['Julekoncert-20261128T101112Z-001.zip']);
  ok($('imp').className === '', 'Zip åbner valgvinduet');
  var gn = groupNames();
  ok(gn.join('|') === 'Julekoncert|Sopran|Alt' || gn.slice().sort().join('|') === 'Alt|Julekoncert|Sopran', 'Mapper fundet (fælles topmappe fjernet hvor muligt)', gn.join(', '));
  ok($('impSummary').textContent.indexOf('5 PDF') >= 0, 'Kun PDF\'er tælles (billede sprunget over)', $('impSummary').textContent);
  ok($('impFolders').checked && !$('impQueue').checked, 'Standard for zip: opdel i mapper, ikke i køen');
  var files = Array.prototype.map.call(document.querySelectorAll('#impTree .impfile'), function (e) { return e.textContent.trim(); });
  ok(files.indexOf('Ærø – Juleaften på søen') >= 0, 'Danske bogstaver i filnavne', files.join(', '));

  // Fravælg én fil i Sopran, omdøb Alt
  var grps = document.querySelectorAll('#impTree .impgrp');
  var sop = Array.prototype.filter.call(grps, function (g) { return g.querySelector('.gname').value === 'Sopran'; })[0];
  var alt = Array.prototype.filter.call(grps, function (g) { return g.querySelector('.gname').value === 'Alt'; })[0];
  var c = sop.querySelector('.fchk'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true }));
  ok(sop.querySelector('.gchk').indeterminate && sop.querySelector('.gcount').textContent === '1/2', 'Delvist valg vises på mappen');
  alt.querySelector('.gname').value = 'Alt-stemme';
  ok(/Hent 4 noder/.test($('impGo').textContent), 'Knap viser antal', $('impGo').textContent);
  await go();
  var f = folders();
  ok(f.length === 3, '3 mapper oprettet i appen', f.map(function (x) { return x.name + '(' + x.items.length + ')'; }).join(', '));
  ok(f.some(function (x) { return x.name === 'Alt-stemme' && x.items.length === 2; }), 'Omdøbt mappe med 2 noder');
  ok(f.some(function (x) { return x.name === 'Sopran' && x.items.length === 1; }), 'Fravalgt fil kom ikke med');
  ok(qlen() === 0, 'Køen er urørt');

  // 2) Mappe i biblioteket: fold ud, + Kø for ét nummer, + Kø for hele mappen, Åbn
  var row = Array.prototype.filter.call(document.querySelectorAll('.setrow'), function (r) { return /Alt-stemme/.test(r.textContent); })[0];
  row.querySelector('[data-sact=toggle]').click(); await wait(100);
  var items = document.querySelectorAll('.setitems .setitem');
  ok(items.length === 2, 'Mappen kan foldes ud og viser numrene', items.length + ' numre');
  items[1].querySelector('button').click(); await wait(100);
  ok(qlen() === 1, 'Ét nummer lagt i køen', $('status').textContent);
  row = Array.prototype.filter.call(document.querySelectorAll('.setrow'), function (r) { return /Sopran/.test(r.textContent); })[0];
  row.querySelector('[data-sact=add]').click(); await wait(100);
  ok(qlen() === 2, 'Hel mappe lagt sidst i køen', $('status').textContent);
  row = Array.prototype.filter.call(document.querySelectorAll('.setrow'), function (r) { return /Alt-stemme/.test(r.textContent); })[0];
  row.querySelector('[data-sact=open]').click(); await wait(100);
  ok(qlen() === 2, 'Åbn mappe erstatter køen', $('status').textContent);
  $('btnStart').click(); await wait(1500);
  ok(!!$('stage').querySelector('canvas'), 'Node fra zip vises i afspilleren', $('pageInfo').textContent);
  $('mExit').click(); await wait(200);

  // 3) Samme zip igen → mappe erstattes (ingen dubletter)
  await pick(['Julekoncert-20261128T101112Z-001.zip']);
  await go();
  var f2 = folders();
  ok(f2.length === 4 && f2.filter(function (x) { return x.name === 'Sopran'; }).length === 1 && f2.filter(function (x) { return x.name === 'Sopran'; })[0].items.length === 2,
    'Hentet igen: mappe opdateres i stedet for dublet', f2.map(function (x) { return x.name + '(' + x.items.length + ')'; }).join(', '));

  // 4) Flere løse PDF'er → valgvindue, standard: køen
  $('btnClear').click(); await wait(200);
  await pick(['Bach - Air.pdf', 'Grieg - Morgenstemning.pdf']);
  ok($('imp').className === '' && !$('impFolders').checked && $('impQueue').checked, 'Flere PDF\'er: vindue, standard = køen');
  $('impFolders').checked = true; $('impFolders').dispatchEvent(new Event('change'));
  document.querySelector('#impTree .gname').value = 'Mine noder';
  await go();
  ok(qlen() === 2 && folders().some(function (x) { return x.name === 'Mine noder'; }), 'Både mappe og kø på én gang');

  // 5) Annullér + én PDF uden vindue
  await pick(['Bach - Air.pdf', 'Grieg - Morgenstemning.pdf']);
  $('impCancel').click(); await wait(200);
  ok(qlen() === 2 && $('imp').className === 'hidden', 'Annullér henter intet');
  await pick(['Nielsen - Solen er saa rod.pdf']); await wait(800);
  ok(qlen() === 3 && $('imp').className === 'hidden', 'Én PDF går direkte i køen (som før)');

  // 6) Oprydning: slet mapper → filer der stadig bruges, bevares
  var keys = await new Promise(function (r) { var o = indexedDB.open('nodeviser'); o.onsuccess = function () { var q = o.result.transaction('files').objectStore('files').getAllKeys(); q.onsuccess = function () { r(q.result.length); }; }; });
  res.push('Gemte PDF-filer i alt: ' + keys);
  return res;
})();
