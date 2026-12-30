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
CM.gui = async (loai, noiDung = '') => {
  if (!CM.form) return false;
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
