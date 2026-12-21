/* Bài tập điền từ: lấy câu ví dụ của các từ cần ôn, thay từ bằng chỗ trống. Gợi ý 2 mức: (1) c_u_i_  (2) cả từ. */
(function () {
  const FILLER = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'with', 'for', 'from', 'up', 'out', 'off', 'by', 'as', 'and', 'or', 'into', 'over', 'about']);
  const PLACEHOLDER = new Set(['v', 'n', '0', 'sb', 'sth', 'st', 'something', 'someone', 'somebody', 'somewhere', 'place', '+', 'n/ving', 'ving']);
  const POSS = ['my', 'your', 'his', 'her', 'our', 'their', 'its', 'one\'s'];
  const IRREG = {
    get: ['got', 'gotten', 'gets', 'getting'], go: ['went', 'gone', 'goes', 'going'], take: ['took', 'taken', 'takes', 'taking'], break: ['broke', 'broken', 'breaks', 'breaking'],
    become: ['became', 'becomes', 'becoming'], come: ['came', 'comes', 'coming'], have: ['has', 'had', 'having'], make: ['made', 'makes', 'making'], give: ['gave', 'given', 'gives', 'giving'], pay: ['paid', 'pays', 'paying'],
    feel: ['felt', 'feels', 'feeling'], see: ['saw', 'seen', 'sees', 'seeing'], do: ['did', 'done', 'does', 'doing'], bleed: ['bled', 'bleeds', 'bleeding'], put: ['puts', 'putting'],
    cut: ['cuts', 'cutting'], hurt: ['hurts', 'hurting'], pick: ['picked', 'picks', 'picking'], owe: ['owed', 'owes', 'owing'], be: ['is', 'are', 'was', 'were', 'been', 'being', 'am'],
    find: ['found', 'finds', 'finding'], keep: ['kept', 'keeps', 'keeping'], think: ['thought', 'thinks', 'thinking'], say: ['said', 'says', 'saying'], tell: ['told', 'tells', 'telling'],
    leave: ['left', 'leaves', 'leaving'], buy: ['bought', 'buys', 'buying'], bring: ['brought', 'brings', 'bringing'], run: ['ran', 'runs', 'running'], begin: ['began', 'begun', 'begins', 'beginning'],
    meet: ['met', 'meets', 'meeting'], know: ['knew', 'known', 'knows', 'knowing'], learn: ['learnt', 'learned', 'learns', 'learning'], spend: ['spent', 'spends', 'spending'],
    lose: ['lost', 'loses', 'losing'], fall: ['fell', 'fallen', 'falls', 'falling'], write: ['wrote', 'written', 'writes', 'writing'], speak: ['spoke', 'spoken', 'speaks', 'speaking'],
    stand: ['stood', 'stands', 'standing'], understand: ['understood', 'understands', 'understanding'], sit: ['sat', 'sits', 'sitting'], win: ['won', 'wins', 'winning'], grow: ['grew', 'grown', 'grows', 'growing'],
  };
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function variants(t) {
    t = t.toLowerCase();
    if (POSS.includes(t)) return POSS.slice();
    if (t === 'around') return ['around', 'round'];
    const out = new Set([t]);
    if (t.length >= 2 && !FILLER.has(t)) {
      if (t.length > 3 && t.endsWith('s')) { out.add(t.slice(0, -1)); variants(t.slice(0, -1)).forEach((x) => out.add(x)); }
      ['s', 'es', 'ed', 'd', 'ing'].forEach((e) => out.add(t + e));
      if (t.endsWith('e')) out.add(t.slice(0, -1) + 'ing');
      if (t.endsWith('y')) { out.add(t.slice(0, -1) + 'ies'); out.add(t.slice(0, -1) + 'ied'); }
      const l = t[t.length - 1]; out.add(t + l + 'ed'); out.add(t + l + 'ing');
      (IRREG[t] || []).forEach((x) => out.add(x));
    }
    return Array.from(out);
  }

  // Tìm cụm từ vựng trong câu ví dụ (chấp nhận chia động từ / số nhiều, chen vài từ vào chỗ sb/sth). Trả về {start,end,text} hoặc null.
  function findSpan(sentence, word) {
    const base = String(word || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\.{2,}|…/g, ' sb ');
    const rawList = [];
    base.split(/\s*=\s*/).forEach((seg) => {
      seg = seg.trim();
      const sl = /(\w+)\s*\/\s*(\w+)(?:\s*\/\s*(\w+))?/.exec(seg);
      if (sl) [sl[1], sl[2], sl[3]].filter(Boolean).forEach((alt) => rawList.push(seg.replace(sl[0], alt)));
      else if (seg) rawList.push(seg);
    });
    for (const r of rawList) {
      const toks = r.split(/\s+/).filter(Boolean);
      let parts = [];
      toks.forEach((t, k) => {
        const doBeforePh = t === 'do' && toks[k - 1] === 'to' && (k === toks.length - 1 || PLACEHOLDER.has(toks[k + 1]));   // "to do st" → chỉ giữ "to"
        parts.push(PLACEHOLDER.has(t) || t === '+' || doBeforePh ? null : t);
      });
      while (parts.length && parts[0] === null) parts.shift();
      while (parts.length && parts[parts.length - 1] === null) parts.pop();
      if (!parts.length) continue;
      // Chia cụm thành các đoạn cố định (ngăn cách bởi sb/sth...). Cả cụm phải có trong câu, nhưng chỗ trống chỉ là đoạn dài nhất,
      // để người học không phải gõ cả tân ngữ (vd. "show sb round sth" → chỗ trống là "shows ... round" chỉ lấy đoạn dài nhất).
      const segs = [];
      parts.forEach((t) => { if (t === null) segs.push(null); else if (!segs.length || segs[segs.length - 1] === null) segs.push([t]); else segs[segs.length - 1].push(t); });
      const real = segs.filter((x) => x !== null);
      const gap = '(?:\\s+(?:not|never|always|also|just|still|really|well|my|your|his|her|our|their|the|a|an|some))?\\s+';
      let re = '';
      segs.forEach((sg, k) => {
        if (sg === null) { re += '\\s+(?:\\S+\\s+){0,3}?'; return; }
        const body = sg.map((t) => '(?:' + variants(t).map(esc).join('|') + ')').join(gap);
        re += (k > 0 && segs[k - 1] !== null ? gap : '') + '(' + body + ')';
      });
      let m;
      try { m = new RegExp('(?<![A-Za-z\'])' + re + '(?![A-Za-z])', 'id').exec(sentence); } catch (e) { m = null; }
      if (m) {
        let best = 0;
        real.forEach((sg, k) => { if (sg.length > real[best].length) best = k; });
        const [a, b] = m.indices[best + 1];
        return { start: a, end: b, text: sentence.slice(a, b) };
      }
    }
    return null;
  }

  // cousin → c_u_i_ (giữ chữ ở vị trí lẻ, che chữ ở vị trí chẵn; chỉ đếm chữ cái)
  function mask(s) {
    let k = 0;
    return Array.from(s).map((ch) => (/[A-Za-z]/.test(ch) ? (k++ % 2 === 0 ? ch : '_') : ch)).join('');
  }
  const norm = (s) => String(s || '').toLowerCase().replace(/[’‘]/g, '\'').replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();

  App.cz = { qs: [], i: 0, hint: 0, answered: false, ok: false, results: [], src: 'today', started: false, skipped: 0 };

  App.clozeBuild = function () {
    const t = SRS.today();
    let pool = this.todayWords ? this.todayWords() : this.words().filter((w) => SRS.isDue(w, t));
    if (this.cz.src === 'all') pool = UI.shuffle(this.words().filter((w) => w.example)).slice(0, 30);
    const qs = []; let skipped = 0;
    pool.forEach((w) => {
      if (!w.example) { skipped++; return; }
      const parts = String(w.example).split(/\s*(?:→|=>|->)\s*/);
      const en = (parts[0] || '').trim(), vi = (parts[1] || '').trim();
      const m = en && findSpan(en, w.word);
      if (!m) { skipped++; return; }
      qs.push({ id: w.id, word: w.word, en, vi, before: en.slice(0, m.start), span: m.text, after: en.slice(m.end), example: w.example });
    });
    this.cz = Object.assign(this.cz, { qs: UI.shuffle(qs), i: 0, hint: 0, answered: false, ok: false, results: [], skipped, started: true });
  };

  App.views.cloze = function () {
    const Z = this.cz;
    if (!Z.started) this.clozeBuild();
    const seg = (k, label) => `<button class="seg ${Z.src === k ? 'on' : ''}" data-act="czSrc" data-s="${k}">${label}</button>`;
    let body;
    if (!Z.qs.length) {
      body = `<div class="empty">Chưa có câu ví dụ nào để làm bài. Hãy thêm <b>ví dụ</b> cho từ vựng (cột “Ví dụ” trong Kho từ vựng) hoặc chọn “Tất cả từ”.</div>`;
    } else if (Z.i >= Z.qs.length) {
      const good = Z.results.filter((r) => r.ok && !r.hint).length, hinted = Z.results.filter((r) => r.ok && r.hint).length, bad = Z.results.filter((r) => !r.ok);
      body = `<div class="czdone"><h3>Hoàn thành ${Z.qs.length} câu</h3>
        <div class="czstats"><div><b>${good}</b><small>đúng, không gợi ý</small></div><div><b>${hinted}</b><small>đúng, có gợi ý</small></div><div><b>${bad.length}</b><small>chưa đúng</small></div></div>
        ${bad.length ? `<p class="muted">Cần ôn lại: ${bad.map((r) => `<span class="chip warn">${UI.esc(r.word)}</span>`).join(' ')}</p>` : '<p class="muted">Tuyệt vời! Bạn làm đúng hết.</p>'}
        <div class="row"><button class="btn primary" data-act="czRestart">Làm lại từ đầu</button>${bad.length ? '<button class="btn" data-act="czRedo">Làm lại các câu sai</button>' : ''}</div></div>`;
    } else {
      const q = Z.qs[Z.i];
      const blank = Z.answered ? `<b class="cz-ans ${Z.ok ? 'good' : 'bad'}">${UI.esc(q.span)}</b>` : '<span class="cz-blank">__________</span>';
      const hintLine = Z.hint === 1 ? `Gợi ý: <b class="cz-h">${UI.esc(mask(q.span))}</b>` : Z.hint >= 2 ? `Gợi ý: <b class="cz-h">${UI.esc(q.span)}</b>` : '';
      body = `<div class="czbox"><p class="cz-en">${UI.esc(q.before)}${blank}${UI.esc(q.after)}</p>${q.vi ? `<p class="cz-vi">${UI.esc(q.vi)}</p>` : ''}</div>
        <div class="czin"><input id="czAns" placeholder="Câu trả lời" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${Z.answered ? 'disabled' : ''} value="${Z.answered ? UI.esc(Z.last || '') : ''}">
          ${Z.answered ? '' : `<button class="czhint" data-act="czHint">${Z.hint === 0 ? 'Gợi ý' : Z.hint === 1 ? 'Hiện đáp án' : 'Đã hiện'}</button>`}</div>
        ${hintLine ? `<p class="cz-hl">${hintLine}</p>` : ''}
        ${Z.answered
          ? `<div class="czfb ${Z.ok ? 'good' : 'bad'}">${Z.ok ? '✅ Chính xác!' : `❌ Chưa đúng. Đáp án: <b>${UI.esc(q.span)}</b>`}${q.word !== q.span ? ` <span class="muted">(từ vựng: ${UI.esc(q.word)})</span>` : ''}</div>
             <div class="row"><button class="btn" data-act="czSpeak">${I('volume', 15)} Nghe câu</button><button class="btn primary" data-act="czNext">${Z.i === Z.qs.length - 1 ? 'Xem kết quả' : 'Câu tiếp theo'} ▶</button></div>`
          : `<div class="row"><button class="btn primary" data-act="czCheck">Kiểm tra</button><button class="btn ghost" data-act="czSkip">Bỏ qua</button></div>`}`;
    }
    const html = `<section class="panel cz">
      <div class="ph spread">${I('pen', 16)} <b>Điền từ còn thiếu vào chỗ trống</b>
        ${Z.qs.length && Z.i < Z.qs.length ? `<span class="muted">Câu ${Z.i + 1}/${Z.qs.length}</span>` : ''}
        <span class="grow"></span><div class="segs">${seg('today', 'Từ cần ôn hôm nay')}${seg('all', 'Tất cả từ (30 câu ngẫu nhiên)')}</div></div>
      ${Z.qs.length && Z.i < Z.qs.length ? `<div class="track"><i style="width:${Z.i / Z.qs.length * 100}%"></i></div>` : ''}
      ${body}
      ${Z.skipped ? `<p class="muted cz-note">${Z.skipped} từ chưa có câu ví dụ phù hợp nên không có trong bài tập.</p>` : ''}
    </section>`;
    return { html, after() { const el = UI.$('#czAns'); if (el && !Z.answered) el.focus(); } };
  };

  const cur = () => App.cz.qs[App.cz.i];
  App.actions.czSrc = function (el) { this.cz.src = el.dataset.s; this.cz.started = false; this.render(); };
  App.actions.czRestart = function () { this.cz.started = false; this.render(); };
  App.actions.czRedo = function () {
    const wrong = this.cz.results.filter((r) => !r.ok).map((r) => r.id);
    const qs = this.cz.qs.filter((q) => wrong.includes(q.id));
    Object.assign(this.cz, { qs: UI.shuffle(qs), i: 0, hint: 0, answered: false, ok: false, results: [] }); this.render();
  };
  App.actions.czHint = function () { if (this.cz.hint < 2 && !this.cz.answered) { this.cz.hint++; const v = (UI.$('#czAns') || {}).value || ''; this.render(); const el = UI.$('#czAns'); if (el) { el.value = v; el.focus(); } } };
  App.actions.czCheck = function () {
    const Z = this.cz, q = cur(); if (!q || Z.answered) return;
    const val = (UI.$('#czAns') || {}).value || '';
    if (!val.trim()) { UI.toast('Hãy nhập câu trả lời hoặc bấm Gợi ý'); return; }
    Z.ok = norm(val) === norm(q.span);
    Z.answered = true; Z.last = val.trim();
    Z.results.push({ id: q.id, word: q.word, ok: Z.ok, hint: Z.hint });
    this.render();
  };
  App.actions.czSkip = function () { const Z = this.cz, q = cur(); if (!q) return; Z.results.push({ id: q.id, word: q.word, ok: false, hint: Z.hint }); Z.i++; Z.hint = 0; Z.answered = false; Z.last = ''; this.render(); };
  App.actions.czNext = function () { const Z = this.cz; Z.i++; Z.hint = 0; Z.answered = false; Z.last = ''; this.render(); window.scrollTo(0, 0); };
  App.actions.czSpeak = function () { const q = cur(); if (q) TTS.speakExample(q.example); };
  document.addEventListener('keydown', (e) => {
    if (App.tab !== 'cloze') return;
    if (e.key === 'Enter' && (e.target.id === 'czAns')) { e.preventDefault(); App.actions.czCheck.call(App); }
    else if (e.key === 'Enter' && App.cz.answered && !/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName)) { App.actions.czNext.call(App); }
  });
  App.clozeFindSpan = findSpan; App.clozeMask = mask;
})();
