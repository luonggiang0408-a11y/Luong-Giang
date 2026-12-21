/* Theo dõi thời gian học + trang "Tiến độ": biểu đồ phút học, chuỗi ngày, lưới 90 ngày.
   Thời gian đo khi tab đang mở và bạn có thao tác (nghỉ > 60 giây thì ngừng đếm). Mỗi thiết bị ghi riêng rồi gộp, nên không đếm trùng.
   Số lượt ôn lấy từ lịch sử chấm mức nhớ của từng từ (có cả dữ liệu những ngày trước). */
const Track = {
  IDLE: 60000, last: Date.now(), pending: { fc: 0, cz: 0, other: 0 }, ticks: 0, dev: null,

  device() {
    if (this.dev) return this.dev;
    try { this.dev = localStorage.getItem('vocabApp.dev'); if (!this.dev) { this.dev = 'd' + Math.random().toString(36).slice(2, 8); localStorage.setItem('vocabApp.dev', this.dev); } }
    catch (e) { this.dev = 'dx'; }
    return this.dev;
  },

  init() {
    const touch = () => { this.last = Date.now(); };
    ['pointerdown', 'keydown', 'touchstart', 'scroll', 'wheel'].forEach((ev) => window.addEventListener(ev, touch, { passive: true, capture: true }));
    let mv = 0; window.addEventListener('mousemove', () => { const n = Date.now(); if (n - mv > 2000) { mv = n; touch(); } }, { passive: true });
    setInterval(() => this.tick(), 1000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(true); else touch(); });
    window.addEventListener('pagehide', () => this.flush(true));
  },

  kind() { return typeof App !== 'undefined' && App.tab === 'review' ? (App.reviewMode === 'cz' ? 'cz' : 'fc') : 'other'; },

  tick() {
    if (document.hidden || Date.now() - this.last > this.IDLE) return;
    if (typeof Store === 'undefined' || !Store.data || typeof App === 'undefined' || !App.booted) return;
    this.pending[this.kind()]++;
    if (++this.ticks % 15 === 0) this.flush(false);
  },

  // Ghi số giây đã đo vào dữ liệu. Chỉ lưu cục bộ; đẩy lên đám mây khi rời trang (hoặc cùng lần lưu kế tiếp).
  flush(push) {
    const p = this.pending;
    if (p.fc + p.cz + p.other > 0 && Store.data) {
      const A = Store.data.activity = Store.data.activity || {};
      const d = SRS.today(); A[d] = A[d] || {};
      const me = A[d][this.device()] = A[d][this.device()] || { fc: 0, cz: 0, other: 0 };
      me.fc += p.fc; me.cz += p.cz; me.other += p.other;
      this.pending = { fc: 0, cz: 0, other: 0 };
      try { localStorage.setItem(Store.KEY, JSON.stringify(Store.data)); } catch (e) { /* bỏ qua */ }
      if (push && typeof Cloud !== 'undefined') Cloud.schedule();
    }
  },

  /* ---------- Tổng hợp ---------- */
  secs(date) {   // giây học trong ngày, gộp mọi thiết bị (+ phần chưa ghi của máy này)
    const day = (Store.data.activity || {})[date] || {};
    const t = { fc: 0, cz: 0, other: 0 };
    Object.values(day).forEach((d) => { t.fc += d.fc || 0; t.cz += d.cz || 0; t.other += d.other || 0; });
    if (date === SRS.today()) { t.fc += this.pending.fc; t.cz += this.pending.cz; t.other += this.pending.other; }
    t.total = t.fc + t.cz + t.other;
    return t;
  },
  reviewMap() {   // ngày → số lượt chấm mức nhớ
    const m = {};
    (Store.data.words || []).forEach((w) => (w.history || []).forEach((h) => { m[h.date] = (m[h.date] || 0) + 1; }));
    return m;
  },
  fmtMin(sec) { const m = Math.round(sec / 60); return m >= 60 ? Math.floor(m / 60) + 'g ' + String(m % 60).padStart(2, '0') + 'p' : m + 'p'; },
};

(function () {
  const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const dowIdx = (s) => (SRS.parse(s).getDay() + 6) % 7;   // 0 = Thứ Hai
  const range = (n) => { const t = SRS.today(); return Array.from({ length: n }, (_, i) => SRS.addDays(t, i - n + 1)); };

  App.statTab = 'total';
  App.statSel = null;

  App.statData = function () {
    const rev = Track.reviewMap(), t = SRS.today();
    const info = (d) => { const s = Track.secs(d), r = rev[d] || 0; const v = r + Math.round(s.total / 60 * 2); return { d, r, s, v, active: r > 0 || s.total >= 120 }; };
    // chuỗi ngày: từ ngày đầu tiên có dữ liệu đến hôm nay
    const all = Object.keys(rev).concat(Object.keys(Store.data.activity || {})).sort();
    const first = all[0] || t;
    let cur = 0, longest = 0, run = 0;
    for (let d = first; d <= t; d = SRS.addDays(d, 1)) { if (info(d).active) { run++; longest = Math.max(longest, run); } else run = 0; }
    for (let d = t; d >= first; d = SRS.addDays(d, -1)) { if (info(d).active) cur++; else if (d === t) continue; else break; }
    return { info, cur, longest, first };
  };

  App.views.stats = function () {
    const t = SRS.today(), S = this.statData();
    const days90 = range(90).map(S.info);
    const days7 = range(7).map(S.info);
    const act90 = days90.filter((x) => x.active).length;
    const sec90 = days90.reduce((n, x) => n + x.s.total, 0);
    let totalSec = 0; Object.keys(Store.data.activity || {}).forEach((d) => { totalSec += Track.secs(d).total; });
    const kinds = { fc: 0, cz: 0, other: 0 }; days90.forEach((x) => { kinds.fc += x.s.fc; kinds.cz += x.s.cz; kinds.other += x.s.other; });
    const topKey = Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a])[0];
    const main = kinds[topKey] > 0 ? { fc: 'Flashcard', cz: 'Điền từ', other: 'Khác' }[topKey] : '—';
    const today = S.info(t), goal = (Store.data.settings.goalMin || 20), todayMin = today.s.total / 60;
    const week7 = days7.reduce((n, x) => n + x.r, 0);
    const due = this.dueWords().length;
    const trackStart = Object.keys(Store.data.activity || {}).sort()[0];
    // tuần này (T2 → CN)
    const mon = SRS.addDays(t, -dowIdx(t));
    const week = Array.from({ length: 7 }, (_, i) => S.info(SRS.addDays(mon, i)));

    // biểu đồ 7 ngày
    const val = (x) => (this.statTab === 'total' ? x.s.total : x.s[this.statTab]) / 60;
    const W = 560, H = 190, px = 34, top = 20, bot = 28;
    const vs = days7.map(val), mx = Math.max(5, ...vs);
    const X = (i) => px + i * ((W - 2 * px) / 6), Y = (v) => top + (H - top - bot) * (1 - v / mx);
    const pts = vs.map((v, i) => [X(i), Y(v)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const ticks = [0, mx / 2, mx].map((v) => `<g><line x1="${px}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" class="gl"/><text x="${px - 6}" y="${Y(v) + 4}" text-anchor="end">${Math.round(v)}</text></g>`).join('');
    const chart = `<svg class="schart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Phút học 7 ngày gần đây">${ticks}
      <path d="${line} L${X(6)} ${Y(0)} L${X(0)} ${Y(0)} Z" class="sa"/><path d="${line}" class="sl"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4"/><text x="${p[0]}" y="${H - 8}" text-anchor="middle">${SRS.fmt(days7[i].d)}</text>${vs[i] > 0 ? `<text x="${p[0]}" y="${p[1] - 9}" text-anchor="middle" class="sv">${Math.round(vs[i])}</text>` : ''}`).join('')}</svg>`;
    const tab = (k, l) => `<button class="seg ${this.statTab === k ? 'on' : ''}" data-act="statTab" data-k="${k}">${l}</button>`;

    // lưới 90 ngày: cột = tuần, hàng = thứ
    const startD = days90[0].d, pad = dowIdx(startD);
    const cells = [];
    for (let i = 0; i < pad; i++) cells.push(null);
    days90.forEach((x) => cells.push(x));
    const cols = Math.ceil(cells.length / 7);
    const lvl = (x) => (!x.active ? 0 : x.v <= 8 ? 1 : x.v <= 20 ? 2 : x.v <= 40 ? 3 : 4);
    const months = []; let lastM = '';
    for (let c = 0; c < cols; c++) { const x = cells.slice(c * 7, c * 7 + 7).find(Boolean); const m = x ? x.d.slice(5, 7) : ''; months.push(m !== lastM && x ? 'Tháng ' + (+m) : ''); if (x) lastM = m; }
    const sel = this.statSel ? S.info(this.statSel) : null;
    const heat = `<div class="heat"><div class="hm">${months.map((m) => `<span>${m}</span>`).join('')}</div>
      <div class="hrow"><div class="hd">${DOW.map((d, i) => `<span>${i % 2 === 0 ? d : ''}</span>`).join('')}</div>
      <div class="hg" style="grid-template-columns:repeat(${cols}, 1fr)">${(() => { const out = []; for (let c = 0; c < cols; c++) for (let r = 0; r < 7; r++) { const x = cells[c * 7 + r]; out.push(x ? `<button class="hc l${lvl(x)} ${x.d === t ? 'today' : ''} ${this.statSel === x.d ? 'sel' : ''}" data-act="statDay" data-d="${x.d}" title="${SRS.fmtFull(x.d)}: ${x.r} lượt ôn · ${Track.fmtMin(x.s.total)}"></button>` : '<span class="hc none"></span>'); } return out.join(''); })()}</div></div></div>`;

    const html = `
    <section class="kpis">
      <div class="kpi"><span class="kic">${I('bolt', 20)}</span><div><small>Chuỗi hiện tại</small><b>${S.cur} <em>ngày</em></b><small>Dài nhất: ${S.longest} ngày</small></div></div>
      <div class="kpi"><span class="kic b">${I('chart', 20)}</span><div><small>Thời gian học</small><b>${Track.fmtMin(totalSec)}</b><small>${trackStart ? 'Đo từ ' + SRS.fmtFull(trackStart) : 'Bắt đầu đo từ hôm nay'}</small></div></div>
      <div class="kpi"><span class="kic g">${I('check', 20)}</span><div><small>Lượt ôn 7 ngày qua</small><b>${week7} <em>lượt</em></b><small>Hôm nay: ${today.r} lượt</small></div></div>
      <div class="kpi"><span class="kic p">${I('repeat', 20)}</span><div><small>Hôm nay</small><b>${Math.round(todayMin)}<em>/${goal} phút</em></b>
        <div class="track goalbar"><i style="width:${Math.min(100, todayMin / goal * 100)}%"></i></div></div></div>
    </section>

    <section class="cols">
      <div class="panel">
        <div class="ph spread">${I('chart', 16)} <b>Phút học 7 ngày gần đây</b><span class="grow"></span>
          <div class="segs" style="margin:0">${tab('total', 'Tổng')}${tab('fc', 'Flashcard')}${tab('cz', 'Điền từ')}${tab('other', 'Khác')}</div></div>
        ${chart}
      </div>
      <div class="side2">
        <div class="panel">
          <div class="ph">${I('list', 16)} <b>Tuần này</b></div>
          <div class="week">${week.map((x, i) => `<div class="wd ${x.active ? 'on' : ''} ${x.d === t ? 'now' : ''}" title="${SRS.fmtFull(x.d)}: ${x.r} lượt ôn · ${Track.fmtMin(x.s.total)}"><span class="dot">${x.active ? I('check', 16) : ''}</span><small>${DOW[i]}</small></div>`).join('')}</div>
          <p class="muted" style="margin:10px 0 0">${today.active ? `Hôm nay bạn đã học ${Track.fmtMin(today.s.total)} và ôn ${today.r} lượt. Giữ chuỗi nhé!` : 'Hôm nay bạn chưa học. Ôn vài từ để giữ chuỗi ngày.'}</p>
          <label class="goal muted">Mục tiêu mỗi ngày <input id="goalMin" type="number" min="5" max="300" step="5" value="${goal}"> phút</label>
        </div>
        <div class="kpi alert" data-act="goReview"><span class="kic">${I('bolt', 20)}</span><div><b style="font-size:16px">${due} từ cần ôn hôm nay</b><small>${due ? 'Ôn ngay để giữ vững trí nhớ' : 'Bạn đã ôn xong hôm nay 🎉'}</small></div>${due ? '<button class="btn primary sm">Ôn ngay</button>' : ''}</div>
      </div>
    </section>

    <section class="panel">
      <div class="ph spread">${I('list', 16)} <b>Tiến độ 90 ngày</b><span class="grow"></span><span class="legend2">Ít <i class="hc l0"></i><i class="hc l1"></i><i class="hc l2"></i><i class="hc l3"></i><i class="hc l4"></i> Nhiều</span></div>
      <p class="muted" style="margin-top:0">Mỗi ô là một ngày, càng đậm là học càng nhiều. Bấm vào ô để xem chi tiết.</p>
      <div class="statgrid">
        ${heat}
        <div class="smalls">
          <div class="mini"><small>${I('list', 14)} Ngày có học</small><b>${act90}/90</b><div class="track"><i style="width:${act90 / 90 * 100}%"></i></div></div>
          <div class="mini"><small>${I('chart', 14)} Thời gian học (90 ngày)</small><b>${Track.fmtMin(sec90)}</b></div>
          <div class="mini"><small>${I('bolt', 14)} Chuỗi dài nhất</small><b>${S.longest} ngày</b></div>
          <div class="mini"><small>${I('sparkles', 14)} Hoạt động chính</small><b>${main}</b></div>
        </div>
      </div>
      ${sel ? `<p class="statsel"><b>${SRS.fmtFull(sel.d)}</b>: ${sel.r} lượt ôn · ${Track.fmtMin(sel.s.total)} học (Flashcard ${Track.fmtMin(sel.s.fc)}, Điền từ ${Track.fmtMin(sel.s.cz)}, Khác ${Track.fmtMin(sel.s.other)})</p>` : ''}
      <p class="muted" style="font-size:12.5px">Thời gian chỉ tính khi tab đang mở và bạn có thao tác (nghỉ quá 1 phút thì ngừng đếm). Những ngày trước khi bắt đầu đo chỉ có số lượt ôn.</p>
    </section>`;
    return { html, after() { const g = UI.$('#goalMin'); if (g) g.addEventListener('change', (e) => { Store.data.settings.goalMin = Math.max(5, Math.min(300, +e.target.value || 20)); Store.save(); this.refresh(); }); } };
  };

  App.actions.statTab = function (el) { this.statTab = el.dataset.k; this.refresh(); };
  App.actions.statDay = function (el) { this.statSel = this.statSel === el.dataset.d ? null : el.dataset.d; this.refresh(); };
  App.actions.goReview = function () { this.go('review'); };
  // làm mới số liệu định kỳ khi đang xem trang Tiến độ
  setInterval(() => { if (App.tab === 'stats' && !document.hidden && !(document.activeElement && document.activeElement.id === 'goalMin')) App.refresh(); }, 30000);
})();
