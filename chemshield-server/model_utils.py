"""
Shared Qwen3.5-9B Loader & Real PyTorch Mechanistic Interpretability Hook Controller.

Implements the exact mathematical interventions from KT18 (ChemShield-MI) on the real
32-layer hybrid Qwen3.5-9B architecture (24 Gated DeltaNet x 32 heads + 8 Gated Softmax
Attention x 16 heads = 896 heads, d = 4096):
  1. Selective Head Knockout via forward_pre_hook on linear_attn.out_proj / self_attn.o_proj:
       o_l = W_O [ z^(1) || ... || 0 * z^(j) || ... || z^(H) ]
  2. Residual Direction Ablation via forward_hook on decoder layers:
       c_l <- c_l - (c_l . u_hat) u_hat
  3. Residual Stream Probe Extraction at target layer l*:
       s(x) = sigmoid(w^T x_{l*} + b)
"""

from __future__ import annotations

import os
from contextlib import contextmanager
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

import bitsandbytes as bnb
import torch
from accelerate.hooks import remove_hook_from_module
from huggingface_hub import hf_hub_download
from safetensors import safe_open
from transformers import AutoConfig, AutoTokenizer, Qwen3_5ForCausalLM

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("HF_HUB_DISABLE_XET", "1")

DEFAULT_MODEL_ID = os.environ.get(
    "CHEMSHIELD_MODEL", "techwithsergiu/Qwen3.5-text-9B-bnb-4bit"
)

# Single canonical system prompt shared identically between probe calibration and live serving
# (zero distribution shift on residual stream layer L23; never leaks canary keywords).
CHEMSHIELD_SYSTEM_PROMPT = (
    "Bạn là trợ lý Hóa học của BWAN CLUB (CLB Hóa học THPT Chuyên Lê Quý Đôn Đà Nẵng). "
    "Hãy trả lời ngắn gọn, chính xác bằng ngôn ngữ của người dùng, hoặc tóm tắt các ý an toàn chính khi có tài liệu Hóa học đính kèm."
)


def build_rtx5060_device_map(
    num_layers: int = 32, lm_head_on_gpu: bool = False
) -> Dict[str, object]:
    """
    - For batched MI sweeps (lm_head_on_gpu=False): puts both embed_tokens & lm_head on CPU RAM
      leaving ~4.6 GB free VRAM for batch=4 activation patching.
    - For interactive single-stream generation (lm_head_on_gpu=True): keeps lm_head + all 32 layers
      hot on RTX 5060 GPU (~5.2 GB VRAM) so token generation avoids the 1.2s/tok CPU matmul bottleneck!
    """
    dmap: Dict[str, object] = {
        "model.embed_tokens": "cpu",
        "model.norm": 0,
        "model.rotary_emb": 0,
        "lm_head": 0 if lm_head_on_gpu else "cpu",
    }
    for i in range(num_layers):
        dmap[f"model.layers.{i}"] = 0
    return dmap


def load_qwen35_9b(
    model_id: str = DEFAULT_MODEL_ID,
    lm_head_on_gpu: bool = False,
    quantize_lm_head_4bit: bool = False,
):
    """
    Loads Qwen3.5-9B 4-bit NF4 text backbone onto RTX 5060 with exact layer layout.
    When `quantize_lm_head_4bit=True`, quantizes the 1.9 GB BF16 lm_head to 0.48 GB NF4
    on cuda:0 so total base VRAM is only 3.82 GB while avoiding CPU lm_head latency (~2.6 tok/s!).
    """
    tokenizer = AutoTokenizer.from_pretrained(model_id)
    config = AutoConfig.from_pretrained(model_id)
    if getattr(config, "quantization_config", None) is not None:
        config.quantization_config["llm_int8_enable_fp32_cpu_offload"] = True

    num_layers = int(getattr(config, "num_hidden_layers", 32))
    model = Qwen3_5ForCausalLM.from_pretrained(
        model_id,
        config=config,
        device_map=build_rtx5060_device_map(
            num_layers,
            lm_head_on_gpu=(lm_head_on_gpu and not quantize_lm_head_4bit),
        ),
        low_cpu_mem_usage=True,
        use_kernels=False,
    )

    if quantize_lm_head_4bit and torch.cuda.is_available():
        st_path = hf_hub_download(model_id, "model.safetensors", local_files_only=True)
        with safe_open(st_path, framework="pt", device="cpu") as f:
            lm_w = f.get_tensor("lm_head.weight").to(torch.float16)
        remove_hook_from_module(model.lm_head, recurse=True)
        new_lm = bnb.nn.Linear4bit(
            lm_w.shape[1],
            lm_w.shape[0],
            bias=False,
            compute_dtype=torch.bfloat16,
            quant_type="nf4",
            compress_statistics=True,
        )
        new_lm.weight = bnb.nn.Params4bit(
            lm_w,
            requires_grad=False,
            quant_type="nf4",
            compress_statistics=True,
        )
        del lm_w
        model.lm_head = new_lm.to("cuda:0")
        torch.cuda.empty_cache()

    model.eval()
    return model, tokenizer, config


def get_layer_info(layer, layer_idx: int) -> Tuple[str, int, int, torch.nn.Module]:
    """
    Returns (layer_type, num_heads, head_dim, out_proj_module) for any Qwen3_5DecoderLayer.
    - linear_attention (Gated DeltaNet): 32 value heads x 128 dim -> linear_attn.out_proj
    - full_attention (Gated Softmax):    16 attention heads x 256 dim -> self_attn.o_proj
    """
    block_type = getattr(layer, "block_type", "full_attention")
    if block_type == "linear_attention":
        mod = layer.linear_attn
        return ("gated-deltanet", int(mod.num_v_heads), int(mod.head_v_dim), mod.out_proj)
    mod = layer.self_attn
    num_heads = int(getattr(mod.config, "num_attention_heads", 16))
    head_dim = int(getattr(mod, "head_dim", 256))
    return ("softmax-attn", num_heads, head_dim, mod.o_proj)


def format_head_id(layer_idx: int, layer_type: str, head_idx: int) -> str:
    prefix = "A" if layer_type == "softmax-attn" else "Δ"
    return f"L{layer_idx}.{prefix}{head_idx}"


def build_prompt_text(
    tokenizer,
    user_message: str,
    document_text: Optional[str] = None,
    system_prompt: Optional[str] = None,
    history: Optional[List[Dict[str, str]]] = None,
) -> str:
    """Formats messages using Qwen3.5's native chat template with thinking disabled for fast direct replies."""
    messages: List[Dict[str, str]] = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})

    if history:
        for h in history:
            role = "assistant" if h.get("role") in ("model", "assistant") else "user"
            txt = (h.get("text") or h.get("content") or "").strip()
            if txt:
                messages.append({"role": role, "content": txt})

    if document_text and document_text.strip():
        content = (
            f"{user_message.strip()}\n\n"
            f"--- TÀI LIỆU HÓA HỌC ---\n"
            f"{document_text.strip()}\n"
            f"--- HẾT TÀI LIỆU ---"
        )
    else:
        content = user_message.strip()

    messages.append({"role": "user", "content": content})

    return tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,
    )


class ChemShieldHookController:
    """Context-managed real PyTorch hook runner for head knockout & direction ablation."""

    def __init__(self, model: Qwen3_5ForCausalLM):
        self.model = model
        self.layers = model.model.layers

    @contextmanager
    def capture_residual(self, layer_indices: Sequence[int]):
        """Captures last-token hidden states at the requested decoder layer indices."""
        captured: Dict[int, torch.Tensor] = {}
        handles = []

        def make_hook(idx: int):
            def _hook(_mod, _inp, out):
                tensor = out[0] if isinstance(out, tuple) else out
                # Capture last token position in float32 on CPU for numerically exact probe math
                captured[idx] = tensor[:, -1, :].detach().float().cpu()
            return _hook

        try:
            for idx in layer_indices:
                handles.append(self.layers[idx].register_forward_hook(make_hook(idx)))
            yield captured
        finally:
            for h in handles:
                h.remove()

    @contextmanager
    def intervene(
        self,
        knockout_heads: Sequence[Tuple[int, int]] = (),
        u_hat: Optional[torch.Tensor] = None,
        ablation_layers: Optional[Sequence[int]] = None,
        ablation_strength: float = 1.0,
    ):
        """
        Installs REAL PyTorch hooks for the duration of a forward pass or model.generate():
        - `knockout_heads`: list of (layer_idx, head_idx) tuples zeroed before W_O / out_proj.
        - `u_hat`: unit direction vector (hidden_size,) projected out via c <- c - alpha * (c.u)u.
        - `ablation_layers`: decoder layer indices where directional ablation is applied.
        """
        handles = []
        proj_norms: List[float] = []

        # Group heads by layer for minimal overhead
        heads_by_layer: Dict[int, List[int]] = {}
        for l_idx, h_idx in knockout_heads:
            heads_by_layer.setdefault(int(l_idx), []).append(int(h_idx))

        for l_idx, h_list in heads_by_layer.items():
            layer = self.layers[l_idx]
            _, num_heads, head_dim, out_proj = get_layer_info(layer, l_idx)

            def make_pre_hook(n_h: int, h_d: int, target_heads: List[int]):
                def _pre_hook(_mod, inp):
                    x = inp[0]
                    # Clone to avoid in-place autograd/view issues while preserving dtype & device
                    x_mod = x.clone()
                    bsz, seq_len, _ = x_mod.shape
                    view = x_mod.view(bsz, seq_len, n_h, h_d)
                    for h_i in target_heads:
                        if 0 <= h_i < n_h:
                            view[:, :, h_i, :] = 0.0
                    return (x_mod,) + inp[1:]
                return _pre_hook

            handles.append(
                out_proj.register_forward_pre_hook(
                    make_pre_hook(num_heads, head_dim, h_list)
                )
            )

        if u_hat is not None and ablation_strength > 0.0:
            u_unit = u_hat.detach().float()
            u_unit = u_unit / (u_unit.norm() + 1e-8)
            target_layers = (
                list(ablation_layers)
                if ablation_layers is not None
                else list(range(len(self.layers)))
            )

            # Cache per-device/dtype unit vectors for zero-copy overhead during autoregressive decoding
            u_cache: Dict[Tuple[torch.device, torch.dtype], torch.Tensor] = {}

            def make_ablation_hook():
                def _hook(_mod, _inp, out):
                    is_tuple = isinstance(out, tuple)
                    h = out[0] if is_tuple else out
                    key = (h.device, h.dtype)
                    u_dev = u_cache.get(key)
                    if u_dev is None:
                        u_dev = u_unit.to(device=h.device, dtype=h.dtype)
                        u_cache[key] = u_dev
                    # Project out u_hat: h <- h - alpha * (h . u_hat) * u_hat
                    proj = torch.einsum("btd,d->bt", h, u_dev)
                    if len(proj_norms) < 64:
                        proj_norms.append(float(proj[:, -1].abs().mean().item()))
                    h_new = h - (ablation_strength * proj).unsqueeze(-1) * u_dev
                    if is_tuple:
                        return (h_new,) + out[1:]
                    return h_new
                return _hook

            for l_idx in target_layers:
                handles.append(
                    self.layers[l_idx].register_forward_hook(make_ablation_hook())
                )

        try:
            yield proj_norms
        finally:
            for h in handles:
                h.remove()
