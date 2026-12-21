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

  /* ---- Điền từ ngay trong trang "Ôn hôm nay": làm câu → tự chấm mức nhớ → lịch ôn cập nhật ---- */
  App.reviewMode = 'fc';
  App.cz = { qs: [], i: 0, hint: 0, answered: false, ok: false, last: '', pickG: null, results: [], started: false, skipped: 0 };

  App.clozeBuild = function () {
    const pool = this.dueWords();   // từ đang đến hạn, xếp theo ngày hẹn
    const qs = []; let skipped = 0;
    pool.forEach((w) => {
      if (!w.example) { skipped++; return; }
      const parts = String(w.example).split(/\s*(?:→|=>|->)\s*/);
      const en = (parts[0] || '').trim(), vi = (parts[1] || '').trim();
      const m = en && findSpan(en, w.word);
      if (!m) { skipped++; return; }
      qs.push({ id: w.id, word: w.word, en, vi, before: en.slice(0, m.start), span: m.text, after: en.slice(m.end), example: w.example });
    });
    Object.assign(this.cz, { qs, i: 0, hint: 0, answered: false, ok: false, last: '', pickG: null, results: [], skipped, started: true });
  };

  // Vẽ vào #fcHost khi đang ở chế độ "Điền từ"
  App.czRender = function () {
    const el = UI.$('#fcHost'); if (!el) return;
    const Z = this.cz;
    if (!Z.started) this.clozeBuild();
    // Từ đã chấm trong Flashcard (hoặc nơi khác) hôm nay → coi như đã chấm, tự chuyển sang câu kế tiếp
    while (Z.i < Z.qs.length && !Z.answered) {
      const w0 = this.byId(Z.qs[Z.i].id);
      if (w0 && !SRS.isDue(w0, SRS.today()) && !SRS.isNew(w0)) { Z.results.push({ id: w0.id, word: w0.word, ok: true, hint: 0, lv: w0.level, auto: true }); Z.i++; } else break;
    }
    const info = UI.$('#fcInfo'); if (info) info.textContent = Z.qs.length && Z.i < Z.qs.length ? `· Câu ${Z.i + 1}/${Z.qs.length}` : '';
    let h;
    if (!Z.qs.length) {
      h = `<div class="fcidle"><p>${this.dueWords().length ? 'Các từ cần ôn chưa có câu ví dụ phù hợp để làm bài điền từ. Hãy thêm ví dụ cho từ (cột “Ví dụ” trong Kho từ vựng) hoặc ôn bằng Flashcard.' : 'Không còn từ nào đến hạn hôm nay.'}</p><button class="btn" data-act="czRestart">Tải lại</button></div>`;
    } else if (Z.i >= Z.qs.length) {
      const real = Z.results.filter((r) => !r.auto), auto = Z.results.length - real.length;
      const rated = Z.results.filter((r) => r.lv !== null).length, wrong = real.filter((r) => !r.ok);
      h = `<div class="czdone"><h3>Xong ${Z.qs.length} câu</h3>
        <div class="czstats"><div><b>${real.filter((r) => r.ok && !r.hint).length}</b><small>đúng, không gợi ý</small></div><div><b>${real.filter((r) => r.ok && r.hint).length}</b><small>đúng, có gợi ý</small></div><div><b>${wrong.length}</b><small>chưa đúng</small></div></div>
        <p class="muted">Đã chấm mức nhớ cho ${rated}/${Z.qs.length} từ${auto ? ` (${auto} từ đã chấm ở Flashcard)` : ''}.${Z.skipped ? ` ${Z.skipped} từ chưa có câu ví dụ phù hợp nên không có trong bài.` : ''}</p>
        <div class="row"><button class="btn primary" data-act="czRestart">Làm các từ còn đến hạn</button></div></div>`;
    } else {
      const q = Z.qs[Z.i];
      const blank = Z.answered ? `<b class="cz-ans ${Z.ok ? 'good' : 'bad'}">${UI.esc(q.span)}</b>` : '<span class="cz-blank">__________</span>';
      const w1 = this.byId(q.id);
      const lvLine = w1 && !SRS.isNew(w1) ? `<p class="fc-lv muted">Mốc hiện tại: ${SRS.LEVELS[w1.level].days} ngày · chấm lúc ${w1.lastReviewed ? SRS.fmt(w1.lastReviewed) : '—'}</p>` : '';
      const hintLine = Z.hint === 1 ? `Gợi ý: <b class="cz-h">${UI.esc(mask(q.span))}</b>` : Z.hint >= 2 ? `Gợi ý: <b class="cz-h">${UI.esc(q.span)}</b>` : '';
      h = `<div class="czbox"><p class="cz-en">${UI.esc(q.before)}${blank}${UI.esc(q.after)}</p>${q.vi ? `<p class="cz-vi">${UI.esc(q.vi)}</p>` : ''}</div>
        <div class="czin"><input id="czAns" placeholder="Câu trả lời" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${Z.answered ? 'disabled' : ''} value="${UI.esc(Z.last || '')}">
          ${Z.answered ? '' : `<button class="czhint" data-act="czHint">${Z.hint === 0 ? 'Gợi ý' : Z.hint === 1 ? 'Hiện đáp án' : 'Đã hiện'}</button>`}</div>
        ${hintLine ? `<p class="cz-hl">${hintLine}</p>` : ''}
        ${lvLine}
        ${Z.answered
          ? `<div class="czfb ${Z.ok ? 'good' : 'bad'}">${Z.ok ? '✅ Chính xác!' : `❌ Chưa đúng. Đáp án: <b>${UI.esc(q.span)}</b>`}${q.word !== q.span ? ` <span class="muted">(từ vựng: ${UI.esc(q.word)})</span>` : ''}</div>
             <div class="row"><button class="btn sm" data-act="czSpeak">${I('volume', 15)} Nghe câu</button><span class="muted">Chọn mức nhớ của từ này:</span></div>
             ${this.czRateHTML(Z, q)}`
          : `<div class="row"><button class="btn primary" data-act="czCheck">Kiểm tra</button><button class="btn ghost" data-act="czSkip">Bỏ qua</button></div>`}`;
    }
    el.innerHTML = `<div class="cz">${h}</div>`;
    if (!Z.answered && Z.qs.length && Z.i < Z.qs.length) { const a = UI.$('#czAns'); if (a) a.focus(); }
  };

  App.czRateHTML = function (Z, q) {
    const t = SRS.today();
    if (Z.pickG == null) {
      return `<div class="rate">${SRS.GROUPS.map((g, i) => `<button class="lv ${g.cls}" data-act="czGroup" data-g="${i}"><b>${g.emoji} ${i + 1}. ${g.short}</b><small>${SRS.DAYS[i * 2]}d · ${SRS.DAYS[i * 2 + 1]}d</small></button>`).join('')}</div>`;
    }
    const g = Z.pickG;
    return `<div class="rate2 open">${[g * 2, g * 2 + 1].map((i, k) => `<button class="lv2 ${SRS.LEVELS[i].cls}" data-act="czRate" data-lv="${i}"><b>${k + 1}. Sau ${SRS.LEVELS[i].days} ngày</b><small>${SRS.fmtFull(SRS.addDays(t, SRS.LEVELS[i].days))}</small></button>`).join('')}</div>
      <div class="row end"><button class="btn ghost" data-act="czBack">← Đổi nhóm (Backspace)</button></div>`;
  };

  const cur = () => App.cz.qs[App.cz.i];
  const advance = (lv) => {
    const Z = App.cz, q = cur();
    if (q) Z.results.push({ id: q.id, word: q.word, ok: Z.ok, hint: Z.hint, lv });
    Z.i++; Z.hint = 0; Z.answered = false; Z.ok = false; Z.last = ''; Z.pickG = null;
    App.refresh();   // cập nhật số liệu, bảng và biểu đồ ở bên cạnh
  };
  App.actions.reviewMode = function (el) { TTS.stop(); this.reviewMode = el.dataset.m; if (this.reviewMode === 'cz') this.cz.started = false; this.refresh(); };
  App.actions.czRestart = function () { this.cz.started = false; this.refresh(); };
  App.actions.czHint = function () { const Z = this.cz; if (Z.hint < 2 && !Z.answered) { Z.last = (UI.$('#czAns') || {}).value || ''; Z.hint++; this.czRender(); const a = UI.$('#czAns'); if (a) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); } } };
  App.actions.czCheck = function () {
    const Z = this.cz, q = cur(); if (!q || Z.answered) return;
    const val = (UI.$('#czAns') || {}).value || '';
    if (!val.trim()) { UI.toast('Hãy nhập câu trả lời hoặc bấm Gợi ý'); return; }
    Z.ok = norm(val) === norm(q.span); Z.answered = true; Z.last = val.trim(); Z.pickG = null;
    this.czRender();
  };
  App.actions.czSkip = function () { advance(null); };
  App.actions.czSpeak = function () { const q = cur(); if (q) TTS.speakExample(q.example); };
  App.actions.czGroup = function (el) { this.cz.pickG = +el.dataset.g; this.czRender(); };
  App.actions.czBack = function () { this.cz.pickG = null; this.czRender(); };
  App.actions.czRate = function (el) {
    const q = cur(), w = q && this.byId(q.id); if (!w) return;
    const lv = +el.dataset.lv;
    SRS.rate(w, lv, SRS.today()); Store.save();
    UI.toast('“' + w.word + '” → ' + SRS.LEVELS[lv].short + ', nhắc lại ' + SRS.fmtFull(w.schedule[0]));
    advance(lv);
  };
  document.addEventListener('keydown', (e) => {
    if (App.tab !== 'review' || App.reviewMode !== 'cz') return;
    const Z = App.cz;
    if (e.target.id === 'czAns') { if (e.key === 'Enter') { e.preventDefault(); App.actions.czCheck.call(App); } return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '') || !Z.answered) return;
    if (/^[1-5]$/.test(e.key) && Z.pickG == null) App.actions.czGroup.call(App, { dataset: { g: +e.key - 1 } });
    else if (/^[12]$/.test(e.key) && Z.pickG != null) App.actions.czRate.call(App, { dataset: { lv: Z.pickG * 2 + (+e.key - 1) } });
    else if (e.key === 'Backspace' && Z.pickG != null) { e.preventDefault(); App.actions.czBack.call(App); }
  });
  App.clozeFindSpan = findSpan; App.clozeMask = mask;
})();
