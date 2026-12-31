// Chạy: node --test. Máy chủ giả đóng vai Anthropic, không gọi AI thật.
const test = require('node:test'), assert = require('node:assert'), http = require('node:http');
const L = require('../tao-de/lenh.js'), kho = require('../tao-de/ngan-hang.json');
const nghe = f => new Promise(r => { const s = http.createServer(f).listen(0, '127.0.0.1', () => r(s)); });
const mau = kho[0], yc = { lop: 12, mon: 'Toán', loai: 'cv7991', muc: 'chuan', phamVi: 'ứng dụng đạo hàm' };

test('đề có sẵn đúng cấu trúc', () => { for (const d of kho) { assert.deepEqual(L.loiCauTruc(d, L.cauTruc(d.loai, d.mon)), [], d.id); assert.ok(L.docYeuCau(d)); } });
test('mọi cấu trúc cộng đủ 10 điểm', () => {
  for (const c of ['thcs', 'thpt']) for (const mon of L.MON[c]) for (const loai of ['cv7991', 'thpt', 'ngan']) {
    const k = L.cauTruc(loai, mon); assert.equal(k.so[0] * k.d1 + k.so[1] + k.so[2] * k.d3 + k.d4, 10, `${mon} ${loai}`);
  }
});
test('từ chối yêu cầu lạ', () => { for (const s of [{ lop: 5 }, { mon: 'x' }, { muc: 'toString' }, { phamVi: '' }, { lop: 9, loai: 'thpt' }]) assert.equal(L.docYeuCau({ ...yc, ...s }), null); });
test('so đáp số', () => { assert.ok(L.cungDapSo('$2{,}5$', '2.5')); assert.ok(L.cungDapSo('−3', '-3')); assert.ok(!L.cungDapSo('2,5', '25')); });

test('soạn, xáo, soát và báo đúng chỗ lệch', async () => {
  const goi = []; let kieu = 'tot';
  const gia = await nghe((q, r) => {
    let b = ''; q.on('data', d => b += d).on('end', () => {
      const m = JSON.parse(b); goi.push(m);
      if (kieu === 'het-tien') { r.writeHead(400, { 'content-type': 'application/json' }); return r.end('{"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low"}}'); }
      let kq;
      if (goi.length % 2) kq = { phan1: mau.phan1, phan2: mau.phan2, phan3: mau.phan3, phan4: mau.phan4 };
      else { // giải lại: tra đáp án theo nội dung phương án, cố ý sai I.1, II.1b, III.2
        const d = JSON.parse(m.messages[0].content.split('\n\n')[1]);
        assert.ok(!('dap_an' in d.phan1[0]) && !JSON.stringify(d.phan3).includes('dap_so'));
        kq = {
          phan1: d.phan1.map((q, i) => { const g = mau.phan1[i], dung = g.phuong_an['ABCD'.indexOf(g.dap_an)]; return { cau: q.cau, giai: '', chon: i ? 'ABCD'.split('').find(c => q[c] === dung) : 'không có' }; }),
          phan2: mau.phan2.map((q, i) => ({ cau: i + 1, y: q.y.map((y, j) => ({ giai: '', dung: i === 0 && j === 1 ? !y.dung : y.dung })) })),
          phan3: mau.phan3.map((q, i) => ({ cau: i + 1, giai: '', dap_so: i === 1 ? '7' : q.dap_so })),
          phan4: mau.phan4.map((q, i) => ({ cau: i + 1, kiem: '', dung: true })), loi_khac: [],
        };
      }
      const e = (t, d) => r.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...d })}\n\n`);
      r.writeHead(200, { 'content-type': 'text/event-stream' });
      e('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: m.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } });
      e('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }); e('content_block_stop', { index: 0 });
      e('content_block_start', { index: 1, content_block: { type: 'text', text: '' } }); e('content_block_delta', { index: 1, delta: { type: 'text_delta', text: JSON.stringify(kq) } }); e('content_block_stop', { index: 1 });
      e('message_delta', { delta: { stop_reason: kieu === 'cut' ? 'max_tokens' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } }); e('message_stop', {}); r.end();
    });
  });
  delete process.env.ANTHROPIC_API_KEY; process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${gia.address().port}`; process.env.LUOT_MOI_MAY = '2'; process.env.NO_PROXY = '127.0.0.1';
  const xuLy = require('../api/tao-de.js');
  const web = await nghe((q, r) => { let b = ''; q.on('data', d => b += d).on('end', () => { r.status = m => (r.statusCode = m, r); r.json = o => r.end(JSON.stringify(o)); q.body = b ? JSON.parse(b) : undefined; xuLy(q, r); }); });
  const u = `http://127.0.0.1:${web.address().port}`, gui = (o = {}, origin = u) => fetch(u, { method: 'POST', headers: { origin }, body: JSON.stringify({ ...yc, may: 'a', ...o }) });
  const doc = async r => (await r.text()).trim().split('\n').map(JSON.parse);
  try {
    assert.equal((await gui()).status, 503);
    process.env.ANTHROPIC_API_KEY = 'thu';
    assert.equal((await gui({}, 'https://la.vn')).status, 403);
    assert.equal((await gui({ lop: 3 })).status, 400);
    assert.equal(goi.length, 0);
    const o = await doc(await gui()), de = o.find(x => x.de).de, soat = o.find(x => x.soat).soat;
    assert.deepEqual(soat.map(l => [l.phan, l.cau]), [['I', 1], ['II', 1], ['III', 2]]);
    de.phan1.forEach((q, i) => assert.equal(q.phuong_an['ABCD'.indexOf(q.dap_an)], mau.phan1[i].phuong_an['ABCD'.indexOf(mau.phan1[i].dap_an)]));
    kieu = 'het-tien'; goi.length = 0;
    assert.match((await doc(await gui())).at(-1).loi, /hết lượt/); // không trừ lượt
    kieu = 'cut'; goi.length = 0;
    assert.match((await doc(await gui())).at(-1).loi, /chưa soạn được/);
    assert.equal((await gui()).status, 429);
    assert.equal((await gui({ may: 'b' })).status, 200);
  } finally { gia.close(); web.close(); }
});
