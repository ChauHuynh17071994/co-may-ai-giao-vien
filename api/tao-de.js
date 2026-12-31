// Soạn đề bằng Claude rồi cho AI giải lại độc lập để soát đáp án. Trả về từng dòng JSON (NDJSON) để trang hiện đề ngay khi soạn xong.
// Biến môi trường trên Vercel: ANTHROPIC_API_KEY (bắt buộc), MO_HINH, LUOT_MOI_MAY, LUOT_MOI_MANG, LUOT_TOI_DA.
const Anthropic = require('@anthropic-ai/sdk').default;
const { createHash, randomInt } = require('node:crypto');
const L = require('../tao-de/lenh.js');

const MO_HINH = process.env.MO_HINH || 'claude-haiku-5-5';
const HAN = { may: +process.env.LUOT_MOI_MAY || 5, mang: +process.env.LUOT_MOI_MANG || 40, tong: +process.env.LUOT_TOI_DA || 200 };
const TOI_DA_MS = 285_000; // Vercel ngắt ở 300 giây

// Đếm trong bộ nhớ, theo ngày. Mỗi máy chủ đếm riêng nên chỉ là chặn mềm; chặn cứng là số tiền nạp trước ở Anthropic.
let ngay = '', dem = new Map();
function giuLuot(khoa) {
  const n = new Date().toISOString().slice(0, 10);
  if (n !== ngay) { ngay = n; dem = new Map(); }
  const het = khoa.find(([k, max]) => (dem.get(k) || 0) >= max);
  if (het) return het[0].split(':')[0];
  for (const [k] of khoa) dem.set(k, (dem.get(k) || 0) + 1);
  return null;
}
const traLuot = khoa => { for (const [k] of khoa) if (dem.get(k)) dem.set(k, dem.get(k) - 1); };

const chu = { type: 'string' }, muc = { type: 'string', enum: ['Biết', 'Hiểu', 'Vận dụng'] };
const vat = p => ({ type: 'object', properties: p, required: Object.keys(p), additionalProperties: false });
const mang = items => ({ type: 'array', items });
const MAU_DE = vat({
  phan1: mang(vat({ cau: chu, phuong_an: mang(chu), loi_giai: chu, dap_an: { type: 'string', enum: ['A', 'B', 'C', 'D'] }, muc })),
  phan2: mang(vat({ cau: chu, y: mang(vat({ noi_dung: chu, loi_giai: chu, dung: { type: 'boolean' } })), muc })),
  phan3: mang(vat({ cau: chu, loi_giai: chu, dap_so: chu, muc })),
  phan4: mang(vat({ cau: chu, loi_giai: chu, diem: { type: 'number' }, muc })),
});
const MAU_SOAT = vat({
  phan1: mang(vat({ cau: { type: 'integer' }, giai: chu, chon: { type: 'string', enum: ['A', 'B', 'C', 'D', 'không có', 'nhiều hơn một'] } })),
  phan2: mang(vat({ cau: { type: 'integer' }, y: mang(vat({ giai: chu, dung: { type: 'boolean' } })) })),
  phan3: mang(vat({ cau: { type: 'integer' }, giai: chu, dap_so: chu })),
  phan4: mang(vat({ cau: { type: 'integer' }, kiem: chu, dung: { type: 'boolean' } })),
  loi_khac: mang(vat({ phan: { type: 'string', enum: ['I', 'II', 'III', 'IV'] }, cau: { type: 'integer' }, van_de: chu })),
});
const LUAT_SOAT = `Bạn là người phản biện đề kiểm tra của Việt Nam. Đề dưới đây chưa kèm đáp án phần I, II, III. Tự giải từng câu, ghi lời giải thật ngắn rồi mới ghi kết quả.
- Phần I: thử cả bốn phương án. Không phương án nào đúng thì ghi "không có", hơn một phương án đúng thì ghi "nhiều hơn một".
- Phần II: xét riêng từng ý, đủ và đúng thứ tự.
- Phần III: đáp số là một số.
- Phần IV: đề có kèm lời giải; kiểm từng bước và điểm từng bước có cộng đúng điểm của câu không. dung = false khi lời giải sai.
- loi_khac: chỉ ghi lỗi thật khác, như câu ngoài phạm vi, thiếu giả thiết, số liệu vô lí. Không có thì để mảng rỗng. Không góp ý văn phong.
Số câu đánh lại từ 1 trong mỗi phần. Công thức viết LaTeX trong $...$.`;

class LoiAI extends Error {}
async function hoi(ai, signal, system, noiDung, schema, viec) {
  const s = ai.messages.stream({
    model: MO_HINH, max_tokens: 32000, system,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content: noiDung }],
  }, { signal });
  const m = await s.finalMessage();
  // Chỉ ghi số token để theo dõi chi phí, không ghi nội dung
  console.log(JSON.stringify({ viec, moHinh: m.model, vao: m.usage.input_tokens, ra: m.usage.output_tokens, dung: m.stop_reason }));
  if (m.stop_reason !== 'end_turn') throw new LoiAI(m.stop_reason);
  return JSON.parse(m.content.filter(b => b.type === 'text').at(-1).text);
}

// AI hay dồn đáp án vào một chữ cái, nên xáo phương án bằng mã
function xao(q) {
  if (q.phuong_an.length !== 4) return q;
  const t = q.phuong_an.map((s, i) => [s, i === 'ABCD'.indexOf(q.dap_an)]);
  for (let i = 3; i > 0; i--) { const j = randomInt(i + 1); [t[i], t[j]] = [t[j], t[i]]; }
  return { ...q, phuong_an: t.map(x => x[0]), dap_an: 'ABCD'[t.findIndex(x => x[1])] };
}

const boDapAn = de => JSON.stringify({
  phan1: de.phan1.map((q, i) => ({ cau: i + 1, de: q.cau, ...Object.fromEntries(q.phuong_an.map((p, j) => ['ABCD'[j] || j, p])) })),
  phan2: de.phan2.map((q, i) => ({ cau: i + 1, de: q.cau, y: q.y.map(y => y.noi_dung) })),
  phan3: de.phan3.map((q, i) => ({ cau: i + 1, de: q.cau })),
  phan4: de.phan4.map((q, i) => ({ cau: i + 1, de: q.cau, diem: q.diem, loi_giai: q.loi_giai })),
});

// So kết quả giải lại với đáp án bằng mã, không để AI tự kết luận "khớp"
function doiChieu(de, s) {
  const l = [], tim = (p, i) => p.find(x => x.cau === i + 1);
  const thieu = (phan, cau) => l.push({ phan, cau, van_de: 'AI chưa giải lại câu này.' });
  de.phan1.forEach((q, i) => { const k = tim(s.phan1, i); if (!k) thieu('I', i + 1); else if (k.chon !== q.dap_an) l.push({ phan: 'I', cau: i + 1, van_de: `Đáp án ghi ${q.dap_an}, giải lại ra ${k.chon}. ${k.giai}` }); });
  de.phan2.forEach((q, i) => {
    const k = tim(s.phan2, i);
    if (!k || k.y.length !== q.y.length) return thieu('II', i + 1);
    q.y.forEach((y, j) => { if (y.dung !== k.y[j].dung) l.push({ phan: 'II', cau: i + 1, van_de: `Ý ${'abcd'[j]}) đáp án ghi ${y.dung ? 'Đúng' : 'Sai'}, giải lại ra ${k.y[j].dung ? 'Đúng' : 'Sai'}. ${k.y[j].giai}` }); });
  });
  de.phan3.forEach((q, i) => { const k = tim(s.phan3, i); if (!k) thieu('III', i + 1); else if (!L.cungDapSo(k.dap_so, q.dap_so)) l.push({ phan: 'III', cau: i + 1, van_de: `Đáp số ghi ${q.dap_so}, giải lại ra ${k.dap_so}. ${k.giai}` }); });
  de.phan4.forEach((q, i) => { const k = tim(s.phan4, i); if (!k) thieu('IV', i + 1); else if (!k.dung) l.push({ phan: 'IV', cau: i + 1, van_de: k.kiem }); });
  return l.concat(s.loi_khac);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const loi = (ma, thongBao) => res.status(ma).json({ loi: thongBao });
  if (req.method !== 'POST') return loi(405, 'Chỉ nhận POST.');
  let nguon = ''; try { nguon = new URL(req.headers.origin).host; } catch {}
  if (nguon !== req.headers.host) return loi(403, 'Yêu cầu không đến từ trang này.');
  let y; try { y = L.docYeuCau(req.body); } catch { y = null; } // req.body ném lỗi khi JSON hỏng
  if (!y) return loi(400, 'Thầy cô kiểm tra lại lớp, môn và phạm vi kiến thức.');
  if (!process.env.ANTHROPIC_API_KEY) return loi(503, 'chua-mo');

  const ma = s => createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
  const khoa = [['tong:', HAN.tong], ['mang:' + ma(req.headers['x-real-ip'] || ''), HAN.mang], ['may:' + ma(req.body.may || ''), HAN.may]];
  const het = giuLuot(khoa);
  if (het) return loi(429, het === 'may' ? `Hôm nay thầy cô đã tạo đủ ${HAN.may} đề. Mai lại tạo tiếp được.` : 'Hôm nay đã hết lượt tạo đề miễn phí. Mai lại tạo tiếp được.');

  res.status(200).setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  const gui = o => { if (!res.writableEnded && !res.destroyed) res.write(JSON.stringify(o) + '\n'); };
  const dung = new AbortController(), hen = setTimeout(() => dung.abort(), TOI_DA_MS), nhip = setInterval(() => gui({ nhip: 1 }), 10_000);
  res.on('close', () => dung.abort()); // thầy cô đóng trang thì thôi, khỏi tốn tiền
  const ai = new Anthropic({ maxRetries: 1 });
  let de = null;
  try {
    gui({ buoc: 'soan' });
    const c = L.cauTruc(y.loai, y.mon);
    const r = await hoi(ai, dung.signal, L.LUAT, L.yeuCau(y), MAU_DE, 'soan');
    r.phan1 = r.phan1.map(xao);
    de = { ...y, tieu_de: `${c.ten === 'Đề 15 phút' ? 'Đề kiểm tra 15 phút' : 'Đề kiểm tra'} ${y.mon} ${y.lop}`, ...r };
    gui({ de });
    gui({ soat: L.loiCauTruc(de, c).concat(doiChieu(de, await hoi(ai, dung.signal, LUAT_SOAT, `${y.mon} lớp ${y.lop}. Phạm vi: """${y.phamVi}"""\n\n${boDapAn(de)}`, MAU_SOAT, 'soat'))) });
  } catch (e) {
    console.error(JSON.stringify({ loi: e.name, ma: e.status, chiTiet: String(e.message).slice(0, 200) }));
    if (de) gui({ soat: null });
    else {
      if (e instanceof Anthropic.APIError && e.status) traLuot(khoa); // API từ chối, chưa tốn tiền; đóng trang giữa chừng thì vẫn tính lượt
      const hetTien = e instanceof Anthropic.APIError && (e.status === 402 || /credit balance/i.test(e.message));
      gui({ loi: hetTien ? 'Hôm nay đã hết lượt tạo đề miễn phí. Mai lại tạo tiếp được.' : dung.signal.aborted ? 'AI soạn quá lâu nên đã dừng. Thầy cô thử lại, hoặc chọn đề ngắn hơn.' : 'AI chưa soạn được đề này. Thầy cô thử lại sau ít phút.' });
    }
  } finally { clearTimeout(hen); clearInterval(nhip); res.end(); }
};
module.exports.config = { maxDuration: 300 };
module.exports.thu = { doiChieu, xao, MAU_DE };
