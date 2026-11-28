// Drev-link-test med simuleret Google Drive API. Kør i konsollen på bibliotekssiden (lokal server).
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();   // luk velkomstguiden
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var realFetch = window.fetch, calls = [];
  var pdf = {};
  for (var n of ['Bach - Air', 'Grieg - Morgenstemning', 'Nielsen - Solen er saa rod'])
    pdf[n] = await realFetch('test/' + encodeURIComponent(n + '.pdf')).then(function (r) { return r.arrayBuffer(); });

  var FILES = {
    MAPPE_ABCDEFGHIJKLMNOP: { id: 'MAPPE_ABCDEFGHIJKLMNOP', name: 'Julekoncert noder', mimeType: 'application/vnd.google-apps.folder' },
    FIL_BACH_ABCDEFGHIJKLM: { id: 'FIL_BACH_ABCDEFGHIJKLM', name: 'Bach - Air.pdf', mimeType: 'application/pdf', data: 'Bach - Air' },
    FIL_GRIEG_ABCDEFGHIJKL: { id: 'FIL_GRIEG_ABCDEFGHIJKL', name: 'Grieg - Morgenstemning.pdf', mimeType: 'application/pdf', data: 'Grieg - Morgenstemning' },
    FIL_NIELSEN_ABCDEFGHIJ: { id: 'FIL_NIELSEN_ABCDEFGHIJ', name: 'Nielsen - Solen er saa rod.pdf', mimeType: 'application/pdf', data: 'Nielsen - Solen er saa rod' },
    BILLEDE_ABCDEFGHIJKLMN: { id: 'BILLEDE_ABCDEFGHIJKLMN', name: 'plakat.jpg', mimeType: 'image/jpeg' },
    UNDERMAPPE_ABCDEFGHIJK: { id: 'UNDERMAPPE_ABCDEFGHIJK', name: 'Gamle', mimeType: 'application/vnd.google-apps.folder' },
    RK_FIL_ABCDEFGHIJKLMNO: { id: 'RK_FIL_ABCDEFGHIJKLMNO', name: 'Gammelt link.pdf', mimeType: 'application/pdf', data: 'Bach - Air', needRk: 'RK_FIL_ABCDEFGHIJKLMNO/0-abc' }
  };
  var CHILDREN = { MAPPE_ABCDEFGHIJKLMNOP: ['FIL_GRIEG_ABCDEFGHIJKL', 'FIL_BACH_ABCDEFGHIJKLM', 'FIL_NIELSEN_ABCDEFGHIJ', 'BILLEDE_ABCDEFGHIJKLMN', 'UNDERMAPPE_ABCDEFGHIJK'] };

  function resp(status, body) { return Promise.resolve(new Response(body, { status: status })); }
  window.fetch = function (url, opts) {
    if (String(url).indexOf('googleapis.com/drive/v3/files') < 0) return realFetch(url, opts);
    calls.push(String(url));
    var u = new URL(url), key = u.searchParams.get('key');
    if (key !== 'TESTNOEGLE') return resp(400, '{"error":{"message":"API key not valid"}}');
    var rk = opts && opts.headers && opts.headers['X-Goog-Drive-Resource-Keys'];
    var m = u.pathname.match(/files\/([\w-]+)/);
    if (!m) {   // liste
      var parent = (u.searchParams.get('q').match(/'([\w-]+)' in parents/) || [])[1];
      var kids = (CHILDREN[parent] || []).map(function (id) { var f = FILES[id]; return { id: f.id, name: f.name, mimeType: f.mimeType }; });
      kids.sort(function (a, b) { return a.name.localeCompare(b.name); });
      return resp(200, JSON.stringify({ files: kids }));
    }
    var f = FILES[m[1]];
    if (!f || (f.needRk && rk !== f.needRk)) return resp(404, '{"error":{"message":"File not found"}}');
    if (u.searchParams.get('alt') === 'media') return resp(200, pdf[f.data]);
    return resp(200, JSON.stringify({ id: f.id, name: f.name, mimeType: f.mimeType }));
  };
  window.confirm = function () { return true; };

  var res = [];
  function names() { return Array.prototype.map.call(document.querySelectorAll('#list .row .name'), function (e) { return e.firstChild.textContent; }); }
  async function run(name, link, expectFn) {
    var before = names().length;
    if ($('driveBox').className.indexOf('hidden') >= 0) $('btnDrive').click();
    $('driveLink').value = link; $('driveGo').click();
    for (var i = 0; i < 40 && $('driveGo').disabled; i++) await wait(100);
    await wait(300);
    var added = names().slice(before), st = $('status').textContent;
    var ok = expectFn(added, st);
    res.push((ok ? 'OK    ' : 'FEJL  ') + name + '  → tilføjet: [' + added.join(', ') + ']  status: ' + st);
  }

  // Tøm kø
  window.confirm = function () { return true; }; $('btnClear').click(); await wait(300);

  // 1) Ingen nøgle
  $('optApiKey').value = ''; $('optApiKey').dispatchEvent(new Event('change'));
  await run('Uden API-nøgle giver forklaring', 'https://drive.google.com/file/d/FIL_BACH_ABCDEFGHIJKLM/view', function (a, s) { return !a.length && /API-nøgle/.test(s); });
  $('optApiKey').value = ' TESTNOEGLE '; $('optApiKey').dispatchEvent(new Event('change'));

  await run('Tekst der ikke er et link', 'hej med dig', function (a, s) { return !a.length && /ikke et Google Drev-link/.test(s); });
  await run('Fil-link (…/file/d/ID/view?usp=sharing)', 'https://drive.google.com/file/d/FIL_BACH_ABCDEFGHIJKLM/view?usp=sharing', function (a) { return a.join() === 'Bach - Air'; });
  await run('Mappe-link: kun PDF\'er, sorteret, ingen billeder/undermapper', 'https://drive.google.com/drive/folders/MAPPE_ABCDEFGHIJKLMNOP?usp=sharing', function (a) { return a.join('|') === 'Bach - Air|Grieg - Morgenstemning|Nielsen - Solen er saa rod'; });
  await run('open?id= der peger på en mappe', 'https://drive.google.com/open?id=MAPPE_ABCDEFGHIJKLMNOP', function (a) { return a.length === 3; });
  await run('Mappe-link med /u/0/', 'https://drive.google.com/drive/u/0/folders/MAPPE_ABCDEFGHIJKLMNOP', function (a) { return a.length === 3; });
  await run('Ikke-delt / privat fil giver forklaring', 'https://drive.google.com/file/d/PRIVAT_ABCDEFGHIJKLMNO/view', function (a, s) { return !a.length && /Alle med linket/.test(s); });
  await run('Billede (ikke PDF) afvises', 'https://drive.google.com/file/d/BILLEDE_ABCDEFGHIJKLMN/view', function (a, s) { return !a.length && /ikke en PDF/.test(s); });
  await run('Ældre link med resourcekey', 'https://drive.google.com/file/d/RK_FIL_ABCDEFGHIJKLMNO/view?usp=sharing&resourcekey=0-abc', function (a) { return a.join() === 'Gammelt link'; });

  // Hentede noder kan vises
  $('btnStart').click(); await wait(1500);
  res.push(($('stage').querySelector('canvas') ? 'OK    ' : 'FEJL  ') + 'Hentet node vises i afspilleren: ' + $('pageInfo').textContent);
  $('mExit').click();
  var keyLeak = calls.filter(function (c) { return c.indexOf('key=TESTNOEGLE') < 0; }).length;
  res.push('Kald til Google: ' + calls.length + (keyLeak ? ' (FEJL: ' + keyLeak + ' uden nøgle)' : ''));
  window.fetch = realFetch;
  $('optApiKey').value = ''; $('optApiKey').dispatchEvent(new Event('change'));
  $('driveBox').className = 'drivebox hidden';
  return res;
})();
