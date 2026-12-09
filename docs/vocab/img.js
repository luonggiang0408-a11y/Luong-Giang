/* Ảnh gợi nhớ cho từ vựng: tự tìm trên Wikipedia / Wikimedia Commons (miễn phí, không cần khoá API),
   chọn ảnh khác, tải ảnh từ máy hoặc dán đường dẫn. Ảnh lưu trong trường `image` của từ nên tự đồng bộ giữa các thiết bị. */
const Img = {
  // "put money away for a rainy day" → cụm tìm kiếm; bỏ sb/sth, phần trong ngoặc, phần sau dấu "/"
  clean(w) {
    return String(w || '').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/\b(sb|sth|st|something|someone|somewhere)\b/g, ' ')
      .replace(/\/.*$/, ' ').replace(/[^a-z' -]/g, ' ').replace(/\s+/g, ' ').trim();
  },

  async getJSON(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  },

  // Ảnh đại diện của các bài Wikipedia khớp từ khoá (rất phù hợp với danh từ cụ thể: scarf, necklace, engineer...)
  async wiki(q, n) {
    const j = await this.getJSON('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=' + (n || 8) +
      '&gsrsearch=' + encodeURIComponent(q) + '&prop=pageimages&piprop=thumbnail&pithumbsize=480');
    const pages = Object.values((j.query && j.query.pages) || {}).filter((p) => p.thumbnail && p.thumbnail.source);
    pages.sort((a, b) => a.index - b.index);
    return pages.map((p) => ({ url: p.thumbnail.source, title: p.title, src: 'Wikipedia' }));
  },

  // Ảnh trong kho Wikimedia Commons
  async commons(q, n) {
    const j = await this.getJSON('https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=' + (n || 8) +
      '&gsrsearch=' + encodeURIComponent(q) + '&prop=imageinfo&iiprop=url|mime&iiurlwidth=480');
    const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => a.index - b.index);
    return pages.map((p) => { const ii = (p.imageinfo || [])[0]; return ii && /^image\/(jpeg|png|webp)$/.test(ii.mime || '') && ii.thumburl ? { url: ii.thumburl, title: String(p.title || '').replace(/^File:/, ''), src: 'Commons' } : null; }).filter(Boolean);
  },

  async search(q) {
    q = String(q || '').trim();
    if (!q) return [];
    const out = [], seen = new Set();
    const add = (list) => list.forEach((x) => { if (!seen.has(x.url)) { seen.add(x.url); out.push(x); } });
    try { add(await this.wiki(q, 8)); } catch (e) { /* bỏ qua nguồn lỗi */ }
    try { add(await this.commons(q, 8)); } catch (e) { /* bỏ qua nguồn lỗi */ }
    return out;
  },

  // Chỉ danh từ cụ thể mới minh hoạ được bằng ảnh (trạng từ, tính từ, cụm động từ như altogether, go wrong... thì không).
  isConcrete(pos) { return /(^|[^a-z])(noun|n)([^a-z]|$)/i.test(String(pos || '')) && !/phrase|collocation|idiom/i.test(String(pos || '')); },

  // Tự chọn ảnh: chỉ nhận khi tiêu đề bài Wikipedia trùng đúng từ khoá (tránh gắn nhầm ảnh cho từ trừu tượng). Trả về '' nếu không chắc.
  async auto(word, pos) {
    const q = this.clean(word);
    if (!q || q.split(' ').length > 2 || (pos !== undefined && !this.isConcrete(pos))) return '';
    try {
      const list = await this.wiki(q, 5);
      const base = (t) => t.replace(/\s*\(.*\)$/, '').toLowerCase();
      const ok = [q, q + 's', q + 'es', q + 'ing', q.replace(/e$/, '') + 'ing'];
      const hit = list.find((x) => ok.includes(base(x.title)));   // chỉ nhận bài Wikipedia có tiêu đề đúng bằng từ khoá
      return hit ? hit.url : '';
    } catch (e) { return ''; }
  },

  // Thu nhỏ ảnh tải từ máy để lưu gọn trong dữ liệu đồng bộ
  fileToDataUrl(file, max) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error('Không đọc được ảnh'));
      fr.onload = () => {
        const im = new Image();
        im.onerror = () => reject(new Error('File không phải ảnh'));
        im.onload = () => {
          const k = Math.min(1, (max || 240) / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          resolve(c.toDataURL('image/jpeg', 0.6));
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  },

  // Hộp chọn ảnh: mở Google Hình ảnh → sao chép ảnh → dán (Ctrl+V) vào đây. onPick(url) nhận ảnh mới ('' = xoá ảnh).
  openPicker({ word, pos, current, onPick }) {
    const old = document.getElementById('imgModal'); if (old) old.remove();
    const el = document.createElement('div');
    el.id = 'imgModal'; el.className = 'modal';
    el.innerHTML = `<div class="modal-box wide imgpick">
      <div class="fc-top"><h3 style="margin:0">Ảnh gợi nhớ cho “${UI.esc(word)}”</h3><button class="icon" id="ipClose" title="Đóng">${I('x', 16)}</button></div>
      <div class="row"><input id="ipQ" placeholder="Từ khoá tiếng Anh" value="${UI.esc(this.clean(word) || word)}" style="flex:1;min-width:180px"><button class="btn primary" id="ipGoogle">${I('search', 15)} Mở Google Hình ảnh</button></div>
      <ol class="ipsteps"><li>Bấm <b>Mở Google Hình ảnh</b> (mở ở thẻ mới), chọn ảnh bạn thấy dễ nhớ.</li>
        <li>Bấm vào ảnh → chuột phải → <b>Sao chép hình ảnh</b> (điện thoại: giữ ảnh → Sao chép hoặc Lưu ảnh).</li>
        <li>Quay lại đây rồi nhấn <b>Ctrl+V</b> (hoặc kéo thả ảnh / bấm “Tải ảnh từ máy” nếu bạn đã lưu ảnh).</li></ol>
      <div id="ipDrop" class="ipdrop" tabindex="0">${I('plus', 20)}<span>Nhấn Ctrl+V để dán ảnh vào đây · hoặc kéo thả ảnh</span></div>
      <div class="row"><label class="btn">${I('plus', 14)} Tải ảnh từ máy<input type="file" id="ipFile" accept="image/*" hidden></label>
        <input id="ipUrl" placeholder="hoặc dán đường dẫn ảnh (https://...)" style="flex:1;min-width:200px"><button class="btn" id="ipUse">Dùng đường dẫn</button>
        ${current ? '<button class="btn danger" id="ipDel">Xoá ảnh</button>' : ''}</div>
      <details class="ipwiki"><summary>Gợi ý nhanh từ Wikipedia (chỉ hợp với danh từ cụ thể)</summary>
        <div class="row"><button class="btn sm" id="ipGo">Tìm gợi ý</button></div><div id="ipRes" class="ipgrid"></div></details></div>`;
    document.body.appendChild(el);
    const $ = (s) => el.querySelector(s);
    const onPaste = async (e) => {
      const items = Array.from((e.clipboardData || {}).items || []);
      const img = items.find((it) => it.type.startsWith('image/'));
      if (img) { e.preventDefault(); try { pick(await this.fileToDataUrl(img.getAsFile(), 240)); } catch (err) { UI.toast(err.message); } return; }
      const txt = (e.clipboardData && e.clipboardData.getData('text')) || '';
      if (/^https?:\/\//i.test(txt.trim()) && document.activeElement !== $('#ipQ')) { e.preventDefault(); pick(txt.trim()); }
    };
    const close = () => { document.removeEventListener('paste', onPaste); el.remove(); };
    const pick = (u) => { close(); onPick(u); };
    document.addEventListener('paste', onPaste);
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    $('#ipClose').onclick = close;
    $('#ipGoogle').onclick = () => { window.open('https://www.google.com/search?tbm=isch&q=' + encodeURIComponent($('#ipQ').value.trim() || word), '_blank', 'noopener'); $('#ipDrop').focus(); };
    $('#ipQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#ipGoogle').click(); } });
    const drop = $('#ipDrop');
    drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('on'));
    drop.addEventListener('drop', async (e) => {
      e.preventDefault(); drop.classList.remove('on');
      const f = e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) { try { pick(await this.fileToDataUrl(f, 240)); } catch (err) { UI.toast(err.message); } return; }
      const u = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text');
      if (/^https?:\/\//i.test(u || '')) pick(u.trim());
    });
    $('#ipFile').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { pick(await this.fileToDataUrl(f, 240)); } catch (err) { UI.toast(err.message); } };
    $('#ipUse').onclick = () => { const u = $('#ipUrl').value.trim(); if (/^https?:\/\//i.test(u)) pick(u); else UI.toast('Đường dẫn phải bắt đầu bằng http:// hoặc https://'); };
    const del = $('#ipDel'); if (del) del.onclick = () => pick('');
    $('#ipGo').onclick = async () => {
      const box = $('#ipRes'); box.innerHTML = '<span class="muted">Đang tìm...</span>';
      const list = await this.search($('#ipQ').value);
      box.innerHTML = list.length ? list.map((x, i) => `<button class="ipc" data-i="${i}" title="${UI.esc(x.title)} — ${x.src}"><img src="${UI.esc(x.url)}" alt="" referrerpolicy="no-referrer" loading="lazy"><small>${UI.esc(x.title)}</small></button>`).join('') : '<span class="muted">Không tìm thấy ảnh.</span>';
      box.querySelectorAll('.ipc').forEach((b) => { b.onclick = () => pick(list[+b.dataset.i].url); });
    };
  },
};
