// Skift sang → MIDI følger med. Kør i konsollen på forsiden (lokal server).
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
  window.confirm = function () { return true; };
  function vlq(n) { var b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; }
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function midi(trackName, notes) {   // 8 sek. lang, så den stadig spiller når vi skifter
    var name = Array.from(new TextEncoder().encode(trackName)), ev = [0, 0xFF, 0x03].concat(vlq(name.length), name);
    notes.forEach(function (m) { ev = ev.concat([0, 0x90, m, 90], vlq(960), [0x80, m, 0]); });
    ev = ev.concat([0, 0xFF, 0x2F, 0]);
    return new Uint8Array([0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 1, 0xE0, 0x4D, 0x54, 0x72, 0x6B].concat(u32(ev.length), ev));
  }
  var pdf = {};
  for (var n of ['Bach - Air', 'Grieg - Morgenstemning', 'Nielsen - Solen er saa rod'])
    pdf[n] = new Uint8Array(await fetch('test/' + encodeURIComponent(n + '.pdf')).then(function (r) { return r.arrayBuffer(); }));
  // Grieg (2 sider) og Nielsen (1 side) har hver sin MIDI; Bach har ingen
  var z = fflate.zipSync({
    'Skift/1 Grieg/Grieg - Morgenstemning.pdf': pdf['Grieg - Morgenstemning'],
    'Skift/1 Grieg/Grieg - Morgenstemning.mid': midi('GriegStemme', [67, 69, 71, 72, 74, 72, 71, 69]),
    'Skift/2 Nielsen/Nielsen - Solen er saa rod.pdf': pdf['Nielsen - Solen er saa rod'],
    'Skift/2 Nielsen/Nielsen - Solen er saa rod.mid': midi('NielsenStemme', [60, 62, 64, 65, 67, 65, 64, 62]),
    'Skift/3 Bach/Bach - Air.pdf': pdf['Bach - Air']
  });
  $('btnClear').click(); await wait(200);
  var dt = new DataTransfer(); dt.items.add(new File([z], 'Skift.zip', { type: 'application/zip' }));
  $('fileInput').files = dt.files; $('fileInput').dispatchEvent(new Event('change')); await wait(900);
  $('impFolders').checked = false; $('impFolders').dispatchEvent(new Event('change'));
  $('impQueue').checked = true; $('impQueue').dispatchEvent(new Event('change'));
  $('impGo').click();
  for (var i = 0; i < 50 && !/optagelse/.test($('status').textContent); i++) await wait(200);
  await wait(500);
  var q = JSON.parse(localStorage.getItem('nodeviser.queue')).map(function (e) { return e.name; });
  ok(q.join('|') === 'Grieg - Morgenstemning|Nielsen - Solen er saa rod|Bach - Air', 'Kø: Grieg → Nielsen → Bach', q.join(' → '));

  function voice() { var v = document.querySelector('#auVoices .vname'); return v ? v.textContent : '(ingen)'; }
  function chip() { var c = document.querySelector('#auTracks .auchip.on button'); return c ? c.textContent : '(ingen)'; }
  function playing() { return $('auPlay').textContent === '⏸'; }
  function piece() { return $('pageInfo').textContent.split(' · ')[1]; }

  // Start ved Grieg, åbn 🎧 og spil
  document.querySelector('#list .row .name').click(); await wait(1300);
  $('btnAudio').click(); await wait(600);
  ok(voice() === 'GriegStemme' && /Grieg/.test(chip()), 'Grieg: Griegs MIDI er indlæst', chip() + ' / ' + voice());
  $('auPlay').click(); await wait(1200);
  ok(playing() && $('auTime').textContent === '0:01', 'Grieg spiller', $('auTime').textContent);
  // Næste sang (pilen) mens der spilles
  while (/Grieg/.test(piece())) { $('btnNext').click(); await wait(500); }
  await wait(700);
  ok(/Nielsen/.test(piece()) && voice() === 'NielsenStemme' && /Nielsen/.test(chip()), 'Næste sang → Nielsens MIDI (ikke Griegs)', piece() + ': ' + chip() + ' / ' + voice());
  ok(playing() && ($('auTime').textContent === '0:00' || $('auTime').textContent === '0:01'), 'Afspilningen fortsætter med den nye sang fra starten', $('auTime').textContent);
  // Videre til Bach (ingen MIDI) → stopper
  while (/Nielsen/.test(piece())) { $('btnNext').click(); await wait(500); }
  await wait(500);
  ok(/Bach/.test(piece()) && !playing() && !/run/.test($('btnAudio').className), 'Sang uden MIDI → afspilningen stopper', piece() + ' · ' + $('toast').textContent);
  ok(/Ingen optagelser/.test($('auTracks').textContent), 'Panelet viser „ingen optagelser" for Bach');
  // Hop tilbage til Grieg via menuen → Griegs MIDI klar (spiller ikke)
  $('btnMenu').click(); await wait(50); $('mList').querySelector('button[data-q]:not(.mark)').click(); await wait(1000);
  ok(/Grieg/.test(piece()) && voice() === 'GriegStemme' && !playing(), 'Menu → Grieg: Griegs MIDI er klar igen (spiller ikke)', chip() + ' / ' + voice());
  // Husk sidst brugte optagelse: læg en ekstra på Grieg, vælg den, gå væk og tilbage
  var dt2 = new DataTransfer(); dt2.items.add(new File([midi('GriegAlt', [60, 64, 67])], 'Grieg - Alt.mid', { type: 'audio/midi' }));
  $('auInput').files = dt2.files; $('auInput').dispatchEvent(new Event('change')); await wait(900);
  var altChip = Array.prototype.filter.call(document.querySelectorAll('#auTracks .auchip button[data-rid]'), function (b) { return /Alt/.test(b.textContent); })[0];
  altChip.click(); await wait(500); $('auPlay').click(); await wait(200);   // stop igen
  ok(voice() === 'GriegAlt', 'Valgt „Grieg - Alt"', voice());
  $('btnMenu').click(); await wait(50); $('mList').querySelectorAll('button[data-q]:not(.mark)')[1].click(); await wait(900);
  $('btnMenu').click(); await wait(50); $('mList').querySelectorAll('button[data-q]:not(.mark)')[0].click(); await wait(900);
  ok(voice() === 'GriegAlt' && /Alt/.test(chip()), 'Tilbage til Grieg → den sidst brugte optagelse (Alt) huskes', chip());
  $('auClose').click(); $('mExit').click(); await wait(300);
  return res;
})();
