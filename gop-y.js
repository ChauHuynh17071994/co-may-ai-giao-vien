// Gửi góp ý và đếm lượt dùng về Google Form của Cô Mây. Không bao giờ gửi danh sách lớp, đề hay câu lệnh.
// form rỗng = chưa nối, mọi hàm trả về false. o = mã entry.* của 4 câu hỏi trong form.
const CM = { form: '1FAIpQLSf-UrKn113oWOg1laQzLhzmo_N6ur5iiFdSsyGaKn5i67riqA', o: { loai: 'entry.1747838682', trang: 'entry.1929145031', may: 'entry.969949538', noiDung: 'entry.1216580775' } };
CM.may = () => { // mã ngẫu nhiên, chỉ để đếm số người, không gắn với danh tính
  try {
    let m = localStorage.getItem('cm-may');
    if (!m) localStorage.setItem('cm-may', m = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''));
    return m;
  } catch { return 'khong-luu-duoc'; }
};
// Mở web một lần với ?khong-dem=1 thì máy đó không bị đếm nữa (máy của Cô Mây). Trình duyệt chạy tự động cũng không đếm.
CM.khongDem = () => {
  try {
    if (/[?&]khong-dem=1/.test(location.search)) localStorage.setItem('cm-khong-dem', '1');
    return navigator.webdriver || !!localStorage.getItem('cm-khong-dem');
  } catch { return !!navigator.webdriver; }
};
CM.gui = async (loai, noiDung = '') => {
  if (!CM.form) return false;
  if (loai !== 'góp ý' && CM.khongDem()) return false;
  const d = new URLSearchParams();
  d.set(CM.o.loai, loai); d.set(CM.o.trang, document.body.dataset.trang);
  d.set(CM.o.may, CM.may()); d.set(CM.o.noiDung, noiDung.slice(0, 3000));
  // no-cors: trình duyệt không cho đọc phản hồi, chỉ biết được khi mất mạng
  try { await fetch('https://docs.google.com/forms/d/e/' + CM.form + '/formResponse', { method: 'POST', mode: 'no-cors', keepalive: true, body: d }); return true; }
  catch { return false; }
};
// Nút chép không chạy (hay gặp khi mở link trong Zalo, Facebook): hiện sẵn chữ để chép tay
CM.hienChu = (t, m) => {
  document.getElementById('chep-tay')?.remove();
  const a = document.createElement('textarea');
  a.id = 'chep-tay'; a.readOnly = true; a.rows = 5; a.value = t; a.setAttribute('aria-label', 'Nội dung để chép tay');
  m.after(a); a.focus(); a.select();
  m.textContent = 'Trình duyệt chặn chép tự động. Thầy cô nhấn giữ vào ô dưới, chọn tất cả rồi chép.';
};
CM.noiGopY = (nut, bao, soan) => {
  nut.onclick = async () => {
    const t = soan();
    if (!t) { bao.textContent = 'Thầy cô ghi giúp ít nhất một ô.'; return; }
    nut.disabled = true; bao.textContent = 'Đang gửi…';
    const ok = await CM.gui('góp ý', t);
    nut.disabled = false;
    if (ok) bao.textContent = 'Đã gửi. Cảm ơn thầy cô, Cô Mây đọc từng góp ý.';
    else CM.hienChu(t, bao), bao.textContent = 'Chưa gửi được, có thể do mạng. Thầy cô thử lại, hoặc chép ô dưới gửi qua Zalo cho người đã gửi link.';
  };
};
// Mỗi lần mở trang: nơi bấm link, tỉnh thành ước lượng, loại máy. Không gửi địa chỉ IP.
CM.nguon = () => {
  const u = navigator.userAgent, q = new URLSearchParams(location.search);
  if (q.get('utm_source')) return q.get('utm_source').toLowerCase().slice(0, 40);
  if (q.has('fbclid') || /FBAN|FBAV|Messenger/.test(u)) return 'facebook';
  if (/Zalo/i.test(u)) return 'zalo';
  let h = '';
  try { h = new URL(document.referrer).hostname.replace(/^(www|m|l|lm)\./, ''); } catch {}
  if (!h) return 'trực tiếp';
  if (h === location.hostname) return 'trong web';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
  if (/(^|\.)(facebook\.com|messenger\.com)$/.test(h)) return 'facebook';
  if (/(^|\.)zalo\.me$/.test(h)) return 'zalo';
  if (/(^|\.)google\.[a-z.]+$/.test(h)) return 'google';
  if (/\.github\.io$/.test(h)) return 'link cũ';
  return h.slice(0, 60);
};
CM.truyCap = async () => {
  if (CM.khongDem() || location.hostname.endsWith('.github.io')) return; // link cũ sẽ chuyển sang địa chỉ mới rồi mới đếm
  const d = { tu: CM.nguon(), may: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? 'điện thoại' : 'máy tính' };
  try {
    const c = new AbortController(); setTimeout(() => c.abort(), 3000);
    const r = await fetch('/api/noi', { signal: c.signal });
    if (r.ok) Object.assign(d, await r.json());
  } catch {}
  CM.gui('truy cập', JSON.stringify(d));
};
// Hỏi một lần sau khi chép hoặc tải, không trả lời cũng dùng bình thường
CM.hoiXung = moc => {
  try { if (localStorage.getItem('cm-xung')) return; } catch { return; }
  if (!moc || CM.khongDem() || document.getElementById('hoi-xung')) return;
  const o = document.createElement('div'), t = document.createElement('p');
  o.id = 'hoi-xung'; o.setAttribute('role', 'group'); o.setAttribute('aria-label', 'Cô Mây xưng hô thế nào');
  o.style.cssText = 'margin:12px 0';
  t.style.cssText = 'margin:0 0 6px;font-size:15px';
  t.textContent = 'Để Cô Mây biết đang phục vụ ai, xin cho biết:';
  o.append(t);
  for (const [chu, gt] of [['Tôi là thầy', 'thầy'], ['Tôi là cô', 'cô'], ['Bỏ qua', '']]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = chu;
    b.style.cssText = 'width:auto;min-height:44px;margin:0 8px 8px 0;padding:6px 14px;font-size:15px;background:var(--bg);color:var(--vio);border:1.5px solid var(--vio)';
    b.onclick = () => {
      try { localStorage.setItem('cm-xung', gt || 'bỏ qua'); } catch {}
      if (gt) CM.gui('xưng hô', gt);
      o.replaceChildren(t); t.textContent = gt ? 'Cảm ơn ' + gt + '.' : 'Không sao, cảm ơn thầy cô.';
    };
    o.append(b);
  }
  moc.after(o);
};
CM.truyCap();
