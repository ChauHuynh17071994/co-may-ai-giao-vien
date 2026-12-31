// Tạo file Word có công thức sửa được: LaTeX -> MathML (KaTeX) -> OMML, đóng gói bằng fflate. Chạy ngay trong trình duyệt.
const WORD = (() => {
  const x = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  const mathml = t => { const d = document.createElement('div'); d.innerHTML = katex.renderToString(t, { output: 'mathml', throwOnError: true, strict: false }); 
    const m = d.querySelector('math');
    m.querySelector('annotation')?.remove();
    for (const o of m.querySelectorAll('[mathvariant=double-struck]')) o.textContent = o.textContent.replace(/[RNZQC]/g, c => 'ℝℕℤℚℂ'['RNZQC'.indexOf(c)]);
    // dấu trừ, cộng đứng đầu hoặc sau dấu khác là dấu của số, không phải phép tính
    for (const o of m.querySelectorAll('mo')) if (/^[−+±]$/.test(o.textContent)) { const t = o.previousElementSibling; if (!t || (t.localName === 'mo' && !/^[)\]}|∣!′%]$/.test(t.textContent))) o.setAttribute('form', 'prefix'); }
    return m;
  };

  const mr = (t, thang) => t ? `<m:r><m:rPr>${thang ? '<m:sty m:val="p"/>' : ''}</m:rPr><w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">${x(t)}</m:t></m:r>` : '';
  const DAU = { '→': '\u20d7', '⃗': '\u20d7', '^': '\u0302', 'ˆ': '\u0302', '~': '\u0303', '˙': '\u0307' };
  const cac = n => [...n.children].filter(c => c.localName !== 'annotation');
  const day = ds => { // cặp ngoặc co giãn \left( \right), \begin{cases}
    let o = '';
    for (let i = 0; i < ds.length; i++) {
      const c = ds[i], mo = k => k.localName === 'mo' && k.getAttribute('fence') === 'true';
      if (mo(c)) {
        let sau = 0, j = i + 1;
        const DONG = /[)\]}⟩⌋⌉]/;
        for (; j < ds.length; j++) if (mo(ds[j])) { if (DONG.test(ds[j].textContent) || /[|∣∥]/.test(ds[j].textContent)) { if (!sau) break; sau--; } else if (ds[j].textContent) sau++; else if (!sau) break; }
        o += `<m:d><m:dPr><m:begChr m:val="${x(c.textContent)}"/><m:endChr m:val="${j < ds.length ? x(ds[j].textContent) : ''}"/></m:dPr><m:e>${day(ds.slice(i + 1, j))}</m:e></m:d>`;
        i = j;
      } else o += om(c);
    }
    return o;
  };
  function om(n) {
    const c = cac(n), e = k => c[k] ? om(c[k]) : '', chu = n.textContent.replace(/[\u2061-\u2064]/g, '');
    switch (n.localName) {
      case 'mi': return mr(chu, chu.length > 1 || /^(normal|double-struck)$/.test(n.getAttribute('mathvariant')));
      case 'mn': return mr(chu, true);
      case 'mo': case 'mtext': return mr(chu, true);
      case 'mspace': return mr(' ', true);
      case 'mfrac': return `<m:f>${n.getAttribute('linethickness') === '0px' ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : ''}<m:num>${e(0)}</m:num><m:den>${e(1)}</m:den></m:f>`;
      case 'msqrt': return `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${day(c)}</m:e></m:rad>`;
      case 'mroot': return `<m:rad><m:deg>${e(1)}</m:deg><m:e>${e(0)}</m:e></m:rad>`;
      case 'msup': return `<m:sSup><m:e>${e(0)}</m:e><m:sup>${e(1)}</m:sup></m:sSup>`;
      case 'msub': return `<m:sSub><m:e>${e(0)}</m:e><m:sub>${e(1)}</m:sub></m:sSub>`;
      case 'msubsup': return `<m:sSubSup><m:e>${e(0)}</m:e><m:sub>${e(1)}</m:sub><m:sup>${e(2)}</m:sup></m:sSubSup>`;
      case 'munder': return `<m:limLow><m:e>${e(0)}</m:e><m:lim>${e(1)}</m:lim></m:limLow>`;
      case 'munderover': return `<m:limUpp><m:e><m:limLow><m:e>${e(0)}</m:e><m:lim>${e(1)}</m:lim></m:limLow></m:e><m:lim>${e(2)}</m:lim></m:limUpp>`;
      case 'mover': {
        const d = c[1] ? c[1].textContent : '';
        if (/^[‾¯―]$/.test(d)) return `<m:bar><m:barPr><m:pos m:val="top"/></m:barPr><m:e>${e(0)}</m:e></m:bar>`;
        return DAU[d] ? `<m:acc><m:accPr><m:chr m:val="${DAU[d]}"/></m:accPr><m:e>${e(0)}</m:e></m:acc>` : `<m:limUpp><m:e>${e(0)}</m:e><m:lim>${e(1)}</m:lim></m:limUpp>`;
      }
      case 'mtable': return `<m:m>${c.map(r => `<m:mr>${cac(r).map(d => `<m:e>${day(cac(d))}</m:e>`).join('')}</m:mr>`).join('')}</m:m>`;
      default: return c.length ? day(c) : mr(chu, true);
    }
  }
  const cong = t => { try { return `<m:oMath>${om(mathml(t))}</m:oMath>`; } catch { return w('$' + t + '$'); } };
  const w = (t, kieu = '') => t ? `<w:r><w:rPr>${kieu}</w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>` : '';
  const DAM = '<w:b/>', NGHIENG = '<w:i/>';
  const doan = (t, kieu) => String(t).split(/\$([^$]+)\$/).map((s, i) => (i % 2 ? cong(s) : w(s, kieu))).join('');
  const p = (trong, pPr = '') => `<w:p><w:pPr>${pPr}</w:pPr>${trong}</w:p>`;
  const vien = `<w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:color="000000"/>`).join('')}</w:tblBorders>`;
  const bang = (hang, coVien = true) => `<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>${coVien ? vien : ''}</w:tblPr><w:tblGrid>${hang[0].map(() => `<w:gridCol w:w="${Math.floor(9600 / hang[0].length)}"/>`).join('')}</w:tblGrid>${hang.map(h => `<w:tr>${hang[0].map((_, i) => `<w:tc><w:tcPr><w:tcW w:w="${Math.floor(9600 / hang[0].length)}" w:type="dxa"/></w:tcPr>${h[i] ?? p('')}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>`;
  const GIUA = '<w:jc w:val="center"/>';
  // Đoạn chữ nhiều dòng, có thể có bảng dạng | a | b |
  function khoi(t, dau = '') {
    let o = '', truoc = dau;
    for (const k of tach(t)) {
      if (k.bang) { if (truoc) { o += p(truoc); truoc = ''; } o += bang(k.bang.map(h => h.map(c => p(doan(c), GIUA)))) + p(''); }
      else { o += p(truoc + doan(k.chu)); truoc = ''; }
    }
    return o + (truoc ? p(truoc) : '');
  }
  function tach(t) {
    const kq = [];
    for (const d of String(t).split('\n')) {
      const s = d.trim(), truoc = kq.at(-1);
      if (/^\|.*\|$/.test(s)) {
        const o = s.slice(1, -1).split('|').map(c => c.trim());
        if (o.every(c => /^:?-+:?$/.test(c))) continue;
        if (truoc && truoc.bang) truoc.bang.push(o); else kq.push({ bang: [o] });
      } else if (s) kq.push({ chu: s });
    }
    return kq;
  }
  const dai = t => t.replace(/\$([^$]*)\$/g, (_, m) => m.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_\\]/g, '')).length;
  function phuongAn(ds) {
    const n = Math.max(...ds.map(dai)), cot = n <= 14 ? 4 : n <= 36 ? 2 : 1, o = [];
    const tab = cot === 1 ? '' : `<w:tabs>${Array.from({ length: cot - 1 }, (_, i) => `<w:tab w:val="left" w:pos="${Math.round(9600 / cot * (i + 1))}"/>`).join('')}</w:tabs>`;
    for (let i = 0; i < ds.length; i += cot) o.push(p(ds.slice(i, i + cot).map((s, j) => (j ? '<w:r><w:tab/></w:r>' : '') + w('ABCD'[i + j] + '. ', DAM) + doan(s)).join(''), tab));
    return o.join('');
  }
  const tenPhan = (de, c) => {
    const v = n => String(n).replace('.', ',');
    return [`PHẦN I. Câu trắc nghiệm nhiều lựa chọn (${v(de.phan1.length * c.d1)} điểm, mỗi câu ${v(c.d1)} điểm)`, `PHẦN II. Câu trắc nghiệm đúng sai (${de.phan2.length} điểm; ${c.ds || ''})`, `PHẦN III. Câu trắc nghiệm trả lời ngắn (${v(de.phan3.length * c.d3)} điểm, mỗi câu ${v(c.d3)} điểm)`, `PHẦN IV. Tự luận (${v(de.phan4.reduce((s, q) => s + q.diem, 0))} điểm)`];
  };

  function thanDe(de, c) {
    const ten = tenPhan(de, c), tua = i => p(w(ten[i], DAM), '<w:keepNext/><w:spacing w:before="160"/>'), cau = (i, them = '') => w(`Câu ${i + 1}${them}. `, DAM);
    let o = bang([[p(w('TRƯỜNG: ....................................'), GIUA) + p(w('TỔ: ................................'), GIUA), p(w(de.tieu_de.toUpperCase(), DAM), GIUA) + p(w(`Thời gian làm bài: ${c.phut} phút`, NGHIENG), GIUA)]], false);
    o += p(w('Họ và tên: ............................................................  Lớp: ................'), '<w:spacing w:before="160"/>');
    if (de.phan1.length) o += tua(0) + de.phan1.map((q, i) => khoi(q.cau, cau(i)) + phuongAn(q.phuong_an)).join('');
    if (de.phan2.length) o += tua(1) + de.phan2.map((q, i) => khoi(q.cau, cau(i)) + q.y.map((y, j) => khoi(y.noi_dung, w('abcd'[j] + ') '))).join('')).join('');
    if (de.phan3.length) o += tua(2) + de.phan3.map((q, i) => khoi(q.cau, cau(i))).join('');
    if (de.phan4.length) o += tua(3) + de.phan4.map((q, i) => khoi(q.cau, cau(i, ` (${String(q.diem).replace('.', ',')} điểm)`))).join('');
    return o + p(w('--- HẾT ---', DAM), GIUA);
  }
  function thanDapAn(de, c) {
    const ten = tenPhan(de, c), tua = i => p(w(ten[i], DAM), '<w:keepNext/><w:spacing w:before="160"/>'), o = [p(w('ĐÁP ÁN VÀ LỜI GIẢI', DAM), GIUA), p(w(de.tieu_de), GIUA)];
    const hang = (dau, ds) => bang([[dau, ...ds.map((_, i) => String(i + 1))], ['Đáp án', ...ds]].map(h => h.map(s => p(doan(s), GIUA))));
    if (de.phan1.length) { o.push(tua(0)); for (let i = 0; i < de.phan1.length; i += 12) { const k = de.phan1.slice(i, i + 12); o.push(bang([['Câu', ...k.map((_, j) => String(i + j + 1))], ['Đáp án', ...k.map(q => q.dap_an)]].map(h => h.map(s => p(w(s), GIUA)))), p('')); } de.phan1.forEach((q, i) => o.push(khoi(q.loi_giai, w(`Câu ${i + 1}. ${q.dap_an}. `, DAM)))); }
    if (de.phan2.length) { o.push(tua(1)); de.phan2.forEach((q, i) => { o.push(p(w(`Câu ${i + 1}. ` + q.y.map((y, j) => 'abcd'[j] + ') ' + (y.dung ? 'Đúng' : 'Sai')).join('; '), DAM))); q.y.forEach((y, j) => o.push(khoi(y.loi_giai, w('abcd'[j] + ') ')))); }); }
    if (de.phan3.length) { o.push(tua(2), hang('Câu', de.phan3.map(q => q.dap_so)), p('')); de.phan3.forEach((q, i) => o.push(khoi(q.loi_giai, w(`Câu ${i + 1}. `, DAM)))); }
    if (de.phan4.length) { o.push(tua(3)); de.phan4.forEach((q, i) => o.push(khoi(q.loi_giai, w(`Câu ${i + 1} (${String(q.diem).replace('.', ',')} điểm). `, DAM)))); }
    o.push(p(w('AI soạn và có thể sai. Giáo viên xem lại trước khi dùng.', NGHIENG), '<w:spacing w:before="200"/>'));
    return o.join('');
  }
  function goi(than) {
    const M = 'http://schemas.openxmlformats.org', u = s => fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + s);
    const ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
    return new Blob([fflate.zipSync({
      '[Content_Types].xml': u(`<Types xmlns="${M}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${ct}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}styles+xml"/></Types>`),
      '_rels/.rels': u(`<Relationships xmlns="${M}/package/2006/relationships"><Relationship Id="r1" Type="${M}/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`),
      'word/_rels/document.xml.rels': u(`<Relationships xmlns="${M}/package/2006/relationships"><Relationship Id="r1" Type="${M}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
      'word/styles.xml': u(`<w:styles xmlns:w="${M}/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:before="40" w:after="40"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`),
      'word/document.xml': u(`<w:document xmlns:w="${M}/wordprocessingml/2006/main" xmlns:m="${M}/officeDocument/2006/math"><w:body>${than}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`),
    })], { type: ct + 'document' });
  }
  return { de: (d, c) => goi(thanDe(d, c)), dapAn: (d, c) => goi(thanDapAn(d, c)), tach, tenPhan, mathml };
})();
