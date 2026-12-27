# Deploy Qwen3.5-9B + ChemShield-MI lên Modal Cloud (24/7 Scale-to-Zero, Miễn phí $30/tháng)

Kiến trúc này giúp website **https://www.bwanclub.com** dùng thật **`Qwen3.5-9B` (Full độ tư duy `enable_thinking=True` + PyTorch ChemShield-MI hooks)** 24/7 mà **không cần treo PC ở nhà**, và chỉ tốn tiền đúng vài giây có người chat (nằm gọn trong gói **$30 miễn phí/tháng** của Modal Starter).

## Bước 1 — Cài Modal CLI & đăng nhập (chỉ làm 1 lần)
Tạo tài khoản miễn phí tại https://modal.com (đăng nhập bằng GitHub). Sau đó chạy trong PowerShell tại thư mục dự án:

```powershell
& chemshield-server\.venv\Scripts\pip.exe install modal
& chemshield-server\.venv\Scripts\modal.exe setup
```

## Bước 2 — Tạo khóa bảo mật API trên Modal
Chọn một chuỗi bí mật ngẫu nhiên (để chỉ server Vercel của `bwanclub.com` được phép gọi GPU, chống người ngoài xài chùa credit):

```powershell
& chemshield-server\.venv\Scripts\modal.exe secret create chemshield-secret CHEMSHIELD_API_KEY="bwan-secret-hay-doi-chuoi-nay-2026"
```

## Bước 3 — Deploy lên Cloud GPU NVIDIA L4 (24 GB VRAM)
```powershell
& chemshield-server\.venv\Scripts\modal.exe deploy chemshield-server\modal_app.py
```
Modal sẽ build container Linux (cài PyTorch + Triton + Flash Linear Attention `fla`), đóng gói sẵn `probe.pt`, `direction_u.pt`, `mi_results.json` của bạn và in ra 1 URL cố định dạng:
`https://<workspace>--bwan-chemshield-qwen35-chemshieldqwen35service-web-app.modal.run`

## Bước 4 — Nối vào Vercel Production (`www.bwanclub.com`)
Vào **Vercel Dashboard → Project `bwan-club` → Settings → Environment Variables**, thêm 2 biến:
- `CHEMSHIELD_API_URL` = `<URL Modal ở Bước 3>`
- `CHEMSHIELD_API_KEY` = `<đúng chuỗi bí mật ở Bước 2>`

Sau đó redeploy Vercel (`npx vercel --prod`). Từ lúc đó:
1. Người dùng bình thường lướt web → GPU ngủ = **$0**.
2. Người dùng bấm mở nút **Trợ Lý BWAN** → web tự bắn ngầm `POST /api/chat-warmup` đánh thức sẵn GPU L4 (có chống spam qua Upstash Redis + debounce 90 giây).
3. Trong lúc họ gõ câu hỏi, GPU đã thức dậy từ GPU Snapshot (~5–10 giây) → khi bấm Gửi, **`Qwen3.5-9B` full tư duy** trả lời nhanh trong vài giây!
4. Sau 2 phút không có tin nhắn mới (`scaledown_window=120`), Modal tự ngủ về 0 GPU.
5. **Khuyên làm thêm:** vào **Modal Dashboard → Settings → Billing** đặt **Spending Limit = $25** (nhỏ hơn $30 miễn phí) để đảm bảo **không bao giờ phát sinh chi phí ngoài ý muốn**!
