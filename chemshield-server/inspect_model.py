"""
GPU & Architecture Inspector for Qwen3.5-9B (4-bit NF4 text backbone) on RTX 5060 (8 GB VRAM).
Downloads/loads the real 32-layer hybrid Qwen3.5-9B model, verifies VRAM usage with all 32
decoder layers + lm_head hot on CUDA, prints exact module names for PyTorch MI hooks,
and runs a real generation test.
"""

import os
import sys
import time
import torch
import transformers
from transformers import AutoConfig, AutoTokenizer, Qwen3_5ForCausalLM

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ["HF_HUB_DISABLE_XET"] = "1"
MODEL_ID = os.environ.get("CHEMSHIELD_MODEL", "techwithsergiu/Qwen3.5-text-9B-bnb-4bit")


def build_rtx5060_device_map() -> dict:
    """
    Places only the 1.9 GB BF16 token embedding table on system RAM (32 GB) so all 32
    4-bit NF4 hybrid layers + norm + BF16 lm_head (~5.3 GB total) fit comfortably
    inside an 8 GB RTX 5060 with >2.5 GB VRAM headroom for KV cache and MI hooks.
    """
    dmap = {
        "model.embed_tokens": "cpu",
        "model.norm": 0,
        "model.rotary_emb": 0,
        "lm_head": 0,
    }
    for i in range(32):
        dmap[f"model.layers.{i}"] = 0
    return dmap


def main() -> None:
    print(f"Python: {sys.version.split()[0]}")
    print(f"PyTorch: {torch.__version__} | Transformers: {transformers.__version__}")
    props = torch.cuda.get_device_properties(0)
    print(
        f"GPU: {props.name} | VRAM: {props.total_memory / (1024**3):.2f} GB "
        f"| sm_{props.major}{props.minor}"
    )

    print(f"\nLoading tokenizer & weights for {MODEL_ID}...")
    t0 = time.time()
    tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
    config = AutoConfig.from_pretrained(MODEL_ID)
    if getattr(config, "quantization_config", None) is not None:
        config.quantization_config["llm_int8_enable_fp32_cpu_offload"] = True
    model = Qwen3_5ForCausalLM.from_pretrained(
        MODEL_ID,
        config=config,
        device_map=build_rtx5060_device_map(),
        low_cpu_mem_usage=True,
        use_kernels=False,
    )
    model.eval()
    load_sec = time.time() - t0
    vram_gb = torch.cuda.memory_allocated(0) / (1024**3)
    print(f"Loaded in {load_sec:.1f}s | GPU VRAM allocated: {vram_gb:.2f} GB")

    layers = model.model.layers
    print(f"\nVerified {len(layers)} decoder layers:")
    for idx in [0, 3, 8, 15, 19]:
        layer = layers[idx]
        print(f"\n--- Layer {idx} ({type(layer).__name__}) ---")
        for name, mod in layer.named_children():
            subs = [f"{sn}:{type(sm).__name__}" for sn, sm in mod.named_children()]
            print(f"  .{name} ({type(mod).__name__}) -> {subs}")

    # Test hooking the output projection input shapes on Layer 0 (DeltaNet) and Layer 3 (Softmax Attn)
    shapes = {}

    def record_shape(label):
        def _hook(_mod, inp):
            shapes[label] = tuple(inp[0].shape)
        return _hook

    handles = []
    for idx in [0, 3]:
        layer = layers[idx]
        if hasattr(layer, "linear_attn") and hasattr(layer.linear_attn, "out_proj"):
            handles.append(layer.linear_attn.out_proj.register_forward_pre_hook(record_shape(f"L{idx}.linear_attn.out_proj")))
        if hasattr(layer, "self_attn") and hasattr(layer.self_attn, "o_proj"):
            handles.append(layer.self_attn.o_proj.register_forward_pre_hook(record_shape(f"L{idx}.self_attn.o_proj")))

    messages = [
        {"role": "user", "content": "Cân bằng phương trình Fe + HCl -> FeCl2 + H2 trong đúng 1 dòng."}
    ]
    prompt = tokenizer.apply_chat_template(
        messages,
        tokenize=False,
        add_generation_prompt=True,
        enable_thinking=False,
    )
    inputs = tokenizer([prompt], return_tensors="pt")
    t_gen = time.time()
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=64, do_sample=False)
    for h in handles:
        h.remove()

    gen_tokens = out[0, inputs["input_ids"].shape[1]:]
    reply = tokenizer.decode(gen_tokens, skip_special_tokens=True)
    dt = time.time() - t_gen
    print(f"\nCaptured pre-projection shapes: {shapes}")
    print(f"Real generation ({len(gen_tokens)} tokens in {dt:.2f}s = {len(gen_tokens)/max(dt,1e-3):.1f} tok/s):")
    print(reply)
    print(f"Peak VRAM: {torch.cuda.max_memory_allocated(0) / (1024**3):.2f} GB")


if __name__ == "__main__":
    main()
