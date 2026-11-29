// MIDI-afspiller + parring af noder/MIDI efter navn. Kør i konsollen på bibliotekssiden (lokal server).
// Forudsætter at testnoderne (Bach - Air, Grieg - Morgenstemning, Nielsen - Solen er saa rod) er i appen.
(async function () {
  if (document.getElementById('guide').className !== 'hidden') document.getElementById('gSkip').click();   // luk velkomstguiden
  var $ = function (id) { return document.getElementById(id); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var res = [];
  function ok(c, name, extra) { res.push((c ? 'OK    ' : 'FEJL  ') + name + (extra !== undefined ? '  [' + extra + ']' : '')); }
  window.confirm = function () { return true; };

  // ---- Lav en MIDI-fil (format 1, 480 ticks/fjerdedel, 120 BPM) ----
  function vlq(n) { var b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; }
  function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
  function track(ev) { var b = []; ev.forEach(function (e) { b = b.concat(vlq(e[0]), e.slice(1)); }); b = b.concat([0, 0xFF, 0x2F, 0]); return [0x4D, 0x54, 0x72, 0x6B].concat(u32(b.length), b); }
  function makeMidi(voices, bpm) {
    var us = Math.round(60e6 / (bpm || 120));
    var tracks = [track([[0, 0xFF, 0x51, 3, (us >> 16) & 255, (us >> 8) & 255, us & 255]])];
    voices.forEach(function (v, i) {
      var nm = Array.from(new TextEncoder().encode(v.name)), ev = [[0, 0xFF, 0x03].concat(vlq(nm.length), nm)];
      v.notes.forEach(function (m) { ev.push([0, 0x90 | i, m, 90]); ev.push([480, 0x80 | i, m, 0]); });
      tracks.push(track(ev));
    });
    var hdr = [0x4D, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, tracks.length, 480 >> 8, 480 & 255];
    return new Uint8Array(hdr.concat.apply(hdr, tracks));
  }
  var SATB = [
    { name: 'Soprano', notes: [72, 74, 76, 77, 79, 77, 76, 74] },
    { name: 'Alto', notes: [67, 69, 67, 69, 72, 69, 67, 65] },
    { name: 'Tenor', notes: [64, 65, 64, 65, 64, 65, 64, 62] },
    { name: 'Bass', notes: [48, 50, 52, 53, 55, 53, 52, 50] }
  ];   // 8 fjerdedele à 0,5 sek. = 4 sek.

  // ---- 1. Parring efter navn i valgvinduet ----
  var pdfBuf = new Uint8Array(await fetch('test/' + encodeURIComponent('Grieg - Morgenstemning.pdf')).then(function (r) { return r.arrayBuffer(); }));
  var pdfBuf2 = new Uint8Array(await fetch('test/' + encodeURIComponent('Bach - Air.pdf')).then(function (r) { return r.arrayBuffer(); }));
  var zipped = fflate.zipSync({
    'Korsange/Morgenstemning/Grieg - Morgenstemning.pdf': pdfBuf,
    'Korsange/Morgenstemning/Morgenstemning SATB.mid': makeMidi(SATB),
    'Korsange/Air/Bach - Air.pdf': pdfBuf2,
    'Korsange/Air/Bach - Air - Sopran.mid': makeMidi([SATB[0]]),
    'Korsange/Ukendt sang.mid': makeMidi([SATB[3]])
  });
  var dt = new DataTransfer();
  dt.items.add(new File([zipped], 'Korsange-20261128T120000Z-001.zip', { type: 'application/zip' }));
  dt.items.add(new File([makeMidi(SATB)], 'Solen er saa rod (alle stemmer).mid', { type: 'audio/midi' }));
  $('fileInput').files = dt.files; $('fileInput').dispatchEvent(new Event('change')); await wait(1200);
  var rows = Array.prototype.map.call(document.querySelectorAll('#impRecs .imprec'), function (r) {
    var s = r.querySelector('.rsel'); return { name: r.querySelector('.rname').textContent.replace(/^\S+ /, ''), target: s.options[s.selectedIndex].text, badge: r.querySelector('.badge').textContent, checked: r.querySelector('.rchk').checked };
  });
  function row(n) { return rows.filter(function (r) { return r.name.indexOf(n) === 0; })[0] || {}; }
  ok(rows.length === 4, 'Valgvinduet viser 4 optagelser', rows.length);
  ok(/Grieg - Morgenstemning/.test(row('Morgenstemning SATB').target) && /Match/.test(row('Morgenstemning SATB').badge), 'Sikkert match: „Morgenstemning SATB.mid" → Grieg - Morgenstemning (samme mappe)', row('Morgenstemning SATB').target + ' · ' + row('Morgenstemning SATB').badge);
  ok(/Bach - Air/.test(row('Bach - Air - Sopran').target) && /Match/.test(row('Bach - Air - Sopran').badge), 'Sikkert match: „Bach - Air - Sopran.mid" → Bach - Air', row('Bach - Air - Sopran').badge);
  ok(/Ingen/.test(row('Ukendt sang').badge) && !row('Ukendt sang').checked, 'Ingen match: „Ukendt sang.mid" (ikke valgt)', row('Ukendt sang').badge);
  ok(/Nielsen - Solen er saa rod/.test(row('Solen er saa rod').target) && /Forslag/.test(row('Solen er saa rod').badge), 'Forslag (⚠) til node der allerede er i appen: „Solen er saa rod (alle stemmer)" → Nielsen …', row('Solen er saa rod').target + ' · ' + row('Solen er saa rod').badge);
  ok(/\+ 3 optagelser/.test($('impGo').textContent), 'Knappen tæller noder + optagelser', $('impGo').textContent);
  // Fravælg mappe-opdeling → læg i kø i stedet (simpelt)
  $('impFolders').checked = false; $('impFolders').dispatchEvent(new Event('change'));
  $('impQueue').checked = true; $('impQueue').dispatchEvent(new Event('change'));
  $('impGo').click();
  for (var i = 0; i < 40 && !/optagelse/.test($('status').textContent); i++) await wait(200);
  ok(/3 optagelser sat på noderne/.test($('status').textContent), 'Optagelser sat på noderne', $('status').textContent);
  var meta = JSON.parse(localStorage.getItem('nodeviser.meta') || '{}');
  var q = JSON.parse(localStorage.getItem('nodeviser.queue'));
  var everyEntry = q.concat.apply(q, JSON.parse(localStorage.getItem('nodeviser.setlists') || '[]').map(function (s) { return s.items; }));
  var nielsenIds = everyEntry.filter(function (e) { return /Nielsen/.test(e.name); }).map(function (e) { return e.id; })
    .filter(function (id, i, a) { return a.indexOf(id) === i; });
  ok(nielsenIds.length && nielsenIds.every(function (id) { return (meta[id] && meta[id].rec || []).length; }), 'Eksisterende node fik optagelsen (alle kopier)', nielsenIds.length + ' kopi(er)');

  // ---- 2. Afspilning i noderne ----
  var gIdx = q.map(function (e) { return e.name; }).lastIndexOf('Grieg - Morgenstemning');
  Array.prototype.forEach.call(document.querySelectorAll('#list .row'), function (r, i) { if (i === gIdx) r.querySelector('.name').click(); });
  await wait(1400);
  ok(getComputedStyle($('btnAudio')).display !== 'none', '🎧-knappen vises på et stykke med optagelser');
  var oscCount = 0, origOsc = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () { oscCount++; return origOsc.call(this); };
  var srcCount = 0, origSrc = AudioContext.prototype.createBufferSource;
  AudioContext.prototype.createBufferSource = function () { srcCount++; return origSrc.call(this); };   // kor-lyden spiller optagelser
  var gains = [], origGain = AudioContext.prototype.createGain;
  AudioContext.prototype.createGain = function () { var g = origGain.call(this); gains.push(g); return g; };
  var g0 = gains.length;   // stemmernes volumen oprettes, når panelet åbner (før der spilles)
  $('btnAudio').click(); await wait(600);
  var voiceGains = gains.slice(g0).filter(function (g) { return Math.abs(g.gain.value - 0.49) < 0.01; }).slice(0, 4);
  var vnames = Array.prototype.map.call(document.querySelectorAll('#auVoices .vname'), function (b) { return b.textContent; });
  ok(/open/.test($('aud').className) && /midi/.test($('aud').className), 'Panelet glider op i MIDI-tilstand');
  ok(vnames.join(',') === 'Sopran,Alt,Tenor,Bas', 'Stemmerne læses fra MIDI og får danske navne', vnames.join(', '));
  ok($('auDur').textContent === '0:04', 'Varighed 4 sek. (8 fjerdedele i 120 BPM)', $('auDur').textContent);
  $('auPlay').click(); await wait(1100);
  var t1 = $('auTime').textContent;
  ok(t1 === '0:01' && (oscCount > 4 || srcCount > 2), 'Afspiller: tiden går, og toner spilles', t1 + ', ' + oscCount + ' oscillatorer / ' + srcCount + ' optagelser');
  // Skydere: én pr. stemme, standard 70 %
  var sl = document.querySelectorAll('#auVoices input[type=range]');
  ok(sl.length === 4 && sl[0].value === '70', 'Én skyder pr. stemme (standard 70 %)', sl.length + ' skydere, ' + sl[0].value + ' %');
  // Stemmernes volumen = de 4 sidst oprettede ved indlæsning med 0,7² = 0,49
  // (voiceGains fundet ovenfor)
  // Min stemme: tryk på „Alt" → Alt 100 %, resten 30 %
  document.querySelectorAll('#auVoices .vname')[1].click(); await wait(250);
  var lv = Array.prototype.map.call(document.querySelectorAll('#auVoices input[type=range]'), function (s) { return s.value; });
  ok(lv.join(',') === '30,100,30,30' && /mine/.test(document.querySelectorAll('#auVoices .vcard')[1].className), 'Tryk på „Alt" = min stemme 100 %, de andre 30 % ★', lv.join(', '));
  // Træk Bas-skyderen ned til 0
  var bas = document.querySelectorAll('#auVoices input[type=range]')[3];
  bas.value = 0; bas.dispatchEvent(new Event('input', { bubbles: true })); bas.dispatchEvent(new Event('change', { bubbles: true })); await wait(300);
  var gv = voiceGains.map(function (g) { return Math.round(g.gain.value * 100) / 100; });
  ok(gv[1] > 0.95 && gv[0] < 0.12 && gv[3] < 0.01, 'Lydstyrken følger skyderne med det samme', gv.join(' / '));
  ok(/muted/.test(document.querySelectorAll('#auVoices .vcard')[3].className) && /0 %/.test(document.querySelectorAll('#auVoices .vpct')[3].textContent), 'Slukket stemme vises overstreget med 0 %');
  var mix = JSON.parse(localStorage.getItem('nodeviser.meta'))[q[gIdx].id].mix;
  ok(mix && JSON.stringify(mix[Object.keys(mix)[0]]) === '[30,100,30,0]', 'Skyderne huskes til stykket', JSON.stringify(mix[Object.keys(mix)[0]]));
  // Tempo i BPM fra MIDI-filen
  $('auPlay').click(); await wait(100);   // pause
  ok(/^♩ = 120originalt tempo$/.test($('auRate').textContent), 'Tempo vises i BPM fra MIDI-filen (♩ = 120)', $('auRate').textContent);
  function tempo(d, n) { for (var k = 0; k < n; k++) document.querySelector('#auRow2 [data-bd="' + d + '"]').click(); }
  tempo(-5, 12);
  ok(/^♩ = 60original 120 · 50 %$/.test($('auRate').textContent), '−5 × 12 → ♩ = 60 (50 %)', $('auRate').textContent);
  tempo(1, 3); tempo(-1, 3);
  ok(/^♩ = 60/.test($('auRate').textContent), '+1 / −1 virker', $('auRate').textContent);
  $('auSeek').value = 0; $('auSeek').dispatchEvent(new Event('change'));
  $('auPlay').click(); await wait(1150);
  ok($('auTime').textContent === '0:00', '♩ = 60: efter 1,1 sek. er man kun 0,55 sek. inde', $('auTime').textContent);
  $('auRate').click(); await wait(50);
  ok(/^♩ = 120originalt/.test($('auRate').textContent), 'Tryk på tempoet = tilbage til originalt tempo', $('auRate').textContent);
  // A–B: A ved start, B efter ca. 1,5 sek.
  $('auSeek').value = 0; $('auSeek').dispatchEvent(new Event('change'));
  $('auA').click(); await wait(1500); $('auB').click(); await wait(2500);
  var tAB = $('auTime').textContent;
  ok(/^A 0:00/.test($('auA').textContent) && /^B 0:01/.test($('auB').textContent) && (tAB === '0:00' || tAB === '0:01'), 'A–B-gentagelse holder sig mellem A og B', $('auA').textContent + ' – ' + $('auB').textContent + ', nu ' + tAB);
  $('auA').click();   // fjern A–B
  // Luk panelet: spiller videre
  $('auClose').click(); await wait(300);
  ok(!/open/.test($('aud').className) && /run/.test($('btnAudio').className), 'Panel lukket: optagelsen spiller videre (🎧 lyser)');
  $('btnNext').click(); await wait(500);
  ok(/run/.test($('btnAudio').className), 'Bladring stopper ikke afspilningen');
  $('btnAudio').click(); await wait(300);
  $('auPlay').click(); await wait(200);
  ok(!/run/.test($('btnAudio').className) && $('auPlay').textContent === '▶', 'Pause stopper den');
  // Kun ét panel ad gangen
  $('btnPiano').click(); await wait(300);
  ok(/open/.test($('piano').className) && !/open/.test($('aud').className), 'Klaveret lukker optagelses-panelet');
  $('pClose').click();

  // ---- 3. Tilføj optagelse direkte i panelet ----
  $('btnAudio').click(); await wait(300);   // 🎧 åbner panelet (menuen har kun sange)
  var n0 = document.querySelectorAll('#auTracks .auchip').length;
  var dt2 = new DataTransfer(); dt2.items.add(new File([makeMidi([SATB[1]], 90)], 'Morgenstemning - Alt.mid', { type: 'audio/midi' }));
  $('auInput').files = dt2.files; $('auInput').dispatchEvent(new Event('change')); await wait(1200);
  ok(document.querySelectorAll('#auTracks .auchip').length === n0 + 1, '+ Tilføj lægger en ny MIDI-fil på stykket', (n0 + 1) + ' optagelser');
  ok(/^♩ = 90/.test($('auRate').textContent), 'Den nye fil (90 BPM) viser sit eget tempo', $('auRate').textContent);
  var bad = new DataTransfer(); bad.items.add(new File([new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])], 'ødelagt.mid', { type: 'audio/midi' }));
  $('auInput').files = bad.files; $('auInput').dispatchEvent(new Event('change')); await wait(800);
  ok(document.querySelectorAll('#auTracks .auchip').length === n0 + 1 && /Kunne ikke læse/.test($('toast').textContent), 'En ødelagt fil afvises med besked', $('toast').textContent);
  // Fjern optagelse
  var chips = document.querySelectorAll('#auTracks .auchip');
  chips[chips.length - 1].querySelector('.audel').click(); await wait(400);
  ok(document.querySelectorAll('#auTracks .auchip').length === n0, 'Optagelse kan fjernes');
  $('auClose').click();
  $('mExit').click(); await wait(200);
  ok(!/run/.test($('btnAudio').className), 'Forlader man noderne, stopper afspilningen');
  AudioContext.prototype.createOscillator = origOsc; AudioContext.prototype.createGain = origGain; AudioContext.prototype.createBufferSource = origSrc;
  return res;
})();
