---
title: BWAN CLUB Qwen3.5-9B + ChemShield-MI
emoji: 🧪
colorFrom: blue
colorTo: indigo
sdk: gradio
sdk_version: 5.25.0
python_version: 3.12
app_file: app.py
pinned: false
---

# BWAN CLUB — Hugging Face Spaces ZeroGPU 24/7 (`Qwen3.5-9B` + `ChemShield-MI`)

Gói triển khai **Cloud 24/7 miễn phí (0đ, KHÔNG cần thẻ Visa)** chạy trên **Hugging Face Spaces ZeroGPU** (GPU động **NVIDIA RTX Pro 6000 Blackwell 48 GB VRAM**).

### Điều kiện kích hoạt ZeroGPU Free (0đ, không cần thẻ)
- Tài khoản Hugging Face đã tạo **trên 30 ngày** và đã xác minh email (đăng ký sớm ngay hôm nay tại [huggingface.co/join](https://huggingface.co/join)).
- Có thể để **Private Space** để bảo mật hoàn toàn mã nguồn & hạn mức GPU.

### Hướng dẫn đẩy lên 24/7 (3 bước — chỉ mất ~3 phút)
1. Vào [huggingface.co/new-space](https://huggingface.co/new-space):
   - **Space name:** `bwan-chemshield-qwen35`
   - **SDK:** `Gradio`
   - **Hardware:** chọn **ZeroGPU (Free)**
   - **Visibility:** chọn **Private** (khuyên dùng)
2. Upload toàn bộ thư mục `chemshield-server/hf-space/` (gồm `app.py`, `requirements.txt`, `README.md`, và thư mục `artifacts/` chứa `probe.pt`, `direction_u.pt`, `mi_results.json`) lên Space:
   ```bash
   pip install -U huggingface_hub
   huggingface-cli login
   huggingface-cli upload <HF_USERNAME>/bwan-chemshield-qwen35 chemshield-server/hf-space . --repo-type=space
   ```
3. Trong Space → **Settings → Variables and secrets**, thêm **Secret**:
   - `CHEMSHIELD_API_KEY` = cùng khóa bí mật trên Vercel `bwan-club`.
4. Trên Vercel Dashboard (`bwan-club` → Settings → Environment Variables, chọn Production), thêm:
   - `CHEMSHIELD_API_URL` = `https://<HF_USERNAME>-bwan-chemshield-qwen35.hf.space`
   - `CHEMSHIELD_API_FORMAT` = `hf-gradio`
   - `HF_TOKEN` = Hugging Face Access Token (`Read` token từ [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens))
5. Redeploy Vercel — xong! `https://www.bwanclub.com` tự gọi ngầm `Qwen3.5-9B` + `ChemShield-MI` + full thinking + đánh thức tự động `/api/chat-warmup` **24/7 hoàn toàn miễn phí**.
