# Hướng Dẫn Chạy Cloud GPU cho BWAN CLUB (`Qwen3.5-9B` + `ChemShield-MI`)

Toàn bộ giao diện website `https://www.bwanclub.com` được giữ nguyên 100% bản gốc. Website tự động dùng mô hình **`Qwen3.5-9B` (Full Thinking Mode) + `ChemShield-MI`** khi có Cloud GPU hoạt động, và tự fallback mượt về bộ trả lời cục bộ khi Cloud GPU tắt.

---

## Cách 1 — Chạy NGAY HÔM NAY (0đ, không thẻ Visa): Kaggle / Google Colab 1-Click

- **File duy nhất cần dùng:** `chemshield-server/BWAN_ChemShield_Cloud_GPU.ipynb` (68 KB, đã đóng gói sẵn cả 3 file artifact thực nghiệm `probe.pt`, `direction_u.pt`, `mi_results.json` có kiểm tra SHA-256).
- **Lấy `CHEMSHIELD_API_KEY`:** Mở file `.env` trong thư mục dự án trên máy bạn (dòng `CHEMSHIELD_API_KEY="..."` — đã đồng bộ khớp sẵn với Secret trên Vercel `bwan-club`).

### Chạy trên Kaggle (Khuyên dùng — 30 giờ/tuần, tối đa 12 tiếng/phiên, tắt PC vẫn chạy!)
1. Vào [kaggle.com/code](https://www.kaggle.com/code) → bấm **New Notebook** → **File → Import Notebook** → chọn `BWAN_ChemShield_Cloud_GPU.ipynb`.
2. Thanh phải **Session options**:
   - **Accelerator:** `GPU T4 x2` (hoặc `GPU P100`)
   - **Internet:** `On`
3. Thanh trên **Add-ons → Secrets** → **Add Secret**:
   - Label: `CHEMSHIELD_API_KEY`
   - Value: *(dán khóa bí mật từ Vercel)* → bật tick xanh cho Notebook.
4. Bấm **Run All** (hoặc **Save Version → Save & Run All** để chạy ngầm trên Cloud của Kaggle — **bạn có thể tắt hẳn PC đi ngủ** trong tối đa 12 tiếng!).
5. Khi thấy thông báo **`✅ ĐÃ KẾT NỐI THÀNH CÔNG VỚI https://www.bwanclub.com`**, chatbot trên web CLB đã tự động dùng Cloud GPU (đồng bộ qua Upstash Redis, không cần copy URL hay deploy lại Vercel).

### Chạy trên Google Colab (T4 16GB miễn phí)
1. Mở [colab.research.google.com](https://colab.research.google.com) → **Upload** file `BWAN_ChemShield_Cloud_GPU.ipynb`.
2. **Runtime → Change runtime type → T4 GPU**.
3. Biểu tượng chìa khóa **Secrets** bên trái → thêm `CHEMSHIELD_API_KEY` (bật Notebook access) → bấm **Runtime → Run all**.

---

## Cách 2 — Cloud 24/7 Miễn Phí (0đ, không thẻ Visa) sau 30 ngày: Hugging Face Spaces ZeroGPU

1. Tạo ngay 1 tài khoản miễn phí tại [huggingface.co/join](https://huggingface.co/join) và xác minh email (để bắt đầu đếm 30 ngày mở khóa ZeroGPU Free — **NVIDIA RTX Pro 6000 Blackwell 48 GB VRAM**).
2. Sau 30 ngày, làm theo 4 bước trong `chemshield-server/hf-space/README.md` để đẩy toàn bộ thư mục `chemshield-server/hf-space/` lên **Private ZeroGPU Space** và gắn `CHEMSHIELD_API_URL`, `CHEMSHIELD_API_FORMAT=hf-gradio`, `HF_TOKEN` vào Vercel.

---

## Cách 3 — Cloud 24/7 Free $30/tháng (nếu sau này có thẻ Debit ảo ngân hàng VN): Modal L4

Toàn bộ cấu hình `chemshield-server/modal_app.py` và container image trên Modal đã build sẵn. Nếu sau này bạn thêm thẻ Debit ảo (MB/Cake/Timo/VCB...) tại `https://modal.com/settings/khoajeff256/billing` (đặt Spending Limit `$25`), chỉ cần chạy:
```powershell
& chemshield-server\.venv\Scripts\modal.exe deploy chemshield-server\modal_app.py
```
rồi gắn URL Modal vào biến `CHEMSHIELD_API_URL` trên Vercel (`CHEMSHIELD_API_FORMAT=chemshield`).
