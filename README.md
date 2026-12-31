# Cô Mây – AI cho giáo viên

[Trang đầu](https://co-may-ai-giao-vien.vercel.app/) dẫn tới ba trang con miễn phí:

- [Viết nhận xét học bạ](https://co-may-ai-giao-vien.vercel.app/hoc-ba/) cho giáo viên tiểu học
- [Tạo đề kiểm tra](https://co-may-ai-giao-vien.vercel.app/tao-de/) cho giáo viên THCS, THPT (bản thử)
- [Kiểm đề trước khi nộp](https://co-may-ai-giao-vien.vercel.app/kiem-de/) cho giáo viên THCS, THPT (bản thử)

Không ghi tên học sinh. AI có thể sai, giáo viên xem lại trước khi dùng.

## Góp ý và đếm lượt dùng

`gop-y.js` gửi góp ý và lượt bấm nút (kèm mã ngẫu nhiên trong trình duyệt) về Google Form; không gửi danh sách lớp hay đề. Số người dùng ước tính = số mã khác nhau có loại "chép câu lệnh", "chép skill" hoặc "tải skill".

Các file HTML ở đây là bản mới nhất. Nếu dựng lại từ `mau.html` trên máy, phải đưa phần góp ý vào mẫu trước, nếu không sẽ mất.

## Trang tạo đề

- `api/tao-de.js` gọi Claude hai lần: soạn đề, rồi giải lại đề không kèm đáp án trắc nghiệm; mã so hai kết quả và báo chỗ lệch.
- `tao-de/lenh.js`: môn, cấu trúc đề, câu lệnh (máy chủ và trang dùng chung). `tao-de/word.js`: xuất Word. `tao-de/ngan-hang.json`: đề có sẵn, cùng định dạng với đề AI trả về.
- Biến môi trường trên Vercel: `ANTHROPIC_API_KEY` (bắt buộc; chưa có thì trang chỉ dùng được ngân hàng đề và nút chép câu lệnh), `MO_HINH` (mặc định `claude-haiku-5-5`), `LUOT_MOI_MAY` (5 đề/ngày), `LUOT_MOI_MANG` (40), `LUOT_TOI_DA` (200). Ba giới hạn lượt đếm trong bộ nhớ từng máy chủ nên chỉ chặn mềm; chặn cứng là số tiền nạp trước ở Anthropic, tắt tự nạp.
- `katex.min.js` (MIT) và `fflate.js` (MIT), phông `stix-two-math.woff2` (OFL 1.1) chép từ npm.
- Kiểm: `node --test`.
