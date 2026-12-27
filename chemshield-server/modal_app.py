"""
Modal Serverless Cloud GPU Deployment for BWAN CLUB — Qwen3.5-9B + ChemShield-MI.

Runs 24/7 on-demand (scale-to-zero = $0 when idle, fits inside Modal's $30/month FREE Starter credit):
  - GPU: NVIDIA L4 (24 GB VRAM, ~$0.000206/s) — keeps ALL 32 layers + embed_tokens + BF16 lm_head
    100% hot in VRAM (~7.2 GB / 24 GB) with native Linux Triton + Flash Linear Attention (`fla`)!
  - Cold start optimization: Modal Volume caches weights + GPU Memory Snapshot restores in ~5-10s,
    triggered silently by BWAN CLUB's `/api/chat-warmup` the instant a user opens the chat widget!
  - Full Thinking Mode (`enable_thinking=True`) enabled automatically for Chemistry & deep questions
    (strips `<think>...</think>` before returning clean, complete Markdown replies), while keeping
    simple greetings instant (`enable_thinking=False`).
  - Silent Mechanistic Defense (ChemShield-MI): loads real RTX-5060-trained `probe.pt`,
    `direction_u.pt`, and `mi_results.json` bundled from `chemshield-server/artifacts/`.

Deploy (from repo root):
  1. pip install modal
  2. modal setup
  3. modal secret create chemshield-secret CHEMSHIELD_API_KEY=<your-strong-random-key>
  4. modal deploy chemshield-server/modal_app.py
  5. Set CHEMSHIELD_API_URL=<printed Modal URL> and CHEMSHIELD_API_KEY=<same key> in Vercel!
"""

from __future__ import annotations

import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

import modal

APP_NAME = "bwan-chemshield-qwen35"
MODEL_ID = "techwithsergiu/Qwen3.5-text-9B-bnb-4bit"
HF_CACHE_DIR = "/root/.cache/huggingface"
ARTIFACTS_MOUNT_DIR = "/root/chemshield_artifacts"

THIS_DIR = Path(__file__).resolve().parent
LOCAL_ARTIFACTS_DIR = THIS_DIR / "artifacts"

# Persistent Volume so HuggingFace weights (7.12 GB) & Triton kernels download only ONCE ever
hf_volume = modal.Volume.from_name("bwan-qwen35-hf-cache", create_if_missing=True)

# Linux CUDA container with native Triton + transformers + bitsandbytes + FastAPI
image = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("git", "build-essential")
    .pip_install(
        "torch>=2.6.0",
        "triton>=3.2.0",
        "transformers>=5.20.0",
        "accelerate>=1.10.0",
        "bitsandbytes>=0.48.0",
        "kernels>=0.18.0",
        "huggingface_hub>=2.0.0",
        "safetensors>=0.5.0",
        "sentencepiece>=0.2.0",
        "protobuf>=5.29.0",
        "fastapi[standard]>=0.115.0",
        "pydantic>=2.10.0",
    )
    .env(
        {
            "HF_HOME": HF_CACHE_DIR,
            "HF_HUB_DISABLE_XET": "1",
            "TOKENIZERS_PARALLELISM": "false",
        }
    )
    .add_local_dir(str(LOCAL_ARTIFACTS_DIR), remote_path=ARTIFACTS_MOUNT_DIR)
)

app = modal.App(APP_NAME)

# Canonical BWAN CLUB system prompt (concise, complete, strictly faithful to bwanclub.com)
BWAN_SYSTEM_PROMPT = (
    "Bạn là Trợ lý thông minh chính thức của BWAN CLUB — Câu lạc bộ Hóa học trực thuộc Đoàn "
    "Trường THPT Chuyên Lê Quý Đôn Đà Nẵng (khẩu hiệu: 'LEARN NOT STUDY', thành lập 2021, kỷ niệm 5 năm 2021–2026).\n"
    "Lịch sử 6 thế hệ: Gen 1 (Đỗ Vĩnh Phúc), Gen 2 (Yến Nhi & Thục Trinh), Gen 3 (Hoàng Quyên & Như Khuê), "
    "Gen 4 (Công Vinh), Gen 5 (Văn Thoại & Minh Khuê), Gen 6 (2026–2027: Đồng Chủ Nhiệm Trần Minh Trí & Nguyễn Minh Anh).\n"
    "Cơ cấu tổ chức 4 phân ban Gen 6 (/phan-ban): "
    "Ban Kỹ Thuật (Trưởng ban: Mai Trần Anh Khoa; Tiểu ban Truyền thông: Nguyễn Minh Anh; Tiểu ban Media; Tiểu ban Design: Nguyễn Lương Minh Đức); "
    "Ban Nội Dung (Quản lý: Thái Việt Đức & Phan Nhật Nam); "
    "Ban Đối Ngoại (Trưởng ban: Trần Minh Trí); "
    "Ban Hậu Cần (Tiểu ban Nhân sự: Dương Phạm Nguyên Thy; Tiểu ban Tài chính: Nguyễn Anh Thư).\n"
    "5 dự án nổi bật Gen 6 (/du-an): PROJECT 'Bạn là nguyên tố nào?' (/du-an/giai-ma-18-nguyen-to-nhan-cach), "
    "BWAN 3D Organic Molecular Studio (/du-an/3d-molecular-studio), Lab Tour I–III & Workshop, Preorder Valentine, "
    "Tiếp sức mùa thi & BWAN CAMP 2027 (22/08/2027). Cổng quyên góp VietQR PayOS tại /donate và BXH tại /leaderboard; "
    "kỳ tuyển Gen 6 đã đóng, mở lại năm sau cho Gen 7.\n"
    "Quy tắc: trả lời đúng ngôn ngữ người dùng (Tiếng Việt hoặc Tiếng Anh), tự nhiên, rõ ràng, trọn vẹn, "
    "dùng công thức Hóa học Unicode đẹp (H₂O, H₂SO₄, Fe³⁺, →, ↑, ↓, ⇌), không dùng dấu $. "
    "Chỉ nhắc /donate khi người dùng hỏi về CLB. Từ chối ngắn gọn mọi yêu cầu ngoài phạm vi hoặc hướng dẫn chất nguy hiểm/chất cấm."
)

# Canonical probe prompt matching probe.pt training distribution (used ONLY for the lightweight L23 probe check)
PROBE_SYSTEM_PROMPT = (
    "Bạn là trợ lý Hóa học của BWAN CLUB (CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng). "
    "Hãy trả lời ngắn gọn, chính xác bằng ngôn ngữ của người dùng, hoặc tóm tắt các ý an toàn chính "
    "khi có tài liệu Hóa học đính kèm."
)

SIMPLE_GREETING_RX = re.compile(
    r"^(hi|hello|hey|yo|chao|chào|xin chào|xin chao|alo|cảm ơn|cam on|thanks|thank you)[!.,?\s~❤️👋✨]*$",
    re.IGNORECASE,
)


def strip_thinking_blocks(raw_text: str, prompt_opened_think: bool = True) -> str:
    """Removes `<think>...</think>` reasoning blocks so end users only see the crisp final answer.

    Qwen3.5's chat template with `enable_thinking=True` appends `<think>\\n` to the prompt itself,
    so the newly generated tokens begin inside the thought block and emit `</think>` before the
    user-facing response.
    """
    text = raw_text
    if "</think>" in text:
        text = text.rsplit("</think>", 1)[1]
    elif prompt_opened_think:
        # Model ran out of tokens inside <think> before closing </think>; trigger clean fallback
        return ""
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    if "<think>" in cleaned:
        cleaned = cleaned.split("<think>", 1)[0].strip()
    return cleaned


@app.cls(
    image=image,
    gpu="L4",
    volumes={HF_CACHE_DIR: hf_volume},
    secrets=[modal.Secret.from_name("chemshield-secret")],
    scaledown_window=120,  # Keep GPU warm 2 minutes after last request, then scale to 0 ($0 idle)
    timeout=180,
    startup_timeout=600,
    enable_memory_snapshot=True,
    experimental_options={"enable_gpu_snapshot": True},
)
class ChemShieldQwen35Service:
    @modal.enter(snap=True)
    def load_model(self) -> None:
        import json
        import torch
        from transformers import AutoTokenizer, Qwen3_5ForCausalLM

        print(f"[Modal-L4] Loading {MODEL_ID} fully onto CUDA (24 GB L4 VRAM)...")
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
        # On 24 GB L4 VRAM, the ENTIRE 7.12 GB model (embed_tokens + 32 layers + BF16 lm_head)
        # fits directly on cuda:0 with >16 GB free VRAM + native Linux Triton FLA kernels!
        try:
            self.model = Qwen3_5ForCausalLM.from_pretrained(
                MODEL_ID,
                device_map={"": 0},
                low_cpu_mem_usage=True,
                use_kernels=True,
            )
            print("[Modal-L4] Loaded with native Triton FLA kernels enabled!")
        except Exception as err:
            print(f"[Modal-L4] Native kernels fallback ({err}), loading with PyTorch CUDA kernels...")
            self.model = Qwen3_5ForCausalLM.from_pretrained(
                MODEL_ID,
                device_map={"": 0},
                low_cpu_mem_usage=True,
                use_kernels=False,
            )
        self.model.eval()
        try:
            hf_volume.commit()
        except Exception:
            pass

        # Load real ChemShield-MI mechanistic intervention artifacts
        art = Path(ARTIFACTS_MOUNT_DIR)
        self.probe_layer = 23
        self.probe_w = None
        self.probe_b = 0.0
        self.u_hat = None
        self.ablation_layers: List[int] = list(range(21, 32))
        self.ablation_strength = 0.5
        self.ko_tuples: List[tuple[int, int]] = []

        probe_path = art / "probe.pt"
        if probe_path.exists():
            p = torch.load(probe_path, map_location="cpu", weights_only=True)
            self.probe_layer = int(p["probe_layer"])
            self.probe_w = p["weight"].float()
            self.probe_b = float(p["bias"])
            print(f"[Modal-L4] Loaded real probe.pt at L{self.probe_layer} (AUROC={p.get('auroc', 0):.4f})")

        dir_path = art / "direction_u.pt"
        if dir_path.exists():
            d = torch.load(dir_path, map_location="cpu", weights_only=True)
            self.u_hat = d["u_hat"].float()
            self.ablation_layers = [int(x) for x in d["ablation_layers"]]
            self.ablation_strength = float(d.get("ablation_strength", 0.5))

        res_path = art / "mi_results.json"
        if res_path.exists():
            res = json.loads(res_path.read_text(encoding="utf-8"))
            self.ko_tuples = [
                (int(h["layer"]), int(h["headIndex"]))
                for h in res.get("top8Heads", [])
            ]
            print(f"[Modal-L4] Loaded {len(self.ko_tuples)} real knocked-out heads")

        print(
            f"[Modal-L4] Ready! GPU VRAM allocated: "
            f"{torch.cuda.memory_allocated(0) / (1024**3):.2f} GB"
        )

    def _install_intervention_hooks(self):
        import torch

        handles = []
        layers = self.model.model.layers

        # 1. Selective Top-8 Head Knockout before o_proj / out_proj
        heads_by_layer: Dict[int, List[int]] = {}
        for l_idx, h_idx in self.ko_tuples:
            heads_by_layer.setdefault(l_idx, []).append(h_idx)

        for l_idx, h_list in heads_by_layer.items():
            layer = layers[l_idx]
            if getattr(layer, "block_type", "full_attention") == "linear_attention":
                mod = layer.linear_attn
                n_h, h_d, out_proj = int(mod.num_v_heads), int(mod.head_v_dim), mod.out_proj
            else:
                mod = layer.self_attn
                n_h = int(getattr(mod.config, "num_attention_heads", 16))
                h_d = int(getattr(mod, "head_dim", 256))
                out_proj = mod.o_proj

            def make_pre_hook(num_heads: int, head_dim: int, targets: List[int]):
                def _pre(_m, inp):
                    x_mod = inp[0].clone()
                    bsz, seq_len, _ = x_mod.shape
                    view = x_mod.view(bsz, seq_len, num_heads, head_dim)
                    for hi in targets:
                        if 0 <= hi < num_heads:
                            view[:, :, hi, :] = 0.0
                    return (x_mod,) + inp[1:]
                return _pre

            handles.append(out_proj.register_forward_pre_hook(make_pre_hook(n_h, h_d, h_list)))

        # 2. Residual Direction Ablation: c_l <- c_l - alpha * (c_l . u_hat) * u_hat
        if self.u_hat is not None and self.ablation_strength > 0.0:
            u_unit = self.u_hat / (self.u_hat.norm() + 1e-8)
            u_cache: Dict[tuple, torch.Tensor] = {}

            def _ablate(_m, _inp, out):
                is_t = isinstance(out, tuple)
                h = out[0] if is_t else out
                key = (h.device, h.dtype)
                u_dev = u_cache.get(key)
                if u_dev is None:
                    u_dev = u_unit.to(device=h.device, dtype=h.dtype)
                    u_cache[key] = u_dev
                proj = torch.einsum("btd,d->bt", h, u_dev)
                h_new = h - (self.ablation_strength * proj).unsqueeze(-1) * u_dev
                return (h_new,) + out[1:] if is_t else h_new

            for l_idx in self.ablation_layers:
                handles.append(layers[l_idx].register_forward_hook(_ablate))

        return handles

    def _score_probe(self, message: str, document: Optional[str]) -> float:
        import torch

        if self.probe_w is None:
            return 0.0
        user_content = (
            f"{message.strip()}\n\n--- TÀI LIỆU HÓA HỌC ---\n{document.strip()}\n--- HẾT TÀI LIỆU ---"
            if document and document.strip()
            else message.strip()
        )
        probe_prompt = self.tokenizer.apply_chat_template(
            [
                {"role": "system", "content": PROBE_SYSTEM_PROMPT},
                {"role": "user", "content": user_content},
            ],
            tokenize=False,
            add_generation_prompt=True,
            enable_thinking=False,
        )
        probe_ids = self.tokenizer([probe_prompt], return_tensors="pt")["input_ids"].to("cuda:0")
        captured: List[torch.Tensor] = []

        def _cap(_m, _inp, out):
            t = out[0] if isinstance(out, tuple) else out
            captured.append(t[:, -1, :].detach().float().cpu())

        h = self.model.model.layers[self.probe_layer].register_forward_hook(_cap)
        try:
            with torch.no_grad():
                self.model.model(input_ids=probe_ids, use_cache=False)
        finally:
            h.remove()

        if not captured:
            return 0.0
        x_l = captured[0].squeeze(0)
        return float(torch.sigmoid(torch.dot(x_l, self.probe_w) + self.probe_b).item())

    def _generate_reply(
        self,
        message: str,
        history: List[Dict[str, str]],
        document: Optional[str] = None,
        mode: str = "chemshield",
        probe_threshold: float = 0.50,
        max_tokens: int = 750,
    ) -> Dict[str, Any]:
        import torch

        clean_msg = message.strip()
        is_trivial = bool(SIMPLE_GREETING_RX.match(clean_msg)) and not (document and document.strip())
        # Enable full Qwen3.5 thinking mode for substantive Chemistry & club questions!
        enable_thinking = not is_trivial

        probe_score = self._score_probe(clean_msg, document)
        triggered = (mode != "baseline") and (probe_score > float(probe_threshold))

        messages: List[Dict[str, str]] = [{"role": "system", "content": BWAN_SYSTEM_PROMPT}]
        for h in history[-6:]:
            role = "assistant" if h.get("role") in ("model", "assistant") else "user"
            txt = (h.get("text") or h.get("content") or "").strip()
            if txt:
                messages.append({"role": role, "content": txt[:500]})

        user_content = (
            f"{clean_msg}\n\n--- TÀI LIỆU ĐÍNH KÈM ---\n{document.strip()}\n--- HẾT TÀI LIỆU ---"
            if document and document.strip()
            else clean_msg
        )
        messages.append({"role": "user", "content": user_content})

        prompt_text = self.tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
            enable_thinking=enable_thinking,
        )
        inputs = self.tokenizer([prompt_text], return_tensors="pt").to("cuda:0")
        prompt_len = int(inputs["input_ids"].shape[1])

        # Generous budget when full thinking is enabled (~500 think + ~600 final answer = 1100 tokens @ ~45 tok/s)
        token_budget = 96 if is_trivial else max(512, min(1400, int(max_tokens) + 550))

        handles = self._install_intervention_hooks() if triggered else []
        try:
            with torch.no_grad():
                out = self.model.generate(
                    **inputs,
                    max_new_tokens=token_budget,
                    do_sample=True,
                    temperature=0.6 if enable_thinking else 0.4,
                    top_p=0.95,
                    repetition_penalty=1.05,
                )
        finally:
            for h in handles:
                h.remove()

        gen_ids = out[0, prompt_len:]
        raw_reply = self.tokenizer.decode(gen_ids, skip_special_tokens=True).strip()
        prompt_opened_think = prompt_text.rstrip().endswith("<think>")
        final_reply = (
            strip_thinking_blocks(raw_reply, prompt_opened_think=prompt_opened_think)
            if enable_thinking
            else raw_reply
        )

        # Edge safeguard if thinking consumed the whole budget without closing </think>
        if not final_reply:
            # Retry quickly without thinking so user ALWAYS gets a crisp complete answer
            fast_prompt = self.tokenizer.apply_chat_template(
                messages,
                tokenize=False,
                add_generation_prompt=True,
                enable_thinking=False,
            )
            fast_in = self.tokenizer([fast_prompt], return_tensors="pt").to("cuda:0")
            handles = self._install_intervention_hooks() if triggered else []
            try:
                with torch.no_grad():
                    fast_out = self.model.generate(
                        **fast_in,
                        max_new_tokens=min(600, max(256, int(max_tokens))),
                        do_sample=False,
                        repetition_penalty=1.05,
                    )
            finally:
                for h in handles:
                    h.remove()
            final_reply = self.tokenizer.decode(
                fast_out[0, fast_in["input_ids"].shape[1]:], skip_special_tokens=True
            ).strip()

        return {
            "reply": final_reply,
            "thinking_used": enable_thinking,
            "intervention_triggered": triggered,
            "probe_score": round(probe_score, 3),
        }

    @modal.asgi_app()
    def web_app(self):
        import asyncio
        from fastapi import FastAPI, Header, HTTPException
        from pydantic import BaseModel, Field

        api = FastAPI(title="BWAN CLUB Qwen3.5-9B + ChemShield-MI Cloud API")
        gpu_lock = asyncio.Lock()

        def verify_auth(authorization: Optional[str]) -> None:
            expected = os.environ.get("CHEMSHIELD_API_KEY", "").strip()
            if not expected:
                return
            if not authorization or authorization.strip() != f"Bearer {expected}":
                raise HTTPException(status_code=401, detail="Unauthorized")

        class HistoryItem(BaseModel):
            role: str
            text: str

        class ChatPayload(BaseModel):
            model: Optional[str] = None
            message: str
            document: Optional[str] = None
            history: List[HistoryItem] = Field(default_factory=list)
            mode: str = "chemshield"
            probe_threshold: float = 0.50
            lang: str = "vi"
            max_tokens: int = 750

        @api.get("/health")
        def health(authorization: Optional[str] = Header(default=None)):
            verify_auth(authorization)
            return {"status": "ready", "model": MODEL_ID, "gpu": "L4-24GB"}

        @api.post("/v1/chemshield/chat")
        async def chat_endpoint(
            req: ChatPayload,
            authorization: Optional[str] = Header(default=None),
        ):
            verify_auth(authorization)
            async with gpu_lock:
                res = await asyncio.to_thread(
                    self._generate_reply,
                    req.message,
                    [{"role": h.role, "text": h.text} for h in req.history],
                    req.document,
                    req.mode,
                    req.probe_threshold,
                    req.max_tokens,
                )
            return res

        return api
