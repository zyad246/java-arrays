/* Java Arrays — page behaviour: language toggle, nav, steps, code runner,
   array steppers, loop traces, sorting visualiser, checks, lightbox. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var T = {
    running: ['Running\u2026', '\u062c\u0627\u0631\u064d \u0627\u0644\u062a\u0634\u063a\u064a\u0644\u2026'],
    done: ['Finished', '\u0627\u0646\u062a\u0647\u0649'],
    busy: ['The shared Java service is busy right now. Wait a moment and press Run again, or copy the code and run it in your own IDE.',
           '\u062e\u062f\u0645\u0629 \u062c\u0627\u0641\u0627 \u0627\u0644\u0645\u0634\u062a\u0631\u0643\u0629 \u0645\u0634\u063a\u0648\u0644\u0629 \u0627\u0644\u0622\u0646. \u0627\u0646\u062a\u0638\u0631 \u0642\u0644\u064a\u0644\u064b\u0627 \u0648\u0627\u0636\u063a\u0637 \u0634\u063a\u0651\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649\u060c \u0623\u0648 \u0627\u0646\u0633\u062e \u0627\u0644\u0643\u0648\u062f \u0648\u0634\u063a\u0651\u0644\u0647 \u0641\u064a \u0628\u0631\u0646\u0627\u0645\u062c\u0643.'],
    offline: ['Could not reach the Java service. Check your connection and try again.',
              '\u062a\u0639\u0630\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u062e\u062f\u0645\u0629 \u062c\u0627\u0641\u0627. \u062a\u0623\u0643\u062f \u0645\u0646 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0648\u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649.'],
    copied: ['Copied', '\u062a\u0645 \u0627\u0644\u0646\u0633\u062e'],
    noOut: ['(the program printed nothing)', '(\u0627\u0644\u0628\u0631\u0646\u0627\u0645\u062c \u0644\u0645 \u064a\u0637\u0628\u0639 \u0634\u064a\u0626\u064b\u0627)']
  };
  function bi(pair) {
    return '<span class="en">' + pair[0] + '</span><span class="ar" lang="ar" dir="rtl">' + pair[1] + '</span>';
  }
  function txt(pair) { return doc.dataset.ar === 'off' ? pair[0] : pair[0] + ' / ' + pair[1]; }

  /* ------------------------------------------------------------ language */
  var stored = null;
  try { stored = localStorage.getItem('java-arrays-lang'); } catch (e) { }
  if (stored === 'off') doc.dataset.ar = 'off';
  var langBtn = document.getElementById('langBtn');
  function paintLang() {
    var on = doc.dataset.ar !== 'off';
    if (langBtn) langBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  if (langBtn) {
    paintLang();
    langBtn.addEventListener('click', function () {
      var on = doc.dataset.ar !== 'off';
      doc.dataset.ar = on ? 'off' : 'on';
      try { localStorage.setItem('java-arrays-lang', on ? 'off' : 'on'); } catch (e) { }
      paintLang();
    });
  }

  /* ------------------------------------------------------------ sidebar */
  var menuBtn = document.getElementById('menuBtn');
  var scrim = document.getElementById('scrim');
  var sidebar = document.getElementById('sidebar');
  function closeNav() {
    document.body.classList.remove('nav-open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
    if (scrim) scrim.hidden = true;
  }
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (scrim) scrim.hidden = !open;
    });
  }
  if (scrim) scrim.addEventListener('click', closeNav);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeNav(); closeLightbox(); } });

  /* ------------------------------------------------------------ readbar */
  var readbar = document.getElementById('readbar');
  function onScroll() {
    if (!readbar) return;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var pct = h > 0 ? (window.scrollY / h) * 100 : 0;
    readbar.style.width = Math.min(100, Math.max(0, pct)) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* open a closed section when a link jumps to it */
  function openTarget(id) {
    var el = document.getElementById(id);
    while (el) {
      if (el.tagName === 'DETAILS') el.open = true;
      el = el.parentElement;
    }
  }
  window.addEventListener('hashchange', function () {
    if (location.hash.length > 1) openTarget(location.hash.slice(1));
  });
  if (location.hash.length > 1) openTarget(location.hash.slice(1));

  /* -------------------------------------------------------------- steps */
  document.querySelectorAll('[data-steps]').forEach(function (wrap) {
    var items = Array.prototype.slice.call(wrap.querySelectorAll('.step'));
    var count = wrap.querySelector('[data-count]');
    function refresh() {
      var n = items.filter(function (li) {
        var d = li.querySelector('details');
        return d && d.open;
      }).length;
      if (count) count.textContent = n + ' / ' + items.length;
    }
    wrap.querySelector('[data-act="next-step"]').addEventListener('click', function () {
      for (var i = 0; i < items.length; i++) {
        var d = items[i].querySelector('details');
        if (d && !d.open) { d.open = true; refresh(); return; }
      }
      refresh();
    });
    wrap.querySelector('[data-act="all-steps"]').addEventListener('click', function () {
      items.forEach(function (li) {
        var d = li.querySelector('details');
        if (d) d.open = true;
      });
      refresh();
    });
    wrap.addEventListener('toggle', refresh, true);
    refresh();
  });

  /* --------------------------------------------------------- code panels */
  var queue = Promise.resolve();
  function enqueue(fn) {
    var next = queue.then(fn, fn);
    queue = next.catch(function () { });
    return next;
  }

  function runJudge0(src) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, 32000);
    return fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source_code: src, language_id: 91 }),
      signal: ctrl.signal
    }).then(function (r) {
      clearTimeout(timer);
      if (r.status === 429) { var e = new Error('busy'); e.kind = 'busy'; throw e; }
      if (!r.ok) { var e2 = new Error('http ' + r.status); e2.kind = 'http'; throw e2; }
      return r.json();
    }).then(function (d) {
      var parts = [];
      var failed = false;
      if (d.compile_output) { parts.push({ err: true, text: d.compile_output }); failed = true; }
      if (d.stdout) parts.push({ err: false, text: d.stdout });
      if (d.stderr) { parts.push({ err: true, text: d.stderr }); failed = true; }
      if (!parts.length) parts.push({ err: false, text: T.noOut[0] });
      return {
        engine: 'judge0',
        parts: parts,
        failed: failed,
        status: (d.status && d.status.description) || '',
        time: d.time
      };
    });
  }

  function runWandbox(src) {
    var code = src.replace(/public\s+class\s+Main/g, 'class Main');
    return fetch('https://wandbox.org/api/compile.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, compiler: 'openjdk-jdk-21+35' })
    }).then(function (r) {
      if (!r.ok) { var e = new Error('wandbox http ' + r.status); e.kind = 'http'; throw e; }
      return r.json();
    }).then(function (d) {
      var parts = [];
      var failed = false;
      if (d.compiler_error) { parts.push({ err: true, text: d.compiler_error }); failed = true; }
      if (d.program_output) parts.push({ err: false, text: d.program_output });
      if (d.program_error) { parts.push({ err: true, text: d.program_error }); failed = true; }
      if (!parts.length) parts.push({ err: false, text: T.noOut[0] });
      return { engine: 'wandbox', parts: parts, failed: failed, status: failed ? 'error' : 'Accepted', time: '' };
    });
  }

  function runJava(src) {
    return runJudge0(src).catch(function (err) {
      if (err && err.kind === 'busy') throw err;
      return runWandbox(src);
    });
  }

  document.querySelectorAll('.cb').forEach(function (cb) {
    var pre = cb.querySelector('.cb-code');
    var ta = cb.querySelector('.cb-edit');
    var runBtn = cb.querySelector('[data-act="run"]');
    var editBtn = cb.querySelector('[data-act="edit"]');
    var copyBtn = cb.querySelector('[data-act="copy"]');
    var status = cb.querySelector('.cb-status');
    var statusT = cb.querySelector('.cb-status-t');
    var outWrap = cb.querySelector('[data-out="run"]');
    var outBody = cb.querySelector('[data-body]');
    var original = pre.textContent;

    function currentSource() {
      return ta && !ta.hidden ? ta.value : original;
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var src = currentSource();
        var done = function () {
          var old = copyBtn.innerHTML;
          copyBtn.innerHTML = bi(T.copied);
          setTimeout(function () { copyBtn.innerHTML = old; }, 1200);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(src).then(done, function () { fallbackCopy(src, done); });
        } else { fallbackCopy(src, done); }
      });
    }

    if (editBtn) {
      editBtn.addEventListener('click', function () {
        var showingEditor = !ta.hidden;
        if (showingEditor) {
          pre.hidden = false; ta.hidden = true;
          if (ta.value.trim() && ta.value !== original) {
            pre.querySelector('code').textContent = ta.value;
            original = ta.value;
          }
          editBtn.innerHTML = bi(['Edit', '\u0639\u062f\u0651\u0644']);
        } else {
          ta.value = pre.textContent;
          pre.hidden = true; ta.hidden = false;
          editBtn.innerHTML = bi(['Done', '\u062a\u0645']);
          ta.focus();
        }
      });
    }

    if (runBtn) {
      runBtn.addEventListener('click', function () {
        if (runBtn.disabled) return;
        var src = currentSource();
        runBtn.disabled = true;
        status.hidden = false;
        status.classList.remove('is-err');
        status.classList.add('is-busy');
        statusT.innerHTML = bi(T.running);
        enqueue(function () {
          var started = Date.now();
          return runJava(src).then(function (res) {
            var secs = ((Date.now() - started) / 1000).toFixed(1);
            outWrap.hidden = false;
            outBody.textContent = res.parts.map(function (p) { return p.text; }).join('');
            outBody.classList.toggle('is-err', res.failed);
            status.classList.remove('is-busy');
            status.classList.toggle('is-err', res.failed);
            var label = res.failed ? (res.status || 'error') : T.done[0];
            statusT.innerHTML = bi([label + ' \u00b7 ' + secs + ' s', (res.failed ? '\u062e\u0637\u0623' : T.done[1]) + ' \u00b7 ' + secs + ' \u062b']);
            outWrap.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
          }).catch(function (err) {
            outWrap.hidden = false;
            outBody.classList.add('is-err');
            if (err && err.kind === 'busy') {
              outBody.textContent = T.busy[0] + '\n\n' + T.busy[1];
            } else {
              outBody.textContent = T.offline[0] + '\n\n' + T.offline[1];
            }
            status.classList.remove('is-busy');
            status.classList.add('is-err');
            statusT.innerHTML = bi(['Run failed', '\u0641\u0634\u0644 \u0627\u0644\u062a\u0634\u063a\u064a\u0644']);
          }).then(function () {
            runBtn.disabled = false;
          });
        });
      });
    }
  });

  function fallbackCopy(text, done) {
    var t = document.createElement('textarea');
    t.value = text;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); } catch (e) { }
    document.body.removeChild(t);
    done();
  }

  /* -------------------------------------------------------------- quizzes */
  document.querySelectorAll('.quiz').forEach(function (q) {
    var answer = parseInt(q.getAttribute('data-a'), 10);
    var opts = q.querySelectorAll('.qopt');
    var why = q.querySelector('.quiz-why');
    opts.forEach(function (btn, i) {
      btn.addEventListener('click', function () {
        opts.forEach(function (b) { b.disabled = true; });
        if (i === answer) btn.classList.add('is-ok');
        else {
          btn.classList.add('is-bad');
          if (opts[answer]) opts[answer].classList.add('is-ok');
        }
        if (why) why.hidden = false;
      });
    });
  });

  /* --------------------------------------------------------------- viz */
  var LABELS = {
    sum: ['Running total', '\u0627\u0644\u0645\u062c\u0645\u0648\u0639 \u0627\u0644\u062c\u0627\u0631\u064a'],
    max: ['Largest so far', '\u0623\u0643\u0628\u0631 \u0642\u064a\u0645\u0629 \u062d\u062a\u0651\u0649 \u0627\u0644\u0622\u0646'],
    min: ['Smallest so far', '\u0623\u0635\u063a\u0631 \u0642\u064a\u0645\u0629 \u062d\u062a\u0651\u0649 \u0627\u0644\u0622\u0646'],
    countEven: ['Even numbers counted', '\u0639\u062f\u062f \u0627\u0644\u0623\u0639\u062f\u0627\u062f \u0627\u0644\u0632\u0648\u062c\u064a\u0629'],
    search: ['Checks made', '\u0639\u062f\u062f \u0627\u0644\u0645\u0642\u0627\u0631\u0646\u0627\u062a']
  };

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function cellsFor(container, values) {
    var row = el('div', 'viz-arr');
    values.forEach(function (v, i) {
      var c = el('div', 'cell');
      c.innerHTML = '<span class="cell-v">' + v + '</span><span class="cell-i">' + i + '</span>';
      row.appendChild(c);
    });
    container.appendChild(row);
    return row;
  }

  function bar(container, buttons) {
    var b = el('div', 'viz-bar');
    var count = el('span', 'viz-count', '');
    buttons.forEach(function (btn) { b.appendChild(btn); });
    b.appendChild(count);
    container.appendChild(b);
    return count;
  }

  function mkBtn(label, cls) {
    var b = el('button', 'cbtn small ' + (cls || ''));
    b.type = 'button';
    b.innerHTML = bi(label);
    return b;
  }

  /* ---- stepper ---- */
  function stepper(node) {
    var values = JSON.parse(node.getAttribute('data-values') || '[]');
    var row = cellsFor(node, values);
    var prev = mkBtn(['\u2039 Back', '\u2039 \u0631\u062c\u0648\u0639'], 'ghost');
    var next = mkBtn(['Next \u203a', '\u0627\u0644\u062a\u0627\u0644\u064a \u203a'], 'run');
    var reset = mkBtn(['Reset', '\u0625\u0639\u0627\u062f\u0629'], 'ghost');
    var count = bar(node, [prev, next, reset]);
    var msg = el('p', 'viz-msg');
    node.appendChild(msg);
    var i = -1;
    function paint() {
      var cells = row.children;
      for (var k = 0; k < cells.length; k++) cells[k].classList.remove('is-cur');
      if (i >= 0 && i < cells.length) cells[i].classList.add('is-cur');
      var last = values.length - 1;
      var en, ar;
      if (i < 0) {
        en = 'The array holds ' + values.length + ' slots. Indices run from 0 to ' + last + '.';
        ar = '\u0627\u0644\u0645\u0635\u0641\u0648\u0641\u0629 \u062a\u062d\u062a\u0648\u064a ' + values.length + ' \u062e\u0627\u0646\u0627\u062a\u060c \u0648\u0627\u0644\u0641\u0647\u0627\u0631\u0633 \u0645\u0646 0 \u0625\u0644\u0649 ' + last + '.';
      } else {
        en = 'Index ' + i + ' holds ' + values[i] + '. Length is ' + values.length + ', so the last valid index is ' + last + '.';
        ar = '\u0627\u0644\u0641\u0647\u0631\u0633 ' + i + ' \u064a\u062d\u062a\u0648\u064a ' + values[i] + '. \u0627\u0644\u0637\u0648\u0644 ' + values.length + '\u060c \u0641\u0622\u062e\u0631 \u0641\u0647\u0631\u0633 \u0635\u0627\u0644\u062d \u0647\u0648 ' + last + '.';
      }
      msg.innerHTML = bi([en, ar]);
      count.textContent = (i + 1) + ' / ' + values.length;
    }
    next.addEventListener('click', function () { if (i < values.length - 1) { i++; paint(); } });
    prev.addEventListener('click', function () { if (i > -1) { i--; paint(); } });
    reset.addEventListener('click', function () { i = -1; paint(); });
    paint();
  }

  /* ---- loop trace ---- */
  function traceSteps(op, values, target) {
    var steps = [];
    var acc = op === 'sum' ? 0 : (op === 'countEven' ? 0 : (op === 'search' ? 0 : values[0]));
    var startAt = (op === 'max' || op === 'min') ? 1 : 0;
    if (op === 'max' || op === 'min') {
      steps.push({ i: 0, v: values[0], acc: values[0], note: ['start with the first value', '\u0627\u0628\u062f\u0623 \u0628\u0623\u0648\u0644 \u0642\u064a\u0645\u0629'], act: 'init' });
    }
    for (var i = startAt; i < values.length; i++) {
      var v = values[i];
      if (op === 'sum') { acc += v; steps.push({ i: i, v: v, acc: acc, act: 'add' }); }
      else if (op === 'max') {
        var took = v > acc;
        if (took) acc = v;
        steps.push({ i: i, v: v, acc: acc, act: took ? 'take' : 'keep' });
      } else if (op === 'min') {
        var took2 = v < acc;
        if (took2) acc = v;
        steps.push({ i: i, v: v, acc: acc, act: took2 ? 'take' : 'keep' });
      } else if (op === 'countEven') {
        var even = v % 2 === 0;
        if (even) acc++;
        steps.push({ i: i, v: v, acc: acc, act: even ? 'count' : 'skip' });
      } else if (op === 'search') {
        acc++;
        var hit = v === target;
        steps.push({ i: i, v: v, acc: acc, act: hit ? 'found' : 'miss' });
        if (hit) break;
      }
    }
    return { steps: steps, acc: acc };
  }

  function trace(node) {
    var values = JSON.parse(node.getAttribute('data-values') || '[]');
    var op = node.getAttribute('data-op') || 'sum';
    var target = parseInt(node.getAttribute('data-target') || '0', 10);
    var row = cellsFor(node, values);
    var sim = traceSteps(op, values, target);
    var next = mkBtn(['Step', '\u062e\u0637\u0648\u0629'], 'run');
    var all = mkBtn(['Run to the end', '\u0625\u0644\u0649 \u0627\u0644\u0646\u0647\u0627\u064a\u0629'], 'ghost');
    var reset = mkBtn(['Reset', '\u0625\u0639\u0627\u062f\u0629'], 'ghost');
    var count = bar(node, [next, all, reset]);

    var wrap = el('div', 'table-wrap');
    var table = el('table', 'tbl viz-tbl');
    var accLabel = LABELS[op] || LABELS.sum;
    table.innerHTML = '<thead><tr><th>i</th><th>a[i]</th><th>' +
      '<span class="en">' + accLabel[0] + '</span><span class="ar" lang="ar" dir="rtl">' + accLabel[1] + '</span>' +
      '</th><th><span class="en">what happens</span><span class="ar" lang="ar" dir="rtl">\u0645\u0627\u0630\u0627 \u064a\u062d\u062f\u062b</span></th></tr></thead><tbody></tbody>';
    wrap.appendChild(table);
    node.appendChild(wrap);
    var tbody = table.querySelector('tbody');
    var msg = el('p', 'viz-msg');
    node.appendChild(msg);

    var notes = {
      add: ['add a[i] to the total', '\u0623\u0636\u0641 a[i] \u0625\u0644\u0649 \u0627\u0644\u0645\u062c\u0645\u0648\u0639'],
      take: ['a[i] is bigger, keep it', '\u0627\u0644\u0642\u064a\u0645\u0629 \u0623\u0643\u0628\u0631\u060c \u0627\u062d\u062a\u0641\u0638 \u0628\u0647\u0627'],
      keep: ['not bigger, move on', '\u0644\u064a\u0633\u062a \u0623\u0643\u0628\u0631\u060c \u062a\u0627\u0628\u0639'],
      count: ['even, count it', '\u0639\u062f\u062f \u0632\u0648\u062c\u064a\u060c \u0627\u062d\u0633\u0628\u0647'],
      skip: ['odd, skip it', '\u0639\u062f\u062f \u0641\u0631\u062f\u064a\u060c \u062a\u062c\u0627\u0648\u0632\u0647'],
      found: ['equal to the target, stop', '\u064a\u0633\u0627\u0648\u064a \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u060c \u062a\u0648\u0642\u0641'],
      miss: ['not the target, continue', '\u0644\u064a\u0633 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u060c \u062a\u0627\u0628\u0639'],
      init: ['set the starting value', '\u0627\u0628\u062f\u0623 \u0628\u0647\u0630\u0647 \u0627\u0644\u0642\u064a\u0645\u0629']
    };
    if (op === 'min') {
      notes.take = ['a[i] is smaller, keep it', '\u0627\u0644\u0642\u064a\u0645\u0629 \u0623\u0635\u063a\u0631\u060c \u0627\u062d\u062a\u0641\u0638 \u0628\u0647\u0627'];
      notes.keep = ['not smaller, move on', '\u0644\u064a\u0633\u062a \u0623\u0635\u063a\u0631\u060c \u062a\u0627\u0628\u0639'];
    }

    var k = -1;
    function paint() {
      var cells = row.children;
      for (var c = 0; c < cells.length; c++) {
        cells[c].classList.remove('is-cur', 'is-hit', 'is-miss', 'is-done');
        if (k >= 0 && c < sim.steps[k].i) cells[c].classList.add('is-done');
      }
      if (k >= 0) {
        var st = sim.steps[k];
        cells[st.i].classList.add(st.act === 'found' ? 'is-hit' : (st.act === 'miss' ? 'is-miss' : 'is-cur'));
      }
      tbody.innerHTML = '';
      for (var s = 0; s <= k; s++) {
        var st2 = sim.steps[s];
        var tr = el('tr', s === k ? 'is-cur' : '');
        var note = notes[st2.act] || notes.add;
        tr.innerHTML = '<td>' + st2.i + '</td><td>' + st2.v + '</td><td>' + st2.acc + '</td>' +
          '<td><span class="en">' + note[0] + '</span><span class="ar" lang="ar" dir="rtl">' + note[1] + '</span></td>';
        tbody.appendChild(tr);
      }
      count.textContent = (k + 1) + ' / ' + sim.steps.length;
      var en, ar;
      if (k < 0) {
        en = 'Press Step to run one turn of the loop. Watch i, a[i], and the running value.';
        ar = '\u0627\u0636\u063a\u0637 \u062e\u0637\u0648\u0629 \u0644\u062a\u0646\u0641\u064a\u0630 \u062f\u0648\u0631\u0629 \u0648\u0627\u062d\u062f\u0629 \u0645\u0646 \u0627\u0644\u062d\u0644\u0642\u0629\u060c \u0648\u0631\u0627\u0642\u0628 i \u0648 a[i] \u0648\u0627\u0644\u0642\u064a\u0645\u0629 \u0627\u0644\u062c\u0627\u0631\u064a\u0629.';
      } else if (k === sim.steps.length - 1) {
        if (op === 'search') {
          var found = sim.steps[k].act === 'found';
          en = found ? ('Loop stopped: found ' + target + ' at index ' + sim.steps[k].i + ' after ' + (k + 1) + ' checks.')
                     : ('Loop finished: ' + target + ' is not in the array. The method returns -1.');
          ar = found ? ('\u062a\u0648\u0642\u0641\u062a \u0627\u0644\u062d\u0644\u0642\u0629: \u0648\u062c\u062f\u0646\u0627 ' + target + ' \u0639\u0646\u062f \u0627\u0644\u0641\u0647\u0631\u0633 ' + sim.steps[k].i + ' \u0628\u0639\u062f ' + (k + 1) + ' \u0645\u0642\u0627\u0631\u0646\u0627\u062a.')
                   : ('\u0627\u0646\u062a\u0647\u062a \u0627\u0644\u062d\u0644\u0642\u0629: ' + target + ' \u063a\u064a\u0631 \u0645\u0648\u062c\u0648\u062f. \u0627\u0644\u062f\u0627\u0644\u0629 \u062a\u0631\u062c\u0639 -1.');
        } else {
          en = 'The loop ends here. The final value is ' + sim.acc + '.';
          ar = '\u062a\u0646\u062a\u0647\u064a \u0627\u0644\u062d\u0644\u0642\u0629 \u0647\u0646\u0627. \u0627\u0644\u0642\u064a\u0645\u0629 \u0627\u0644\u0646\u0647\u0627\u0626\u064a\u0629 ' + sim.acc + '.';
        }
      } else {
        var cur = sim.steps[k];
        en = 'i = ' + cur.i + ', a[i] = ' + cur.v + ', value so far ' + cur.acc + '.';
        ar = 'i = ' + cur.i + '\u060c a[i] = ' + cur.v + '\u060c \u0627\u0644\u0642\u064a\u0645\u0629 \u062d\u062a\u0651\u0649 \u0627\u0644\u0622\u0646 ' + cur.acc + '.';
      }
      msg.innerHTML = bi([en, ar]);
    }
    next.addEventListener('click', function () { if (k < sim.steps.length - 1) { k++; paint(); } });
    all.addEventListener('click', function () { k = sim.steps.length - 1; paint(); });
    reset.addEventListener('click', function () { k = -1; paint(); });
    paint();
  }

  /* ---- bubble sort ---- */
  function bubble(node) {
    var values = JSON.parse(node.getAttribute('data-values') || '[]');
    var a = values.slice();
    var steps = [];
    var n = a.length;
    for (var pass = 0; pass < n - 1; pass++) {
      for (var i = 0; i < n - 1 - pass; i++) {
        steps.push({ type: 'cmp', i: i, pass: pass, arr: a.slice() });
        if (a[i] > a[i + 1]) {
          var t = a[i]; a[i] = a[i + 1]; a[i + 1] = t;
          steps.push({ type: 'swap', i: i, pass: pass, arr: a.slice() });
        }
      }
      steps.push({ type: 'pass', pass: pass, arr: a.slice() });
    }
    steps.push({ type: 'done', arr: a.slice() });

    var bars = el('div', 'viz-bars');
    node.appendChild(bars);
    var next = mkBtn(['Step', '\u062e\u0637\u0648\u0629'], 'run');
    var play = mkBtn(['Play', '\u0634\u063a\u0651\u0644'], 'ghost');
    var reset = mkBtn(['Reset', '\u0625\u0639\u0627\u062f\u0629'], 'ghost');
    var count = bar(node, [next, play, reset]);
    var msg = el('p', 'viz-msg');
    node.appendChild(msg);
    var k = -1, timer = null;
    var maxV = Math.max.apply(null, values);

    function draw(state, highlight) {
      bars.innerHTML = '';
      state.forEach(function (v, idx) {
        var b = el('div', 'vbar', String(v));
        b.style.height = Math.max(18, (v / maxV) * 100) + '%';
        if (highlight && highlight.indexOf(idx) >= 0) b.classList.add('is-swap');
        bars.appendChild(b);
      });
    }
    function paint() {
      if (k < 0) {
        draw(values, null);
        msg.innerHTML = bi(['Press Step to compare the first pair.',
          '\u0627\u0636\u063a\u0637 \u062e\u0637\u0648\u0629 \u0644\u0645\u0642\u0627\u0631\u0646\u0629 \u0623\u0648\u0644 \u0632\u0648\u062c.']);
        count.textContent = '0 / ' + steps.length;
        return;
      }
      var st = steps[k];
      var hl = null, en, ar;
      if (st.type === 'cmp') {
        hl = [st.i, st.i + 1];
        var bigger = st.arr[st.i] > st.arr[st.i + 1];
        en = 'Pass ' + st.pass + ': compare a[' + st.i + '] = ' + st.arr[st.i] + ' with a[' + (st.i + 1) + '] = ' + st.arr[st.i + 1] + '. ' +
          (bigger ? 'Out of order, swap them.' : 'Already in order, leave them.');
        ar = '\u0627\u0644\u062f\u0648\u0631 ' + st.pass + ': \u0642\u0627\u0631\u0646 a[' + st.i + '] = ' + st.arr[st.i] + ' \u0628\u0640 a[' + (st.i + 1) + '] = ' + st.arr[st.i + 1] + '. ' +
          (bigger ? '\u062a\u0631\u062a\u064a\u0628\u0647\u0645\u0627 \u062e\u0627\u0637\u0626\u060c \u0646\u0628\u062f\u0644\u0647\u0645\u0627.' : '\u0627\u0644\u062a\u0631\u062a\u064a\u0628 \u0635\u062d\u064a\u062d\u060c \u0646\u062a\u0631\u0643\u0647\u0645\u0627.');
      } else if (st.type === 'swap') {
        hl = [st.i, st.i + 1];
        en = 'Swap done. The array is now [' + st.arr.join(', ') + '].';
        ar = '\u062a\u0645 \u0627\u0644\u062a\u0628\u062f\u064a\u0644. \u0627\u0644\u0645\u0635\u0641\u0648\u0641\u0629 \u0627\u0644\u0622\u0646 [' + st.arr.join(', ') + '].';
      } else if (st.type === 'pass') {
        en = 'End of pass ' + st.pass + '. The largest value has moved to its place: [' + st.arr.join(', ') + '].';
        ar = '\u0646\u0647\u0627\u064a\u0629 \u0627\u0644\u062f\u0648\u0631 ' + st.pass + '. \u0623\u0643\u0628\u0631 \u0642\u064a\u0645\u0629 \u0648\u0635\u0644\u062a \u0645\u0643\u0627\u0646\u0647\u0627: [' + st.arr.join(', ') + '].';
      } else {
        en = 'Sorted: [' + st.arr.join(', ') + '].';
        ar = '\u062a\u0645 \u0627\u0644\u062a\u0631\u062a\u064a\u0628: [' + st.arr.join(', ') + '].';
      }
      draw(st.arr, hl);
      msg.innerHTML = bi([en, ar]);
      count.textContent = (k + 1) + ' / ' + steps.length;
    }
    next.addEventListener('click', function () { if (k < steps.length - 1) { k++; paint(); } });
    reset.addEventListener('click', function () {
      if (timer) { clearInterval(timer); timer = null; }
      k = -1; paint();
    });
    play.addEventListener('click', function () {
      if (timer) { clearInterval(timer); timer = null; return; }
      timer = setInterval(function () {
        if (k < steps.length - 1) { k++; paint(); }
        else { clearInterval(timer); timer = null; }
      }, 750);
    });
    paint();
  }

  document.querySelectorAll('.viz').forEach(function (node) {
    var kind = node.getAttribute('data-viz');
    try {
      if (kind === 'stepper') stepper(node);
      else if (kind === 'trace') trace(node);
      else if (kind === 'bubble') bubble(node);
    } catch (e) {
      node.innerHTML = '<p class="viz-msg">' + bi(['This figure could not load.', '\u062a\u0639\u0630\u0631 \u062a\u062d\u0645\u064a\u0644 \u0647\u0630\u0627 \u0627\u0644\u0631\u0633\u0645.']) + '</p>';
    }
  });

  /* ----------------------------------------------------------- lightbox */
  var lb = null;
  function closeLightbox() {
    if (lb) { lb.remove(); lb = null; document.body.style.overflow = ''; }
  }
  document.querySelectorAll('[data-zoom]').forEach(function (z) {
    z.addEventListener('click', function () {
      if (lb) return;
      var svg = z.querySelector('svg');
      if (!svg) return;
      lb = el('div', 'lightbox');
      var inner = el('div', 'lb-inner');
      inner.innerHTML = svg.outerHTML;
      var close = el('button', 'lightbox-close', '\u00d7');
      close.type = 'button';
      close.setAttribute('aria-label', 'Close');
      lb.appendChild(inner);
      lb.appendChild(close);
      lb.addEventListener('click', function (e) { if (e.target === lb || e.target === close) closeLightbox(); });
      document.body.appendChild(lb);
      document.body.style.overflow = 'hidden';
    });
  });
})();
