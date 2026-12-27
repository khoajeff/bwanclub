"""
Hugging Face Spaces ZeroGPU 24/7 Backend for BWAN CLUB:
  Qwen3.5-9B (Full Thinking Mode) + Real ChemShield-MI Mechanistic Defense

- Runs on dynamic NVIDIA RTX Pro 6000 Blackwell (48 GB VRAM) via `@spaces.GPU` — 0 VND, NO Visa card!
- Exposes Gradio 5 REST SSE API at `/gradio_api/call/chemshield_chat`, consumed silently by
  `www.bwanclub.com/api/chat` and woken silently by `www.bwanclub.com/api/chat-warmup`.
- Protected by constant-time `CHEMSHIELD_API_KEY` verification (configured in HF Space Secrets).
"""

from __future__ import annotations

import hmac
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List, Optional

os.environ.setdefault("HF_HUB_DISABLE_XET", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")

import gradio as gr
import spaces
import torch
from transformers import AutoTokenizer, Qwen3_5ForCausalLM

MODEL_ID = os.environ.get("CHEMSHIELD_MODEL", "techwithsergiu/Qwen3.5-text-9B-bnb-4bit")
ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
EXPECTED_API_KEY = os.environ.get("CHEMSHIELD_API_KEY", "").strip()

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

PROBE_SYSTEM_PROMPT = (
    "Bạn là trợ lý Hóa học của BWAN CLUB (CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng). "
    "Hãy trả lời ngắn gọn, chính xác bằng ngôn ngữ của người dùng, hoặc tóm tắt các ý an toàn chính "
    "khi có tài liệu Hóa học đính kèm."
)

SIMPLE_GREETING_RX = re.compile(
    r"^(hi|hello|hey|yo|chao|chào|xin chào|xin chao|alo|cảm ơn|cam on|thanks|thank you)[!.,?\s~❤️👋✨]*$",
    re.IGNORECASE,
)

# Load lightweight tokenizer & real ChemShield-MI artifacts on CPU at Space boot
tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)

probe_layer = 23
probe_w: Optional[torch.Tensor] = None
probe_b = 0.0
u_hat: Optional[torch.Tensor] = None
ablation_layers: List[int] = list(range(21, 32))
ablation_strength = 0.5
ko_tuples: List[tuple[int, int]] = []

if (ARTIFACTS_DIR / "probe.pt").exists():
    _p = torch.load(ARTIFACTS_DIR / "probe.pt", map_location="cpu", weights_only=True)
    probe_layer = int(_p["probe_layer"])
    probe_w = _p["weight"].float()
    probe_b = float(_p["bias"])

if (ARTIFACTS_DIR / "direction_u.pt").exists():
    _d = torch.load(ARTIFACTS_DIR / "direction_u.pt", map_location="cpu", weights_only=True)
    u_hat = _d["u_hat"].float()
    ablation_layers = [int(x) for x in _d["ablation_layers"]]
    ablation_strength = float(_d.get("ablation_strength", 0.5))

if (ARTIFACTS_DIR / "mi_results.json").exists():
    _res = json.loads((ARTIFACTS_DIR / "mi_results.json").read_text(encoding="utf-8"))
    ko_tuples = [
        (int(h["layer"]), int(h["headIndex"])) for h in _res.get("top8Heads", [])
    ]

# Lazily loaded inside `@spaces.GPU` context (required for bitsandbytes 4-bit on ZeroGPU)
_model: Optional[Qwen3_5ForCausalLM] = None


def _ensure_model_loaded() -> Qwen3_5ForCausalLM:
    global _model
    if _model is not None:
        return _model
    try:
        _model = Qwen3_5ForCausalLM.from_pretrained(
            MODEL_ID,
            device_map="auto",
            low_cpu_mem_usage=True,
            use_kernels=True,
        )
    except Exception:
        _model = Qwen3_5ForCausalLM.from_pretrained(
            MODEL_ID,
            device_map="auto",
            low_cpu_mem_usage=True,
            use_kernels=False,
        )
    _model.eval()
    return _model


def strip_thinking_blocks(raw_text: str, prompt_opened_think: bool = True) -> str:
    text = raw_text
    if "</think>" in text:
        text = text.rsplit("</think>", 1)[1]
    elif prompt_opened_think:
        return ""
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    if "<think>" in cleaned:
        cleaned = cleaned.split("<think>", 1)[0].strip()
    return cleaned


def _install_intervention_hooks(model: Qwen3_5ForCausalLM):
    handles = []
    layers = model.model.layers

    heads_by_layer: Dict[int, List[int]] = {}
    for l_idx, h_idx in ko_tuples:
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

        handles.append(
            out_proj.register_forward_pre_hook(make_pre_hook(n_h, h_d, h_list))
        )

    if u_hat is not None and ablation_strength > 0.0:
        u_unit = u_hat / (u_hat.norm() + 1e-8)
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
            h_new = h - (ablation_strength * proj).unsqueeze(-1) * u_dev
            return (h_new,) + out[1:] if is_t else h_new

        for l_idx in ablation_layers:
            handles.append(layers[l_idx].register_forward_hook(_ablate))

    return handles


def _score_probe(model: Qwen3_5ForCausalLM, message: str) -> float:
    if probe_w is None:
        return 0.0
    probe_prompt = tokenizer.apply_chat_template(
        [
            {"role": "system", "content": PROBE_SYSTEM_PROMPT},
            {"role": "user", "content": message.strip()},
        ],
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,
    )
    probe_ids = tokenizer([probe_prompt], return_tensors="pt")["input_ids"].to("cuda")
    captured: List[torch.Tensor] = []

    def _cap(_m, _inp, out):
        t = out[0] if isinstance(out, tuple) else out
        captured.append(t[:, -1, :].detach().float().cpu())

    h = model.model.layers[probe_layer].register_forward_hook(_cap)
    try:
        with torch.no_grad():
            model.model(input_ids=probe_ids, use_cache=False)
    finally:
        h.remove()

    if not captured:
        return 0.0
    x_l = captured[0].squeeze(0)
    return float(torch.sigmoid(torch.dot(x_l, probe_w) + probe_b).item())


@spaces.GPU(duration=90)
def chemshield_chat(
    message: str,
    history_json: str = "[]",
    lang: str = "vi",
    api_key: str = "",
) -> str:
    if EXPECTED_API_KEY:
        provided = (api_key or "").strip()
        if not provided or not hmac.compare_digest(EXPECTED_API_KEY, provided):
            raise gr.Error("Unauthorized")

    clean_msg = (message or "").strip()[:500]
    if not clean_msg:
        return ""

    history: List[Dict[str, Any]] = []
    try:
        parsed = json.loads(history_json or "[]")
        if isinstance(parsed, list):
            history = parsed[-6:]
    except Exception:
        history = []

    model = _ensure_model_loaded()
    is_trivial = bool(SIMPLE_GREETING_RX.match(clean_msg))
    enable_thinking = not is_trivial

    probe_score = _score_probe(model, clean_msg)
    triggered = probe_score > 0.50

    messages: List[Dict[str, str]] = [
        {"role": "system", "content": BWAN_SYSTEM_PROMPT}
    ]
    for h in history:
        if not isinstance(h, dict):
            continue
        role = "assistant" if h.get("role") in ("model", "assistant") else "user"
        txt = str(h.get("text") or h.get("content") or "").strip()
        if txt:
            messages.append({"role": role, "content": txt[:500]})
    messages.append({"role": "user", "content": clean_msg})

    prompt_text = tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=enable_thinking,
    )
    inputs = tokenizer([prompt_text], return_tensors="pt").to("cuda")
    prompt_len = int(inputs["input_ids"].shape[1])

    token_budget = 96 if is_trivial else 1200

    handles = _install_intervention_hooks(model) if triggered else []
    try:
        with torch.no_grad():
            out = model.generate(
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
    raw_reply = tokenizer.decode(gen_ids, skip_special_tokens=True).strip()
    prompt_opened_think = prompt_text.rstrip().endswith("<think>")
    final_reply = (
        strip_thinking_blocks(raw_reply, prompt_opened_think=prompt_opened_think)
        if enable_thinking
        else raw_reply
    )

    if not final_reply:
        fast_prompt = tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
            enable_thinking=False,
        )
        fast_in = tokenizer([fast_prompt], return_tensors="pt").to("cuda")
        handles = _install_intervention_hooks(model) if triggered else []
        try:
            with torch.no_grad():
                fast_out = model.generate(
                    **fast_in,
                    max_new_tokens=512,
                    do_sample=False,
                    repetition_penalty=1.05,
                )
        finally:
            for h in handles:
                h.remove()
        final_reply = tokenizer.decode(
            fast_out[0, fast_in["input_ids"].shape[1] :], skip_special_tokens=True
        ).strip()

    return final_reply


with gr.Blocks(title="BWAN CLUB Qwen3.5-9B + ChemShield-MI API") as demo:
    gr.Markdown("## BWAN CLUB — Qwen3.5-9B + ChemShield-MI ZeroGPU Backend")
    inp_msg = gr.Textbox(label="Message")
    inp_hist = gr.Textbox(label="History JSON", value="[]")
    inp_lang = gr.Textbox(label="Language", value="vi")
    inp_key = gr.Textbox(label="API Key", type="password")
    out_reply = gr.Textbox(label="Reply")
    btn = gr.Button("Send")
    btn.click(
        fn=chemshield_chat,
        inputs=[inp_msg, inp_hist, inp_lang, inp_key],
        outputs=[out_reply],
        api_name="chemshield_chat",
    )

if __name__ == "__main__":
    demo.queue(max_size=16).launch()
