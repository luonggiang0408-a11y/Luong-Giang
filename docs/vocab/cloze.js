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

  /* ---- Điền từ ngay trong trang "Ôn hôm nay": làm câu → tự chấm mức nhớ → lịch ôn cập nhật. Có Trước/Sau và viết lại. ---- */
  App.reviewMode = 'fc';
  App.cz = { qs: [], i: 0, started: false, skipped: 0, nMeaning: 0 };

  function answersOf(word) {
    const base = String(word || '').replace(/\([^)]*\)/g, ' ').replace(/\.{2,}|…/g, ' ');
    const out = [];
    base.split(/\s*=\s*|\s+\/\s+/).forEach((seg) => {
      seg = seg.trim();
      const sl = /(\w+)\/(\w+)(?:\/(\w+))?/.exec(seg);
      const list = sl ? [sl[1], sl[2], sl[3]].filter(Boolean).map((alt) => seg.replace(sl[0], alt)) : [seg];
      list.forEach((s) => {
        const toks = s.split(/\s+/).filter(Boolean), keep = [];
        toks.forEach((x, k) => { if (x === '+' || (toks[k - 1] === '+' && k === toks.length - 1) || PLACEHOLDER.has(x.toLowerCase())) return; keep.push(x); });   // bỏ "+ disease", sb, sth...
        const t = keep.join(' ').trim();
        if (t && !out.includes(t)) out.push(t);
      });
    });
    return out;
  }

  const newState = () => ({ hint: 0, last: '', status: 'idle', tries: 0, rated: null });   // status: idle | wrong | correct | revealed

  App.clozeBuild = function () {
    const pool = this.dueWords();   // từ đang đến hạn, xếp theo ngày hẹn
    const qs = []; let skipped = 0, nMeaning = 0;
    pool.forEach((w) => {
      let m = null, en = '', vi = '';
      if (w.example) {
        const parts = String(w.example).split(/\s*(?:→|=>|->)\s*/);
        en = (parts[0] || '').trim(); vi = (parts[1] || '').trim();
        m = en && findSpan(en, w.word);
      }
      if (m) { qs.push({ id: w.id, word: w.word, en, vi, before: en.slice(0, m.start), span: m.text, after: en.slice(m.end), example: w.example, alts: [m.text], st: newState() }); return; }
      // chưa có ví dụ phù hợp: hỏi theo nghĩa (đọc nghĩa tiếng Việt → viết từ tiếng Anh) để mọi từ cần ôn đều có câu hỏi
      const alts = answersOf(w.word);
      if (!alts.length || !w.meaning) { skipped++; return; }
      nMeaning++;
      qs.push({ id: w.id, word: w.word, kind: 'meaning', meaning: w.meaning, pos: w.pos, before: '', span: alts[0], after: '', alts, example: w.example || '', st: newState() });
    });
    Object.assign(this.cz, { qs, i: 0, skipped, nMeaning, started: true });
  };

  const cur = () => App.cz.qs[App.cz.i];

  // Vẽ vào #fcHost khi đang ở chế độ "Điền từ"
  App.czRender = function () {
    const el = UI.$('#fcHost'); if (!el) return;
    const Z = this.cz, t = SRS.today();
    if (!Z.started) this.clozeBuild();
    // Từ đã được chấm ở nơi khác hôm nay (Flashcard): hiện như đã chấm
    Z.qs.forEach((q) => { const w0 = this.byId(q.id); if (w0 && q.st.rated === null && !SRS.isNew(w0) && w0.lastReviewed === t && !SRS.isDue(w0, t)) { q.st.rated = w0.level; q.st.external = true; } });
    const info = UI.$('#fcInfo'); if (info) info.textContent = Z.qs.length && Z.i < Z.qs.length ? `· Câu ${Z.i + 1}/${Z.qs.length}` : '';
    const mix = Z.qs.length && Z.nMeaning ? `<p class="muted cz-note" style="margin:0 0 8px">${Z.qs.length - Z.nMeaning} câu điền từ vào ví dụ + ${Z.nMeaning} câu viết từ theo nghĩa (những từ chưa có ví dụ phù hợp) = ${Z.qs.length} từ cần ôn.</p>` : '';
    let h;
    if (!Z.qs.length) {
      h = `<div class="fcidle"><p>${this.dueWords().length ? 'Các từ cần ôn chưa có câu ví dụ phù hợp để làm bài điền từ. Hãy thêm ví dụ cho từ (cột “Ví dụ” trong Kho từ vựng) hoặc ôn bằng Flashcard.' : 'Không còn từ nào đến hạn hôm nay.'}</p><button class="btn" data-act="czRestart">Tải lại</button></div>`;
    } else if (Z.i >= Z.qs.length) {
      const done = Z.qs.filter((q) => q.st.status !== 'idle'), good = done.filter((q) => q.st.status === 'correct' && !q.st.hint).length, hinted = done.filter((q) => q.st.status === 'correct' && q.st.hint).length;
      const bad = Z.qs.filter((q) => q.st.status !== 'correct' && !q.st.external), rated = Z.qs.filter((q) => q.st.rated !== null).length;
      h = `<div class="czdone"><h3>Xong ${Z.qs.length} câu</h3>
        <div class="czstats"><div><b>${good}</b><small>đúng, không gợi ý</small></div><div><b>${hinted}</b><small>đúng, có gợi ý</small></div><div><b>${bad.length}</b><small>chưa đúng / bỏ qua</small></div></div>
        <p class="muted">Đã chấm mức nhớ cho ${rated}/${Z.qs.length} từ.${Z.skipped ? ` ${Z.skipped} từ không tạo được câu hỏi (thiếu nghĩa).` : ''}</p>
        <div class="row"><button class="btn" data-act="czPrev">◀ Quay lại câu cuối</button><button class="btn primary" data-act="czRestart">Làm các từ còn đến hạn</button></div></div>`;
    } else {
      const q = cur(), S = q.st, w1 = this.byId(q.id);
      const show = S.status === 'correct' || S.status === 'revealed';
      const blank = show ? `<b class="cz-ans ${S.status === 'correct' ? 'good' : 'bad'}">${UI.esc(q.span)}</b>` : '<span class="cz-blank">__________</span>';
      const hintLine = S.hint === 1 ? `Gợi ý: <b class="cz-h">${UI.esc(mask(q.span))}</b>` : S.hint >= 2 ? `Gợi ý: <b class="cz-h">${UI.esc(q.span)}</b>` : '';
      const lvLine = w1 && !SRS.isNew(w1) ? `<p class="fc-lv muted">Mốc hiện tại: ${SRS.LEVELS[w1.level].days} ngày · chấm lúc ${w1.lastReviewed ? SRS.fmt(w1.lastReviewed) : '—'}</p>` : '';
      const editable = S.status === 'idle' || S.status === 'wrong';
      let action;
      if (S.status === 'idle') action = `<div class="row"><button class="btn primary" data-act="czCheck">Kiểm tra</button></div>`;
      else if (S.status === 'wrong') action = `<div class="czfb bad">❌ Chưa đúng. Hãy viết lại hoặc bấm Gợi ý.</div>
        <div class="row"><button class="btn primary" data-act="czCheck">Kiểm tra lại</button><button class="btn" data-act="czReveal">👀 Xem đáp án</button></div>`;
      else action = `<div class="czfb ${S.status === 'correct' ? 'good' : 'bad'}">${S.status === 'correct' ? `✅ Chính xác!${S.tries > 1 ? ` (sau ${S.tries} lần viết)` : ''}` : `Đáp án: <b>${UI.esc(q.span)}</b>`}${q.word !== q.span ? ` <span class="muted">(từ vựng: ${UI.esc(q.word)})</span>` : ''}</div>
        <div class="row"><button class="btn sm" data-act="czSpeak">${I('volume', 15)} Nghe câu</button>${S.status === 'revealed' ? '<button class="btn sm ghost" data-act="czRetry">✏️ Viết lại</button>' : ''}<span class="muted">${S.rated !== null ? '' : 'Chọn mức nhớ của từ này:'}</span></div>
        ${S.rated !== null ? `<p class="rated">Đã đánh dấu: <span class="tag ${SRS.LEVELS[S.rated].cls}">${SRS.LEVELS[S.rated].short}</span>${w1 && w1.schedule[0] ? ` → nhắc lại ${SRS.fmtFull(w1.schedule[0])}` : ''}. Bấm mức khác để đổi.</p>` : ''}
        ${this.czRateHTML(q)}`;
      const box = q.kind === 'meaning'
        ? `<p class="cz-vi">Viết từ / cụm từ tiếng Anh có nghĩa:</p><p class="cz-en">${UI.esc(q.meaning)}${q.pos ? ` <span class="pos">${UI.esc(UI.posAbbr(q.pos))}</span>` : ''}</p><p class="cz-en">→ ${blank}${show && q.alts.length > 1 ? ` <span class="muted" style="font-weight:600">(hoặc: ${UI.esc(q.alts.slice(1).join(', '))})</span>` : ''}</p>`
        : `<p class="cz-en">${UI.esc(q.before)}${blank}${UI.esc(q.after)}</p>${q.vi ? `<p class="cz-vi">${UI.esc(q.vi)}</p>` : ''}`;
      h = `<div class="czbox">${box}</div>
        <div class="czin"><input id="czAns" placeholder="Câu trả lời" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" ${editable ? '' : 'disabled'} value="${UI.esc(S.last || '')}">
          ${editable ? `<button class="czhint" data-act="czHint">${S.hint === 0 ? 'Gợi ý' : S.hint === 1 ? 'Hiện đáp án' : 'Đã hiện'}</button>` : ''}</div>
        ${hintLine ? `<p class="cz-hl">${hintLine}</p>` : ''}
        ${lvLine}
        ${action}
        <div class="fc-nav"><button class="btn" data-act="czPrev" ${Z.i === 0 ? 'disabled' : ''}>◀ Trước</button><span class="muted">← → để chuyển câu</span><button class="btn" data-act="czNext">${Z.i === Z.qs.length - 1 ? 'Kết thúc' : 'Sau'} ▶</button></div>`;
    }
    el.innerHTML = `<div class="cz">${Z.i < Z.qs.length ? mix : ''}${h}</div>`;
    const a = UI.$('#czAns'); if (a && !a.disabled) { a.focus(); a.setSelectionRange(a.value.length, a.value.length); }
  };

  App.czRateHTML = function (q) {
    const t = SRS.today(), S = q.st;
    if (S.pickG == null) {
      return `<div class="rate">${SRS.GROUPS.map((g, i) => `<button class="lv ${g.cls} ${S.rated !== null && SRS.LEVELS[S.rated].group === i ? 'sel' : ''}" data-act="czGroup" data-g="${i}"><b>${g.emoji} ${i + 1}. ${g.short}</b><small>${SRS.DAYS[i * 2]}d · ${SRS.DAYS[i * 2 + 1]}d</small></button>`).join('')}</div>`;
    }
    const g = S.pickG;
    return `<div class="rate2 open">${[g * 2, g * 2 + 1].map((i, k) => `<button class="lv2 ${SRS.LEVELS[i].cls} ${S.rated === i ? 'sel' : ''}" data-act="czRate" data-lv="${i}"><b>${k + 1}. Sau ${SRS.LEVELS[i].days} ngày</b><small>${SRS.fmtFull(SRS.addDays(t, SRS.LEVELS[i].days))}</small></button>`).join('')}</div>
      <div class="row end"><button class="btn ghost" data-act="czBack">← Đổi nhóm (Backspace)</button></div>`;
  };

  const go = (i) => { const Z = App.cz; Z.i = Math.max(0, Math.min(Z.qs.length, i)); App.czRender(); };
  App.actions.reviewMode = function (el) { TTS.stop(); this.reviewMode = el.dataset.m; if (this.reviewMode === 'cz') this.cz.started = false; this.refresh(); };
  App.actions.czRestart = function () { this.cz.started = false; this.refresh(); };
  App.actions.czPrev = function () { go(this.cz.i - 1); };
  App.actions.czNext = function () { const q = cur(); if (q) q.st.pickG = null; go(this.cz.i + 1); };
  App.actions.czHint = function () {
    const q = cur(); if (!q || !(q.st.status === 'idle' || q.st.status === 'wrong') || q.st.hint >= 2) return;
    q.st.last = (UI.$('#czAns') || {}).value || ''; q.st.hint++; this.czRender();
  };
  App.actions.czCheck = function () {
    const q = cur(); if (!q) return;
    const val = (UI.$('#czAns') || {}).value || '';
    if (!val.trim()) { UI.toast('Hãy nhập câu trả lời hoặc bấm Gợi ý'); return; }
    q.st.last = val.trim(); q.st.tries++;
    q.st.status = (q.alts || [q.span]).some((a) => norm(a) === norm(val)) ? 'correct' : 'wrong';
    q.st.pickG = null;
    this.czRender();
  };
  App.actions.czReveal = function () { const q = cur(); if (!q) return; q.st.status = 'revealed'; q.st.pickG = null; this.czRender(); };
  App.actions.czRetry = function () { const q = cur(); if (!q) return; q.st.status = 'idle'; q.st.last = ''; q.st.pickG = null; this.czRender(); };
  App.actions.czSpeak = function () { const q = cur(); if (q) TTS.speakExample(q.example); };
  App.actions.czGroup = function (el) { const q = cur(); if (q) { q.st.pickG = +el.dataset.g; this.czRender(); } };
  App.actions.czBack = function () { const q = cur(); if (q) { q.st.pickG = null; this.czRender(); } };
  App.actions.czRate = function (el) {
    const q = cur(), w = q && this.byId(q.id); if (!w) return;
    const lv = +el.dataset.lv, t = SRS.today();
    // đổi mức đã chấm hôm nay (ở đây hoặc ở Flashcard): hoàn tác lần chấm trước rồi chấm lại, không đếm trùng
    if (q.st.rated !== null && w.lastReviewed === t) SRS.unrate(w, t);
    SRS.rate(w, lv, t); Store.save();
    q.st.rated = lv; q.st.external = false; q.st.pickG = null;
    UI.toast('“' + w.word + '” → ' + SRS.LEVELS[lv].short + ', nhắc lại ' + SRS.fmtFull(w.schedule[0]));
    this.cz.i = Math.min(this.cz.qs.length, this.cz.i + 1);
    this.refresh();   // cập nhật số liệu, bảng và biểu đồ bên cạnh
  };
  document.addEventListener('keydown', (e) => {
    if (App.tab !== 'review' || App.reviewMode !== 'cz') return;
    const q = cur();
    if (e.target.id === 'czAns') { if (e.key === 'Enter') { e.preventDefault(); App.actions.czCheck.call(App); } return; }
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    if (e.key === 'ArrowRight') { App.actions.czNext.call(App); return; }
    if (e.key === 'ArrowLeft') { App.actions.czPrev.call(App); return; }
    if (!q || !(q.st.status === 'correct' || q.st.status === 'revealed')) return;
    if (/^[1-5]$/.test(e.key) && q.st.pickG == null) App.actions.czGroup.call(App, { dataset: { g: +e.key - 1 } });
    else if (/^[12]$/.test(e.key) && q.st.pickG != null) App.actions.czRate.call(App, { dataset: { lv: q.st.pickG * 2 + (+e.key - 1) } });
    else if (e.key === 'Backspace' && q.st.pickG != null) { e.preventDefault(); App.actions.czBack.call(App); }
  });
  App.clozeFindSpan = findSpan; App.clozeMask = mask;
})();
