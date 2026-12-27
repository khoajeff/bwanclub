# BWAN BIT LAB — toàn bộ mã nguồn v10

Bản mã nguồn đã xuất bản, commit `6b1b7834528ed3e37419a6c8e68076340e3c0774`.

Website: https://bitlab-pixel-bwan.daringtern512.chatgpt.site/

## Chạy trên máy

1. Giải nén ZIP và mở thư mục `BWAN-BIT-LAB`.
2. Cài Node.js nếu máy chưa có.
3. Mở Terminal trong thư mục đó và chạy:

```sh
node preview.cjs
```

4. Mở http://127.0.0.1:4173/ bằng trình duyệt.

Nếu cổng đang được dùng, chạy `node preview.cjs 4174`, rồi mở
http://127.0.0.1:4174/. Nhấn Ctrl+C trong Terminal để dừng.

Bản web dùng HTML, CSS và JavaScript thuần; không cần bước build hoặc cài gói
để chạy website và bộ kiểm tra logic chính.

## Các tệp chính

- `bwan-static/index.html`: trang web.
- `bwan-static/app.js`, `bwan-static/workbench.js`: thao tác bàn thí nghiệm.
- `bwan-static/engine.js`: dữ liệu và mô hình hóa học.
- `bwan-static/lab-ops.js`, `bwan-static/lab-state.js`: lượng chất, thao tác vật lý và lưu trạng thái.
- `bwan-static/phase-ui.js`: bộ thử kết tinh, bay hơi, nhiệt phân.
- `bwan-static/room-scenes.js`, `bwan-static/room-ui.js`, `bwan-static/equipment-art.js`, `bwan-static/bench3d.js`:
  đồ họa 3D/pixel, dụng cụ và nền.
- `bwan-static/science-data.js`, `bwan-static/science.js`: số liệu có nguồn và mô hình định lượng (pH chính xác,
  Beer–Lambert, Ksp(T), nhiệt động, khí, động học, sai số dụng cụ, GHS). Xem `SCIENCE.md`.
- `bwan-static/quant-lab.js`, `bwan-static/quant-lab.css`: "Phòng định lượng" với 10 thí nghiệm (chuẩn độ, H₂, kết tủa,
  nhiệt lượng kế, ngọn lửa, điện hóa, cân bằng NO₂/N₂O₄, chuyển pha, xúc tác & enzyme, cô cạn kết tinh).
- `bwan-static/data/*.json`: số liệu và danh mục chất/phản ứng dạng JSON; tạo lại bằng `node export-data.cjs`.
- `bwan-static/geochem.js`, `bwan-static/crystallizer.js`, `bwan-static/thermo-llnl.js`, `bwan-static/solubility-calibration.js`: bộ giải
  cân bằng tổng quát từ cơ sở dữ liệu llnl.dat (USGS) và mô phỏng cô cạn/kết tinh (tab "Cô cạn & kết tinh").
  Tạo lại dữ liệu: `node build-thermo.cjs thermo-db/raw/llnl.dat` rồi `node calibrate-solubility.cjs`.
- `bwan-static/trash.js`: thùng rác — kéo vật thả vào (hoặc bấm × / phím Delete) để xóa cả cụm lắp ghép; hóa chất bên
  trong ghi vào sổ chất thải, Ctrl+Z để lấy lại.
- `bwan-static/fire.js`: bật lửa và que thử màu lửa (kéo đến mẫu); cồn cháy theo điểm chớp cháy, H₂ nổ bốp, màu lửa phát xạ.
- `bwan-static/i18n.js`: tiếng Việt / tiếng Anh.
- `bwan-static/*.css`, `bwan-static/bwan-mark.svg`: giao diện và logo.
- `PHASES.md`, `CHEMISTRY-SOURCES.md`, `WORKBENCH.md`, `BUGFIXES.md`:
  tính năng, nguồn khoa học, giới hạn và các sửa lỗi.

## Chạy kiểm tra

```sh
node tests.cjs
```

Các tệp `*-render-check.cjs` là kiểm tra đồ họa tùy chọn, cần thư viện
`@napi-rs/canvas`. Cú pháp truyền đường dẫn thư viện được ghi ở đầu từng tệp.

## Đưa lên máy chủ khác

Thư mục `bwan-static/` (hoặc chạy `npm run build` để xuất ra `dist/`) chứa đủ website tĩnh. Đặt nội dung thư mục này tại thư mục gốc
của dịch vụ lưu trữ web tĩnh mà bạn chọn. Không cần máy chủ cơ sở dữ liệu.

Bàn thí nghiệm và mẫu người dùng được lưu riêng trong trình duyệt; ZIP này chứa
mã nguồn và tài nguyên, không chứa dữ liệu thí nghiệm của trình duyệt.
