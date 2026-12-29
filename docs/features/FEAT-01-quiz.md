# FEAT-01: Webapp quiz

Webapp làm quiz tiếng Hàn. User đăng nhập bằng Google, làm quiz theo chủ đề, xem lại lịch sử điểm và thứ hạng. SUPER_ADMIN quản lý nội dung.

## Khái niệm

- **Chủ đề:** nhóm câu hỏi, ví dụ "Học đường". "All" nghĩa là mọi chủ đề.
- **Kho câu hỏi:** nơi chứa mọi câu hỏi, mỗi câu thuộc một chủ đề. Mỗi câu có đúng 4 đáp án, một đáp án đúng, chỉ có chữ (không ảnh, không audio).
- **Set cố định:** một phần câu hỏi của chủ đề, ai làm cũng gặp đúng các câu đó. Mỗi câu thuộc chính một set cố định. Set cuối thiếu câu thì được lấy bù ngẫu nhiên câu từ set khác cùng chủ đề; câu bù vẫn thuộc set gốc của nó.
- **Set random:** mỗi lần làm, hệ thống rút câu ngẫu nhiên. Mỗi chủ đề có đúng một set random.
- **Chế độ:** Practice để luyện tập, Test để thi thử. User chọn khi bắt đầu làm set.
- **Lượt làm:** một lần user làm một set ở một chế độ.

Ví dụ: chủ đề Học đường có 45 câu, tối đa 10 câu mỗi set. Chủ đề có Set 1 đến Set 4 (mỗi set 10 câu), Set 5 (5 câu riêng và 5 câu bù lấy từ Set 1–4) và một set random rút 10 trong 45 câu.

## Ai làm được gì

| Việc                                                | Khách | User | SUPER_ADMIN |
| --------------------------------------------------- | ----- | ---- | ----------- |
| Xem danh sách chủ đề và set                         | ✓     | ✓    | ✓           |
| Làm quiz, xem lịch sử của mình, xem xếp hạng        | –     | ✓    | ✓           |
| Quản lý chủ đề, câu hỏi, set; xem kết quả mọi người | –     | –    | ✓           |

## Hai chế độ làm quiz

|                         | Practice (luyện tập)     | Test (thi thử)                                                |
| ----------------------- | ------------------------ | ------------------------------------------------------------- |
| Đáp án đúng, giải thích | Hiện ngay khi chọn       | Chỉ hiện sau khi nộp                                          |
| Đổi đáp án đã chọn      | Không, vì đã thấy đáp án | Được, cho tới khi nộp                                         |
| Thời gian               | Không tính               | Có tính; có giới hạn thì đếm ngược và tự nộp khi hết          |
| Khi làm xong            | Số câu đúng và điểm %    | Điểm %, thời gian làm và bảng tổng hợp mọi câu kèm giải thích |
| Bảng xếp hạng           | Không                    | Có, với set cố định                                           |

Set cố định và set random đều làm được ở cả hai chế độ.

## Tính năng

1. **Đăng nhập Google.** Quyền lưu trong DB: user mới là User, SUPER_ADMIN được đặt trực tiếp trong DB.
2. **Ba ngôn ngữ giao diện:** Việt, Anh, Hàn. URL có mã ngôn ngữ (`/vi`, `/en`, `/ko`), mặc định `vi`. Tên chủ đề có đủ 3 ngôn ngữ, không trùng trong từng ngôn ngữ; nội dung quiz chỉ có tiếng Hàn.
3. **Chủ đề:** xem danh sách, thêm mới, đổi tên, đặt số câu tối đa mỗi set. Ban đầu có All và Học đường. Mỗi set tối đa 1–100 câu; với All, đó là số câu rút cho set random. Không xoá được All và chủ đề đang có câu hỏi, kể cả câu đã ngừng dùng. SUPER_ADMIN đặt một giới hạn thời gian Test chung cho mọi set (1–300 phút); để trống là không giới hạn. Đổi giới hạn chỉ áp dụng cho lượt bắt đầu sau đó.
4. **Kho câu hỏi:** thêm, sửa, ngừng dùng câu hỏi. Mỗi câu bắt buộc có đúng 4 đáp án, trong đó một đáp án đúng, và một đoạn giải thích vì sao đáp án đó đúng, các đáp án kia sai. Nhập nhiều câu cùng lúc từ file JSON. Form thêm/sửa và file JSON đều kiểm tra theo cùng quy tắc.
5. **Chia set:** SUPER_ADMIN bấm "Chia set", xem trước rồi xác nhận. Hệ thống chia câu hỏi của chủ đề thành các set cố định theo số câu tối đa; set cuối thiếu câu thì lấy bù ngẫu nhiên từ set khác cùng chủ đề cho đủ. Câu bù được chọn một lần lúc chia set, nên ai làm cũng gặp cùng đề. Câu mới thêm chỉ hiện với user sau khi được chia set.
6. **Set random:** mỗi chủ đề có một set, rút từ các câu đã chia set của chủ đề đó. All có một set random rút từ mọi chủ đề, không có set cố định riêng.
7. **Làm quiz:** chọn Practice hoặc Test rồi bắt đầu. Thứ tự đáp án được xáo. Đáp án được lưu ngay khi chọn, nên tải lại trang hay đổi máy vẫn làm tiếp đúng chỗ.
8. **Practice mode:** chọn đáp án là thấy ngay đúng hay sai, đáp án đúng và giải thích, rồi sang câu tiếp theo.
9. **Test mode:** trong lúc làm không có gợi ý đúng sai, có đồng hồ. Đồng hồ chạy theo giờ thật, kể cả khi đóng tab; hết giờ thì nộp các câu đã chọn, câu bỏ trống tính sai. Nộp xong thì hiện điểm % và bảng tổng hợp mọi câu: đáp án đã chọn, đáp án đúng và giải thích.
10. **Lịch sử điểm:** mọi lượt đã hoàn thành đều được giữ, có ghi chế độ và lọc được theo chế độ, gồm cả set random và set đã lưu trữ.
11. **Làm lại:** không giới hạn ở cả hai chế độ. Set cố định giữ nguyên câu hỏi, set random rút đề mới. Làm dở nhiều set cùng lúc được, nhưng mỗi cặp set + chế độ chỉ có tối đa một lượt dở: bấm lại là làm tiếp lượt đó. Không có nút bỏ lượt.
12. **Bảng xếp hạng theo chủ đề:** cộng điểm % ở lượt Test đầu tiên của từng set cố định; bằng điểm thì tổng thời gian ít hơn xếp trên. Bảng All cộng set cố định của mọi chủ đề. Lượt Practice, set random và set đã lưu trữ không tính. SUPER_ADMIN không xuất hiện trong bảng. Chỉ người đã đăng nhập xem được, hiện tên và ảnh, không hiện email.

## Quy tắc cần nhớ

- Set cố định đã có người làm thì giữ nguyên danh sách câu. Khi thêm câu mới hoặc đổi số câu tối đa, chỉ các set chưa ai làm được chia lại.
- Set đã có người làm thì lưu trữ, không xoá. Điểm của set đã lưu trữ chỉ còn trong lịch sử, thôi tính hạng; câu hỏi của set quay về kho để chia lại.
- Câu hỏi đã có người làm chỉ sửa được câu chữ và giải thích. Muốn đổi đáp án thì ngừng dùng câu cũ và tạo câu mới. Câu ngừng dùng không xuất hiện trong lượt làm mới và không được thay bằng câu khác; điểm % của lượt mới tính trên số câu còn lại.
- Mỗi lượt lưu cứng điểm % (làm tròn số nguyên) lúc nộp. Sửa hay ngừng dùng câu hỏi sau đó không làm đổi điểm đã lưu.
- Test lại không làm thay đổi điểm xếp hạng.
- User được Practice trước khi Test, và lượt Test đó vẫn tính xếp hạng. Đang Test dở một set thì không mở Practice của set đó được, và cũng không xem lại đáp án của set đó trong lịch sử, để không xem đáp án giữa chừng.

## Quyết định đã chốt

Các điểm trên được chốt khi lập plan cho FEAT-01; plan và cách chia PR ở [`docs/plans/FEAT-01-roadmap.md`](../plans/FEAT-01-roadmap.md). Năm điểm sau là giả định của agent, được duyệt cùng plan; đổi ý thì sửa ở đây trước khi sửa code:

1. Mỗi user có tối đa một lượt dở cho mỗi cặp set + chế độ.
2. Đồng hồ Test chạy theo giờ thật, kể cả khi đóng tab.
3. Câu ngừng dùng bị bỏ khỏi lượt mới, không thay câu khác.
4. Đang Test dở một set thì khoá cả phần xem lại đáp án của set đó.
5. URL có mã ngôn ngữ, mặc định `vi`.

## Thứ tự làm

Ngôn ngữ → đăng nhập → chủ đề và kho câu hỏi → chia set → làm quiz và lịch sử → bảng xếp hạng.

## Để sau

Blog, nâng quyền user trong app, user gửi quiz chờ duyệt, xuất CSV, ưu tiên câu chưa làm, thống kê câu hay sai.
