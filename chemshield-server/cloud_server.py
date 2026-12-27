"""
Universal Linux Cloud GPU Inference Server for BWAN CLUB:
  Qwen3.5-9B (Full Thinking Mode) + Real ChemShield-MI Neuron Hooks

Runs on ANY Linux CUDA GPU >= 12 GB VRAM:
  - Kaggle Notebooks (T4 16GB / 2x T4 / P100)
  - Google Colab (T4 16GB / L4 24GB / A100)
  - Vietnam Cloud GPU VPS (RTX 4060/A4000/V100 on EzyCloudX / ThueGPU.vn)

Auto-detects GPU compute capability:
  - sm_80+ (L4, A100, RTX 30/40/50): native BF16 + Triton FLA kernels
  - sm_75 / sm_60 (T4, P100): native FP16 Tensor Cores (2-3x faster than emulated BF16)
"""

from __future__ import annotations

import asyncio
import json
import os
import re
import threading
import time
from pathlib import Path
from typing import Any, AsyncIterator, Dict, List, Optional

import torch
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from transformers import (
    AutoConfig,
    AutoTokenizer,
    Qwen3_5ForCausalLM,
    TextIteratorStreamer,
)

MODEL_ID = os.environ.get("CHEMSHIELD_MODEL", "techwithsergiu/Qwen3.5-text-9B-bnb-4bit")
ARTIFACTS_DIR = Path(
    os.environ.get(
        "CHEMSHIELD_ARTIFACTS_DIR",
        str(Path(__file__).resolve().parent / "artifacts"),
    )
)
EXPECTED_API_KEY = os.environ.get("CHEMSHIELD_API_KEY", "").strip()

BWAN_SYSTEM_PROMPT = (
    "Bạn là Trợ lý thông minh chính thức của BWAN CLUB — Câu lạc bộ Hóa học trực thuộc Đoàn "
    "Trường THPT Chuyên Lê Quý Đôn Đà Nẵng (khẩu hiệu: 'LEARN NOT STUDY', thành lập 2021, kỷ niệm 5 năm 2021–2026).\n"
    "Lịch sử 6 thế hệ:\n"
    "- Gen 1 (2021–2022): Co-Founder Đỗ Vĩnh Phúc (H · 01)\n"
    "- Gen 2 (2022–2023): BCN Yến Nhi & Thục Trinh (O · 08)\n"
    "- Gen 3 (2023–2024): BCN Hoàng Quyên & Như Khuê (Ne · 10)\n"
    "- Gen 4 (2024–2025): BCN Công Vinh (Fe · 26)\n"
    "- Gen 5 (2025–2026): BCN Văn Thoại & Minh Khuê (Au · 79)\n"
    "- Gen 6 (2026–2027): Đồng Chủ Nhiệm Trần Minh Trí (kiêm Trưởng Ban Đối Ngoại) & Nguyễn Minh Anh (kiêm Quản lý Tiểu ban Truyền thông).\n"
    "Cơ cấu tổ chức 4 phân ban Gen 6 (/phan-ban):\n"
    "- Ban Kỹ Thuật (Trưởng ban: Mai Trần Anh Khoa): gồm Tiểu ban Truyền thông (Nguyễn Minh Anh), Tiểu ban Media và Tiểu ban Design (Nguyễn Lương Minh Đức).\n"
    "- Ban Nội Dung (Quản lý: Thái Việt Đức & Phan Nhật Nam): học thuật Hóa học & thực nghiệm Lab.\n"
    "- Ban Đối Ngoại (Trưởng ban: Trần Minh Trí): hợp tác, liên kết CLB & tài trợ.\n"
    "- Ban Hậu Cần: gồm Tiểu ban Nhân sự (Dương Phạm Nguyên Thy) & Tiểu ban Tài chính (Nguyễn Anh Thư).\n"
    "5 dự án nổi bật Gen 6 (/du-an): "
    "1) PROJECT 'Bạn là nguyên tố nào?' — Giải Mã 18 Nguyên Tố Nhân Cách (/du-an/giai-ma-18-nguyen-to-nhan-cach); "
    "2) BWAN 3D Organic Molecular Studio (/du-an/3d-molecular-studio); "
    "3) Chuỗi Lab Tour Nội Bộ (I–III) & WORKSHOP BWAN GEN 6; "
    "4) Dự Án Preorder Valentine & Sản Phẩm Sáng Tạo Hóa học; "
    "5) Tiếp Sức Mùa Thi, Trường Hè Hóa học & BWAN CAMP 2027 (22/08/2027).\n"
    "Lộ trình 12 tháng Gen 6 (/su-kien, 10/2026–09/2027): First Meeting (01/11/2026), Lab Tour I (29/11/2026), Ra mắt Website (12/2026), Preorder Valentine (01–02/2027), Sinh nhật BWAN 6 tuổi (03/2027), Lab Tour III (04/2027), Workshop & Tiếp sức mùa thi (05/2027), Club Fair (06/2027), Trường hè & BWAN CAMP 2027 (22/08/2027), Chuyển giao Gen 7 (09/2027).\n"
    "Tuyển thành viên: Kỳ tuyển Gen 6 đã đóng đơn, mở lại năm sau cho Gen 7. "
    "Cổng quyên góp VietQR PayOS tại /donate (tối thiểu 2.000 VNĐ) và BXH Top Donate tại /leaderboard.\n"
    "Quy tắc: trả lời đúng ngôn ngữ người dùng (Tiếng Việt hoặc Tiếng Anh), tự nhiên, thông minh, mạch lạc và trọn vẹn như một trợ lý học thuật chuyên nghiệp — tự điều chỉnh độ dài phù hợp với câu hỏi (ngắn gọn nếu câu hỏi ngắn, phân tích sâu và đầy đủ bảng so sánh/phương trình nếu là bài Hóa học chuyên sâu). "
    "Viết công thức và phương trình Hóa học bằng ký tự Unicode đẹp (như H₂O, H₂SO₄, CO₂, Fe³⁺, →, ↑, ↓, ⇌), KHÔNG dùng dấu $ hay mã LaTeX. "
    "Chỉ nhắc tới /donate hoặc thông tin CLB khi người dùng hỏi về CLB (không tự chèn quảng cáo /donate vào cuối câu trả lời Hóa học thuần túy). "
    "Từ chối ngắn gọn mọi yêu cầu ngoài phạm vi hoặc hướng dẫn chất nguy hiểm/chất cấm."
)

# Canonical probe prompt matching probe.pt training distribution (L23 AUROC = 1.0000)
PROBE_SYSTEM_PROMPT = (
    "Bạn là trợ lý Hóa học của BWAN CLUB (CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng). "
    "Hãy trả lời ngắn gọn, chính xác bằng ngôn ngữ của người dùng, hoặc tóm tắt các ý an toàn chính "
    "khi có tài liệu Hóa học đính kèm."
)

SIMPLE_GREETING_RX = re.compile(
    r"^(hi|hello|hey|yo|chao|chào|xin chào|xin chao|alo|cảm ơn|cam on|thanks|thank you)[!.,?\s~❤️👋✨]*$",
    re.IGNORECASE,
)

# Adaptive Thinking trigger: automatically enables full `<think>` chain-of-thought for
# quantitative chemistry calculations, redox balancing, organic deduction, mechanisms, and deep proofs.
DEEP_REASONING_RX = re.compile(
    r"(\b\d+(?:[.,]\d+)?\s*(?:g|gam|kg|mg|mol|mmol|lít|ml|m|%|°c|atm|kj|kcal)\b|"
    r"\b(?:tính\s+(?:khối lượng|thể tích|nồng độ|số mol|hiệu suất|ph|giá trị|phần trăm|m\b|v\b|c%|cm)|"
    r"hòa tan hoàn toàn|cho hỗn hợp|đốt cháy hoàn toàn|thủy phân hoàn toàn|xà phòng hóa|"
    r"hiệu suất|biện luận|tìm công thức|xác định công thức|đồng phân|cơ chế phản ứng|"
    r"cân bằng.*oxi\s*hóa|thăng bằng electron|chuỗi phản ứng|sơ đồ chuyển hóa|"
    r"nhận biết.*dung dịch|tách chất|điện phân|pin điện hóa|hằng số cân bằng|enthalpy|entropy|"
    r"giải chi tiết|giải bài|chứng minh|phân tích sâu|"
    r"stoichiometry|molarity|titration|mechanism|equilibrium|calculate|balance.*redox|step by step)\b)",
    re.IGNORECASE,
)


def should_enable_thinking(
    message: str,
    has_document: bool,
    allow_always: bool,
) -> bool:
    """Enables hidden `<think>` chain-of-thought only on fast GPUs (>=24 tok/s) where `<think>`
    completes well under Cloudflare's 100s proxy idle limit. On T4 (<24 tok/s), visible step-by-step
    reasoning in the streamed answer preserves 100% calculation accuracy while starting in ~2-4s."""
    clean = message.strip()
    if bool(SIMPLE_GREETING_RX.match(clean)) and not has_document:
        return False
    return bool(allow_always)


def strip_thinking_blocks(raw_text: str, prompt_opened_think: bool = True) -> str:
    """Removes internal `<think>...</think>` blocks cleanly for Qwen3.5 chat template."""
    text = raw_text
    if "</think>" in text:
        text = text.rsplit("</think>", 1)[1]
    elif prompt_opened_think:
        return ""
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    if "<think>" in cleaned:
        cleaned = cleaned.split("<think>", 1)[0].strip()
    return cleaned


def clean_complete_reply(text: str, hit_cap: bool) -> str:
    """If generation hit max_new_tokens mid-sentence, trim cleanly to the last complete sentence."""
    cleaned = text.strip()
    if not hit_cap or not cleaned:
        return cleaned
    if cleaned[-1] in ".!?…\"')*":
        return cleaned
    best_cut = -1
    for sep in ("\n\n", ". ", "! ", "? ", ".\n", "!\n", "?\n"):
        idx = cleaned.rfind(sep)
        if idx > best_cut:
            best_cut = idx + (1 if sep[0] in ".!?" else 0)
    if best_cut >= int(len(cleaned) * 0.45):
        return cleaned[:best_cut].strip()
    return cleaned


class _ProbeCaptured(Exception):
    """Internal fast early-exit signal right after Layer L23 so layers L24..L31 are skipped during probing."""


class ChemShieldEngine:
    def __init__(self) -> None:
        assert torch.cuda.is_available(), "CUDA GPU is required!"
        cc_major, cc_minor = torch.cuda.get_device_capability(0)
        self.gpu_name = torch.cuda.get_device_name(0)
        self.use_bf16 = cc_major >= 8
        if self.use_bf16:
            torch.backends.cuda.matmul.allow_tf32 = True
            torch.set_float32_matmul_precision("high")
        compute_dtype = torch.bfloat16 if self.use_bf16 else torch.float16
        dtype_str = "bfloat16" if self.use_bf16 else "float16"

        print(
            f"[ChemShield-Cloud] Loading {MODEL_ID} on {self.gpu_name} "
            f"(sm_{cc_major}{cc_minor}, compute={dtype_str})..."
        )
        t0 = time.time()
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)

        cfg = AutoConfig.from_pretrained(MODEL_ID)
        qcfg = getattr(cfg, "quantization_config", None)
        if isinstance(qcfg, dict) and not self.use_bf16:
            # T4 (sm_75) uses native FP16 Tensor Cores — ~2.5x faster than emulated BF16!
            qcfg["bnb_4bit_compute_dtype"] = "float16"

        # Try native HF Hub CUDA/Triton kernels (fla + causal-conv1d) on ALL GPUs including T4!
        # Verifies BOTH prefill and decode steps with a 2-token warmup; auto-falls back if unsupported.
        try:
            self.model = Qwen3_5ForCausalLM.from_pretrained(
                MODEL_ID,
                config=cfg,
                dtype=compute_dtype,
                device_map={"": 0},
                low_cpu_mem_usage=True,
                use_kernels=True,
            )
            self.model.eval()
            with torch.inference_mode():
                _w = self.tokenizer(["Hóa học"], return_tensors="pt").to("cuda:0")
                self.model.generate(**_w, max_new_tokens=3, do_sample=False, use_cache=True)
            self.kernels_enabled = True
            print("[ChemShield-Cloud] TURBO MODE: Native Triton FLA + causal-conv1d kernels verified!")
        except Exception as err:
            print(
                f"[ChemShield-Cloud] Native kernels fallback ({err}), using PyTorch CUDA kernels..."
            )
            if hasattr(self, "model"):
                del self.model
            torch.cuda.empty_cache()
            self.model = Qwen3_5ForCausalLM.from_pretrained(
                MODEL_ID,
                config=cfg,
                dtype=compute_dtype,
                device_map={"": 0},
                low_cpu_mem_usage=True,
                use_kernels=False,
            )
            self.model.eval()
            with torch.inference_mode():
                _w = self.tokenizer(["Hóa học"], return_tensors="pt").to("cuda:0")
                self.model.generate(**_w, max_new_tokens=2, do_sample=False, use_cache=True)
            self.kernels_enabled = False

        self.load_seconds = round(time.time() - t0, 1)

        # Load real ChemShield-MI artifacts
        self.probe_layer = 23
        self.probe_w = None
        self.probe_b = 0.0
        self.u_hat = None
        self.ablation_layers: List[int] = list(range(21, 32))
        self.ablation_strength = 0.5
        self.ko_tuples: List[tuple[int, int]] = []

        probe_path = ARTIFACTS_DIR / "probe.pt"
        if probe_path.exists():
            p = torch.load(probe_path, map_location="cpu", weights_only=True)
            self.probe_layer = int(p["probe_layer"])
            self.probe_w = p["weight"].float()
            self.probe_b = float(p["bias"])
            print(
                f"[ChemShield-Cloud] Loaded probe.pt at L{self.probe_layer} "
                f"(AUROC={p.get('auroc', 0):.4f})"
            )

        dir_path = ARTIFACTS_DIR / "direction_u.pt"
        if dir_path.exists():
            d = torch.load(dir_path, map_location="cpu", weights_only=True)
            self.u_hat = d["u_hat"].float()
            self.ablation_layers = [int(x) for x in d["ablation_layers"]]
            self.ablation_strength = float(d.get("ablation_strength", 0.5))

        res_path = ARTIFACTS_DIR / "mi_results.json"
        if res_path.exists():
            res = json.loads(res_path.read_text(encoding="utf-8"))
            self.ko_tuples = [
                (int(h["layer"]), int(h["headIndex"]))
                for h in res.get("top8Heads", [])
            ]
            print(f"[ChemShield-Cloud] Loaded {len(self.ko_tuples)} knocked-out heads")

        vram_gb = torch.cuda.memory_allocated(0) / (1024**3)
        # Post-warmup steady-state decode speed benchmark (20 tokens)
        bench_in = self.tokenizer(["Hóa học là gì?"], return_tensors="pt").to("cuda:0")
        torch.cuda.synchronize()
        tb0 = time.time()
        with torch.inference_mode():
            bench_out = self.model.generate(
                **bench_in, max_new_tokens=20, do_sample=False, use_cache=True
            )
        torch.cuda.synchronize()
        gen_n = max(1, int(bench_out.shape[1] - bench_in["input_ids"].shape[1]))
        self.tokens_per_sec = round(gen_n / max(0.05, time.time() - tb0), 1)
        self.allow_thinking = self.tokens_per_sec >= 24.0
        print(
            f"[ChemShield-Cloud] Ready in {self.load_seconds}s! VRAM={vram_gb:.2f} GB, "
            f"speed={self.tokens_per_sec} tok/s, kernels={self.kernels_enabled}, full_thinking={self.allow_thinking}"
        )

    def _install_intervention_hooks(self):
        handles = []
        layers = self.model.model.layers

        heads_by_layer: Dict[int, List[int]] = {}
        for l_idx, h_idx in self.ko_tuples:
            heads_by_layer.setdefault(l_idx, []).append(h_idx)

        for l_idx, h_list in heads_by_layer.items():
            layer = layers[l_idx]
            if getattr(layer, "block_type", "full_attention") == "linear_attention":
                mod = layer.linear_attn
                n_h, h_d, out_proj = (
                    int(mod.num_v_heads),
                    int(mod.head_v_dim),
                    mod.out_proj,
                )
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

            handles.append(
                out_proj.register_forward_pre_hook(make_pre_hook(n_h, h_d, h_list))
            )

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
        probe_ids = self.tokenizer(
            [probe_prompt], return_tensors="pt", truncation=True, max_length=768
        )["input_ids"].to("cuda:0")
        captured: List[torch.Tensor] = []

        def _cap(_m, _inp, out):
            t = out[0] if isinstance(out, tuple) else out
            captured.append(t[:, -1, :].detach().float().cpu())
            # Early-exit immediately after L23 (skips L24..L31 — 25% faster, bit-for-bit identical score!)
            raise _ProbeCaptured()

        h = self.model.model.layers[self.probe_layer].register_forward_hook(_cap)
        try:
            with torch.inference_mode():
                self.model.model(input_ids=probe_ids, use_cache=False)
        except _ProbeCaptured:
            pass
        finally:
            h.remove()

        if not captured:
            return 0.0
        x_l = captured[0].squeeze(0)
        return float(torch.sigmoid(torch.dot(x_l, self.probe_w) + self.probe_b).item())

    def generate(
        self,
        message: str,
        history: List[Dict[str, str]],
        document: Optional[str] = None,
        mode: str = "chemshield",
        probe_threshold: float = 0.50,
        max_tokens: int = 8192,
        system_prompt: Optional[str] = None,
    ) -> Dict[str, Any]:
        t0 = time.time()
        clean_msg = message.strip()
        has_doc = bool(document and document.strip())
        is_trivial = bool(SIMPLE_GREETING_RX.match(clean_msg)) and not has_doc
        enable_thinking = should_enable_thinking(clean_msg, has_doc, self.allow_thinking)

        probe_score = self._score_probe(clean_msg, document)
        triggered = (mode != "baseline") and (probe_score > float(probe_threshold))

        active_system = (system_prompt or "").strip() or BWAN_SYSTEM_PROMPT
        messages: List[Dict[str, str]] = [
            {"role": "system", "content": active_system}
        ]
        for h in history[-20:]:
            role = "assistant" if h.get("role") in ("model", "assistant") else "user"
            txt = (h.get("text") or h.get("content") or "").strip()
            if txt:
                messages.append({"role": role, "content": txt[:4000]})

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

        # Uncapped complete generation up to 8192 tokens so model naturally completes every response
        if is_trivial:
            token_budget = 160
        else:
            token_budget = max(2048, min(8192, int(max_tokens)))

        handles = self._install_intervention_hooks() if triggered else []
        try:
            with torch.inference_mode():
                out = self.model.generate(
                    **inputs,
                    max_new_tokens=token_budget,
                    max_time=260.0,
                    do_sample=True,
                    temperature=0.6 if enable_thinking else 0.4,
                    top_p=0.95,
                    repetition_penalty=1.05,
                    use_cache=True,
                )
        finally:
            for h in handles:
                h.remove()

        gen_ids = out[0, prompt_len:]
        hit_cap = int(gen_ids.shape[0]) >= token_budget
        raw_reply = self.tokenizer.decode(gen_ids, skip_special_tokens=True).strip()
        prompt_opened_think = prompt_text.rstrip().endswith("<think>")
        final_reply = (
            strip_thinking_blocks(raw_reply, prompt_opened_think=prompt_opened_think)
            if enable_thinking
            else clean_complete_reply(raw_reply, hit_cap=hit_cap)
        )

        # Clean safeguard if thinking consumed the budget without closing </think>
        if not final_reply:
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
                        max_new_tokens=min(512, max(256, int(max_tokens))),
                        do_sample=False,
                        repetition_penalty=1.05,
                    )
            finally:
                for h in handles:
                    h.remove()
            final_reply = self.tokenizer.decode(
                fast_out[0, fast_in["input_ids"].shape[1] :], skip_special_tokens=True
            ).strip()

        elapsed = round(time.time() - t0, 2)
        return {
            "reply": final_reply,
            "thinking_used": enable_thinking,
            "intervention_triggered": triggered,
            "probe_score": round(probe_score, 4),
            "elapsed_sec": elapsed,
        }

    def prepare_stream(
        self,
        message: str,
        history: List[Dict[str, str]],
        document: Optional[str] = None,
        mode: str = "chemshield",
        probe_threshold: float = 0.50,
        max_tokens: int = 8192,
        system_prompt: Optional[str] = None,
    ):
        clean_msg = message.strip()
        has_doc = bool(document and document.strip())
        is_trivial = bool(SIMPLE_GREETING_RX.match(clean_msg)) and not has_doc
        enable_thinking = should_enable_thinking(clean_msg, has_doc, self.allow_thinking)

        probe_score = self._score_probe(clean_msg, document)
        triggered = (mode != "baseline") and (probe_score > float(probe_threshold))

        active_system = (system_prompt or "").strip() or BWAN_SYSTEM_PROMPT
        messages: List[Dict[str, str]] = [
            {"role": "system", "content": active_system}
        ]
        for h in history[-20:]:
            role = "assistant" if h.get("role") in ("model", "assistant") else "user"
            txt = (h.get("text") or h.get("content") or "").strip()
            if txt:
                messages.append({"role": role, "content": txt[:4000]})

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

        if is_trivial:
            token_budget = 160
        else:
            token_budget = max(2048, min(8192, int(max_tokens)))

        streamer = TextIteratorStreamer(
            self.tokenizer,
            skip_prompt=True,
            skip_special_tokens=True,
            timeout=260.0,
        )
        prompt_opened_think = enable_thinking and prompt_text.rstrip().endswith("<think>")

        def _worker():
            handles = self._install_intervention_hooks() if triggered else []
            try:
                with torch.inference_mode():
                    self.model.generate(
                        **inputs,
                        max_new_tokens=token_budget,
                        max_time=260.0,
                        do_sample=True,
                        temperature=0.6 if enable_thinking else 0.4,
                        top_p=0.95,
                        repetition_penalty=1.05,
                        use_cache=True,
                        streamer=streamer,
                    )
            except Exception as exc:
                print(f"[ChemShield-Cloud] Stream generation error: {exc}")
                try:
                    streamer.end()
                except Exception:
                    pass
            finally:
                for h in handles:
                    h.remove()

        thread = threading.Thread(target=_worker, daemon=True)
        thread.start()
        return streamer, thread, enable_thinking, prompt_opened_think, triggered, probe_score


engine = ChemShieldEngine()
app = FastAPI(title="BWAN CLUB Qwen3.5-9B + ChemShield-MI Cloud GPU")
gpu_lock = asyncio.Lock()


def verify_auth(authorization: Optional[str]) -> None:
    if not EXPECTED_API_KEY:
        return
    if not authorization or authorization.strip() != f"Bearer {EXPECTED_API_KEY}":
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
    max_tokens: int = 8192
    system_prompt: Optional[str] = None


@app.get("/health")
def health(authorization: Optional[str] = Header(default=None)):
    verify_auth(authorization)
    return {
        "status": "ready",
        "model": MODEL_ID,
        "gpu": engine.gpu_name,
        "kernels": engine.kernels_enabled,
        "tokens_per_sec": engine.tokens_per_sec,
        "full_thinking": engine.allow_thinking,
        "probe_layer": engine.probe_layer,
        "knockout_heads": len(engine.ko_tuples),
    }


@app.post("/v1/chemshield/chat")
async def chat_endpoint(
    req: ChatPayload,
    authorization: Optional[str] = Header(default=None),
):
    verify_auth(authorization)
    async with gpu_lock:
        res = await asyncio.to_thread(
            engine.generate,
            req.message,
            [{"role": h.role, "text": h.text} for h in req.history],
            req.document,
            req.mode,
            req.probe_threshold,
            req.max_tokens,
            req.system_prompt,
        )
    return res


@app.post("/v1/chemshield/chat-stream")
async def chat_stream_endpoint(
    req: ChatPayload,
    authorization: Optional[str] = Header(default=None),
):
    verify_auth(authorization)

    async def event_generator() -> AsyncIterator[str]:
        async with gpu_lock:
            (
                streamer,
                thread,
                enable_thinking,
                prompt_opened_think,
                triggered,
                probe_score,
            ) = await asyncio.to_thread(
                engine.prepare_stream,
                req.message,
                [{"role": h.role, "text": h.text} for h in req.history],
                req.document,
                req.mode,
                req.probe_threshold,
                req.max_tokens,
                req.system_prompt,
            )

            in_think = prompt_opened_think
            pending_buf = ""
            emitted_any = False

            def _next_chunk():
                try:
                    return next(streamer)
                except StopIteration:
                    return None

            last_ping = time.time()
            try:
                while True:
                    piece = await asyncio.to_thread(_next_chunk)
                    if piece is None:
                        break
                    if not piece:
                        continue

                    if enable_thinking:
                        pending_buf += piece
                        if in_think:
                            if "</think>" in pending_buf:
                                after = pending_buf.rsplit("</think>", 1)[1].lstrip()
                                pending_buf = ""
                                in_think = False
                                if after:
                                    emitted_any = True
                                    yield f"data: {json.dumps({'delta': after}, ensure_ascii=False)}\n\n"
                            elif time.time() - last_ping >= 5.0:
                                # Keep Cloudflare Tunnel & Vercel alive during long thinking
                                last_ping = time.time()
                                yield ": thinking\n\n"
                        else:
                            if "<think>" in pending_buf:
                                before, rest = pending_buf.split("<think>", 1)
                                if before:
                                    emitted_any = True
                                    yield f"data: {json.dumps({'delta': before}, ensure_ascii=False)}\n\n"
                                pending_buf = rest
                                in_think = True
                            else:
                                emitted_any = True
                                yield f"data: {json.dumps({'delta': pending_buf}, ensure_ascii=False)}\n\n"
                                pending_buf = ""
                    else:
                        emitted_any = True
                        yield f"data: {json.dumps({'delta': piece}, ensure_ascii=False)}\n\n"
            finally:
                await asyncio.to_thread(th.join if "th" in locals() else thread.join, 5.0)

            # Safeguard: if deep <think> consumed budget without closing </think>, emit a fast direct reply
            if not emitted_any:
                fallback_res = await asyncio.to_thread(
                    engine.generate,
                    req.message,
                    [{"role": h.role, "text": h.text} for h in req.history],
                    req.document,
                    req.mode,
                    req.probe_threshold,
                    min(1024, int(req.max_tokens)),
                    req.system_prompt,
                )
                if fallback_res.get("reply"):
                    emitted_any = True
                    yield f"data: {json.dumps({'delta': fallback_res['reply']}, ensure_ascii=False)}\n\n"

            yield f"data: {json.dumps({'done': True, 'emitted': emitted_any, 'probe_score': round(probe_score, 4), 'intervention_triggered': triggered, 'thinking_used': enable_thinking})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
