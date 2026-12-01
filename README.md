# Interactive Training Game – Case Study PFS 3D

Web app tương tác realtime kiểu Mentimeter cho training/workshop nội bộ. **Chi phí 0đ**: GitHub Pages (giao diện) + Firebase Spark (đăng nhập + dữ liệu realtime).

| Link | Dành cho | Đường dẫn |
|---|---|---|
| **Audience** | Người tham gia (điện thoại) | `https://<tên-github>.github.io/<tên-repo>/?s=MÃPHIÊN` |
| **BTC** | Ban tổ chức (laptop + máy chiếu) | `https://<tên-github>.github.io/<tên-repo>/host.html` |

---

## A. DEPLOY LẦN ĐẦU (~30 phút, không cài phần mềm)

### Bước 1 – Tạo Firebase (backend miễn phí)
1. Vào https://console.firebase.google.com → **Add project** → đặt tên (VD `pfs-training`) → tắt Google Analytics → Create. Gói mặc định là **Spark (miễn phí)**, không cần thẻ.
2. **Build → Authentication → Get started** → tab *Sign-in method* → bật **Anonymous** và **Email/Password**.
3. Tab *Users* → **Add user** → nhập email + mật khẩu cho BTC. Copy cột **User UID**.
4. **Build → Firestore Database → Create database** → chọn *Production mode* → vùng `asia-southeast1 (Singapore)`.
5. Tab **Rules** → xoá hết nội dung, dán toàn bộ file `firestore.rules` → **Publish**.
6. Tab **Data** → **Start collection** → Collection ID: `presenters` → Document ID: *dán UID ở bước 3* → thêm field `role` = `btc` → Save.
   *(Mỗi BTC thêm 1 document như vậy. Muốn thu hồi quyền: xoá document.)*
7. ⚙ **Project settings** → mục *Your apps* → bấm biểu tượng **</>** (Web) → đặt tên → Register → copy khối `firebaseConfig`.

### Bước 2 – Đưa code lên GitHub Pages
1. Đăng nhập https://github.com → **New repository** → tên `pfs-game` → **Public** → Create.
2. Bấm **uploading an existing file** → kéo thả **toàn bộ nội dung** thư mục này (index.html, host.html, css/, js/, …) → Commit.
3. Mở file `js/firebase-config.js` trên GitHub → biểu tượng ✏️ → thay bằng `firebaseConfig` đã copy → Commit.
4. **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main` / `(root)` → Save. Sau 1–2 phút có link `https://<tên>.github.io/pfs-game/`.

### Bước 3 – Cho phép domain GitHub
Firebase → **Authentication → Settings → Authorized domains → Add domain** → nhập `<tên>.github.io`.

> Cấu hình Firebase nằm công khai trong code là **bình thường** – bảo mật do `firestore.rules` đảm nhiệm, không dựa vào việc giấu key.

---

## B. CHẠY MỘT BUỔI WORKSHOP

1. Mở link **BTC** → đăng nhập → **+ Tạo phiên mới** (đặt tên, có thể tự chọn mã như `HCM01`).
2. **✎ Soạn**: sửa / thêm hoạt động – *Case study 3D*, *Trắc nghiệm*, *Trả lời tự do*; chọn đáp án đúng, thời gian (mặc định 40s), chip gợi ý, ghi chú khi công bố → **💾 Lưu**. Có **Xuất/Nhập JSON** để dùng lại nội dung cho chương trình sau.
3. **▶ Trình chiếu** → bấm **F** (toàn màn hình) → chiếu lên máy chiếu. Người tham gia quét QR góc trái, nhập tên.
4. Điều khiển chỉ bằng phím **→** (hoặc nút ▶ trên thanh công cụ):

   `Chưa mở` → **→** Mở trả lời (đếm ngược 40s, hết giờ tự khoá) → **→** Khoá sớm → **→** Công bố → **→** Câu tiếp → … → Kết thúc

| Phím | Chức năng |
|---|---|
| `→` / `Space` / `N` | Bước tiếp theo |
| `←` | Câu trước |
| `O` | Mở / khoá trả lời |
| `R` | Hiện / ẩn kết quả (độc lập với mở/khoá) |
| `B` | Đổi Before / After cảnh 3D |
| `Q` | Phóng to QR toàn màn hình |
| `F` | Toàn màn hình |
| `1`–`4` | Các góc nhìn 3D |

   Thanh công cụ tự ẩn sau 3 giây, di chuột để hiện lại. Rê chuột vào ý kiến trên tường → **✕** để ẩn ý kiến không phù hợp.
5. Kết thúc: ⚙ → về trang quản lý → **⬇ CSV** (mở được bằng Excel, có Đúng/Sai). Lịch sử các phiên được giữ lại.
6. Nhiều phiên song song: mỗi phòng/lớp tạo 1 phiên riêng, mỗi phiên có mã + QR riêng.

---

## C. CHECKLIST TRƯỚC SỰ KIỆN (bắt buộc)

- [ ] **Hạn mức đăng nhập ẩn danh:** Firebase giới hạn **100 tài khoản mới/giờ/IP**. Cả phòng dùng chung Wi-Fi = chung IP → từ người thứ 101 sẽ bị chặn. Vào **Authentication → Settings**, tìm mục giới hạn / quota đăng ký (sign-up quota) và **lên lịch tăng tạm thời** cho khung giờ sự kiện. Phương án dự phòng: người tham gia chuyển sang 4G.
- [ ] Nhờ IT xác nhận Wi-Fi không chặn `*.googleapis.com`, `*.firebaseapp.com`, `cdnjs.cloudflare.com`, `cdn.jsdelivr.net`, `www.gstatic.com`.
- [ ] Diễn tập: 1 laptop + máy chiếu + 5–10 điện thoại thật (Android đời cũ + iPhone).
- [ ] Tạo phiên chính thức, kiểm tra nội dung + đáp án, in QR dự phòng.

---

## D. CẬP NHẬT WEB SAU NÀY
Sửa/tải file mới lên repo GitHub → tự deploy lại sau ~1 phút. **URL giữ nguyên**, dữ liệu phiên cũ không mất. Nội dung câu hỏi thì sửa trong app (✎ Soạn), không cần đụng code.
Thêm **cảnh 3D mới** (case study khác) cần lập trình: tạo file trong `js/scenes/` theo mẫu `pfs-thuha.js` và khai báo trong `js/scene-loader.js`.

---

## E. KIỂM THỬ – ĐÃ LÀM / CHƯA LÀM

### Đã kiểm thử tự động (trình duyệt headless Chrome + Firebase giả lập trong bộ nhớ)
31 bước kiểm tra end-to-end đều đạt (chạy lặp nhiều lần): tạo phiên · tách đáp án khỏi dữ liệu công khai · QR · 3 người chơi (2 điện thoại + 1 laptop) vào phòng chờ · tải 3D chế độ nhẹ trên mobile · đếm người realtime · không có nút Before/After trước công bố · tự hiện câu hỏi · đếm ngược · bắt buộc chọn đáp án · xác nhận sau khi lưu · đếm câu trả lời realtime · ẩn kết quả trước công bố · chặn gửi lần 2 · tải lại trang giữ trạng thái · màn “hết giờ” · công bố đúng/sai riêng từng người · biểu đồ + tường ý kiến · ẩn/hiện kết quả bằng R · chuyển câu · **tự khoá sau 40s** · chặn nộp sau khi khoá · kết thúc phiên · export CSV · trình soạn + lưu đáp án · reset có xác nhận · chặn tài khoản không phải BTC.

### CHƯA kiểm thử (môi trường build không truy cập được máy chủ Google)
| Hạng mục | Cách tự kiểm |
|---|---|
| **Firestore Rules thật** (giả lập chỉ mô phỏng luật chính) | Sau Bước 1: mở link Audience, gửi trả lời khi phiên *chưa mở* → phải báo lỗi; gửi 2 lần → lần 2 bị chặn |
| Chạy trên Firebase + GitHub Pages thật | Làm phần A, chạy thử 1 phiên với 2–3 điện thoại |
| **Load test 200 người** | `tools/loadtest.mjs` (hướng dẫn trong file). Chạy trên **project Firebase test riêng** đã tăng quota, hoặc Firebase Emulator |
| Độ trễ < 2s, mức dùng quota | Script load test in độ trễ p50/p95; xem *Firestore → Usage* sau buổi diễn tập |
| Hiệu năng 3D trên điện thoại đời cũ | Diễn tập với máy Android cấu hình thấp |
| Máy chiếu thật, full screen, auto-hide | Diễn tập với laptop + máy chiếu |
| Mất mạng & kết nối lại | Tắt Wi-Fi điện thoại 10s rồi bật lại trong lúc chơi |

### Giới hạn đã biết
- Đồng hồ 40s tính theo giờ máy từng người; server cho thêm 3s trễ mạng. Máy lệch giờ nhiều có thể thấy số giây hơi khác.
- Ẩn ý kiến (✕) chỉ áp dụng trên máy BTC đang chiếu.
- Tường ý kiến hiển thị 60 ý kiến mới nhất (CSV có đầy đủ).
- Chưa có ranking (theo yêu cầu, để giai đoạn sau – dữ liệu đã có thời điểm nộp để tính điểm tốc độ).

---

## F. CHI PHÍ & HẠN MỨC MIỄN PHÍ (Firebase Spark)
Firestore miễn phí: 50.000 lượt đọc, 20.000 lượt ghi/ngày, lưu trữ 1 GiB. Ước tính 1 buổi 150 người × 10 câu: ~1.700 lượt ghi, ~10.000–15.000 lượt đọc → khoảng 3 buổi cỡ này/ngày vẫn miễn phí. Vượt hạn mức thì dịch vụ tạm dừng tới khi reset hạn mức (không tự trừ tiền vì không gắn thẻ).

## G. CẤU TRÚC THƯ MỤC
```
index.html              Audience
host.html               BTC: đăng nhập, quản lý phiên, soạn câu hỏi, trình chiếu
css/style.css
js/firebase-config.js   ← chỗ duy nhất cần sửa khi deploy
js/common.js            Kết nối Firebase, nội dung mẫu
js/audience.js  js/host.js  js/scene-loader.js
js/scenes/pfs-thuha.js  Cảnh 3D Tạp Hóa Thu Hà (tách từ file gốc)
firestore.rules         Luật bảo mật (dán vào Firebase Console)
tools/loadtest.mjs      Script load test 200 người
```

## H. DỮ LIỆU (Firestore)
```
presenters/{uid}                         danh sách BTC
sessions/{MÃ}                            trạng thái phiên + câu hỏi (KHÔNG chứa đáp án tới khi công bố)
sessions/{MÃ}/private/key                đáp án đúng – chỉ BTC đọc
sessions/{MÃ}/participants/{uid}         tên người tham gia
sessions/{MÃ}/responses/{câu}_{uid}      1 câu trả lời / người / câu – chỉ tạo, không sửa
```
