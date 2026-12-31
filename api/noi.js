// Trả về nước và tỉnh thành ước lượng (Vercel tính từ địa chỉ mạng). Không lưu, không trả về địa chỉ IP.
module.exports = (req, res) => {
  const h = k => { try { return decodeURIComponent(req.headers['x-vercel-ip-' + k] || ''); } catch { return ''; } };
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).json({ nuoc: h('country'), vung: h('country-region'), tinh: h('city') });
};
