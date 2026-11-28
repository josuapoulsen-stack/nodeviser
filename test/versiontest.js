// Dyb mappestruktur + versioner: „Vælg mappe" og zip med datoer. Kør i konsollen på forsiden (lokal server).
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
  window.confirm = function () { return true; };
  // Lille MIDI-fil (én stemme, fire toner)
  function vlq(n) { var b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; }
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function midi(nm) {
    var name = Array.from(new TextEncoder().encode(nm)), ev = [0, 0xFF, 0x03].concat(vlq(name.length), name);
    [60, 62, 64, 65].forEach(function (m) { ev = ev.concat([0, 0x90, m, 90], vlq(480), [0x80, m, 0]); });
    ev = ev.concat([0, 0xFF, 0x2F, 0]);
    var trk = [0x4D, 0x54, 0x72, 0x6B].concat(u32(ev.length), ev);
    return new Uint8Array([0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 1, 0xE0].concat(trk));
  }
  var pdf = {};
  for (var n of ['Bach - Air', 'Grieg - Morgenstemning', 'Nielsen - Solen er saa rod'])
    pdf[n] = new Uint8Array(await fetch('test/' + encodeURIComponent(n + '.pdf')).then(function (r) { return r.arrayBuffer(); }));
  var OLD = new Date(2024, 10, 1).getTime(), NEW = new Date(2025, 10, 1).getTime();
  var TREE = [
    ['Kor/2024/Julekoncert/Bach - Air.pdf', pdf['Bach - Air'], OLD],
    ['Kor/2024/Julekoncert/Bach - Air - Sopran.mid', midi('Soprano'), OLD],
    ['Kor/2025/Julekoncert/Bach - Air.pdf', pdf['Bach - Air'], NEW],
    ['Kor/2025/Julekoncert/Bach - Air - Sopran.mid', midi('Soprano'), NEW],
    ['Kor/2025/Forår/Grieg/Morgenstemning.pdf', pdf['Grieg - Morgenstemning'], NEW],
    ['Kor/2025/Forår/Grieg/Morgenstemning SATB.mid', midi('Alto'), OLD],
    ['Kor/2025/Forår/Grieg/Morgenstemning SATB v2.mid', midi('Alto'), NEW],
    ['Kor/2025/Forår/Nielsen/Solen er saa rod.pdf', pdf['Nielsen - Solen er saa rod'], NEW],
    ['Kor/2025/Forår/Nielsen/Solen - Alt.mid', midi('Alto'), NEW],
    ['Kor/2025/Forår/Nielsen/Solen - Tenor.mid', midi('Tenor'), NEW]
  ];
  function dialogState() {
    var files = Array.prototype.map.call(document.querySelectorAll('#impTree .impfile'), function (l) {
      return { grp: l.closest('.impgrp').querySelector('.gname').value, name: l.textContent.trim(), on: l.querySelector('.fchk').checked };
    });
    var recs = Array.prototype.map.call(document.querySelectorAll('#impRecs .imprec'), function (r) {
      var s = r.querySelector('.rsel'), rad = r.querySelector('input[type=radio]:checked');
      return { name: r.querySelector('.rname').textContent, target: s.options[s.selectedIndex].text, badge: r.querySelector('.badge').textContent,
        versions: r.querySelectorAll('input[type=radio]').length, chosen: rad ? rad.parentNode.textContent : '' };
    });
    return { files: files, recs: recs };
  }
  function check(st, label) {
    var bach = st.files.filter(function (f) { return /^Bach - Air/.test(f.name); });
    var b25 = bach.filter(function (f) { return /2025/.test(f.grp); })[0] || {}, b24 = bach.filter(function (f) { return /2024/.test(f.grp); })[0] || {};
    ok(bach.length === 2 && b25.on && !b24.on && /nyeste/.test(b25.name) && /ældre version/.test(b24.name), label + ': samme PDF i 2024 og 2025 → nyeste valgt, ældre fravalgt', bach.map(function (f) { return f.grp + ': ' + f.name + (f.on ? ' ✓' : ' –'); }).join(' | '));
    var bs = st.recs.filter(function (r) { return /Bach - Air - Sopran/.test(r.name); })[0] || {};
    ok(bs.versions === 2 && /2025/.test(bs.chosen) && /nyeste/.test(bs.chosen) && /2025/.test(bs.target), label + ': Sopran-MIDI i 2 versioner → nyeste valgt og sat på nyeste node', bs.chosen + ' → ' + bs.target + ' · ' + bs.badge);
    var mg = st.recs.filter(function (r) { return /Morgenstemning SATB/.test(r.name); })[0] || {};
    ok(mg.versions === 2 && /v2/.test(mg.chosen) && /Morgenstemning/.test(mg.target), label + ': „SATB" og „SATB v2" = versioner → v2 (nyeste) valgt', mg.chosen + ' → ' + mg.target);
    var solen = st.recs.filter(function (r) { return /Solen/.test(r.name); });
    ok(solen.length === 2 && solen.every(function (r) { return r.versions === 0 && /Solen er saa rod/.test(r.target); }), label + ': Alt og Tenor er forskellige stemmer (ikke versioner) → begge til Solen', solen.map(function (r) { return r.name; }).join(' + '));
    ok(st.recs.length === 4, label + ': 4 rækker med optagelser (6 filer, 2 samlet som versioner)', st.recs.length);
  }

  // ---- A) „Vælg mappe" ----
  $('btnClear').click(); await wait(200);
  var dt = new DataTransfer();
  TREE.forEach(function (t) {
    var f = new File([t[1]], t[0].split('/').pop(), { lastModified: t[2] });
    Object.defineProperty(f, 'webkitRelativePath', { value: t[0] });
    dt.items.add(f);
  });
  $('dirInput').files = dt.files; $('dirInput').dispatchEvent(new Event('change')); await wait(900);
  var A = dialogState();
  ok($('imp').className === '', 'Mappe valgt: valgvinduet åbner');
  ok(A.files.length === 4 && /Kor|2025|2024/.test(A.files.map(function (f) { return f.grp; }).join()), 'Alle PDF\'er fra dybe undermapper fundet', A.files.length + ' PDF\'er i ' + document.querySelectorAll('#impTree .impgrp').length + ' mapper: ' + Array.prototype.map.call(document.querySelectorAll('#impTree .gname'), function (g) { return g.value; }).join(', '));
  check(A, 'Mappe');
  // Hent (som mapper) og tjek resultatet
  $('impGo').click();
  for (var i = 0; i < 50 && !/optagelse/.test($('status').textContent); i++) await wait(200);
  await wait(400);
  var meta = JSON.parse(localStorage.getItem('nodeviser.meta') || '{}');
  var sets = JSON.parse(localStorage.getItem('nodeviser.setlists') || '[]');
  function recsFor(name, folderRe) {
    var e = [].concat.apply([], sets.filter(function (s) { return !folderRe || folderRe.test(s.name); }).map(function (s) { return s.items; })).filter(function (x) { return x.name === name; })[0];
    return e ? (meta[e.id] && meta[e.id].rec || []).map(function (r) { return r.name; }) : null;
  }
  ok(sets.filter(function (s) { return /2024/.test(s.name); }).length === 0, 'Den ældre 2024-mappe blev ikke hentet (kun fravalgt fil)', sets.map(function (s) { return s.name; }).join(', '));
  ok(JSON.stringify(recsFor('Bach - Air', /2025/)) === '["Bach - Air - Sopran"]', 'Nyeste Bach fik nyeste Sopran-MIDI', JSON.stringify(recsFor('Bach - Air', /2025/)));
  ok(JSON.stringify(recsFor('Morgenstemning')) === '["Morgenstemning SATB v2"]', 'Morgenstemning fik v2', JSON.stringify(recsFor('Morgenstemning')));
  ok((recsFor('Solen er saa rod') || []).sort().join('|') === 'Solen - Alt|Solen - Tenor', 'Solen fik både Alt og Tenor', JSON.stringify(recsFor('Solen er saa rod')));

  // ---- B) Samme struktur som zip (datoer læses fra zip'en) ----
  var zobj = {};
  TREE.forEach(function (t) { zobj[t[0]] = [t[1], { mtime: new Date(t[2]) }]; });
  var z = fflate.zipSync(zobj);
  var dt2 = new DataTransfer(); dt2.items.add(new File([z], 'Kor-20251128T100000Z-001.zip', { type: 'application/zip' }));
  $('fileInput').files = dt2.files; $('fileInput').dispatchEvent(new Event('change')); await wait(1000);
  check(dialogState(), 'Zip');
  $('impCancel').click();
  return res;
})();
