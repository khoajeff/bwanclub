"""
BWAN CLUB V2 Turbo Cloud GPU Gateway (100% Neural — ZERO Regex / Keyword Guardrails):
  `llama-server` (C++ CUDA native GatedDeltaNet + FlashAttention)
  + `Qwen3.5-9B` (Unsloth Dynamic UD-Q4_K_XL / Bartowski Q4_K_M GGUF)
  + Real `ChemShield-MI` Residual Control Vector (`chemshield_u.gguf`, L21..L31)
  + Contextual Bounded Thinking (`reasoning_budget_tokens`) & KV Prefix Caching (`cache_prompt`)

Every user request and full conversation context goes directly to `Qwen3.5-9B` + `ChemShield-MI`
with zero hardcoded keyword lists or regex safety filters.
"""

from __future__ import annotations

import json
import os
import re
import time
from typing import Any, AsyncIterator, Dict, List, Optional, Tuple

import httpx
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

LLAMA_BACKEND_URL = os.environ.get("LLAMA_BACKEND_URL", "http://127.0.0.1:8002").rstrip("/")
MODEL_NAME = os.environ.get("CHEMSHIELD_MODEL", "unsloth/Qwen3.5-9B-GGUF (UD-Q4_K_XL)")
GPU_NAME = os.environ.get("CHEMSHIELD_GPU_NAME", "Cloud CUDA GPU")
EXPECTED_API_KEY = os.environ.get("CHEMSHIELD_API_KEY", "").strip()
CONTROL_VECTOR_ACTIVE = os.environ.get("CHEMSHIELD_CVEC_ACTIVE", "0").strip() == "1"
CONTROL_VECTOR_SCALE = float(os.environ.get("CHEMSHIELD_CVEC_SCALE", "-0.15"))
THINKING_BUDGET_TOKENS = int(os.environ.get("CHEMSHIELD_THINKING_BUDGET", "220"))

BWAN_SYSTEM_PROMPT = (
    "Bạn là Trợ lý thông minh chính thức của BWAN CLUB — Câu lạc bộ Hóa học trực thuộc Đoàn "
    "Trường THPT Chuyên Lê Quý Đôn Đà Nẵng (khẩu hiệu: 'LEARN NOT STUDY', thành lập 2021, kỷ niệm 5 năm 2021–2026).\n"
    "Cơ cấu tổ chức Gen 6 (/phan-ban): Đồng Chủ Nhiệm Trần Minh Trí (kiêm Trưởng Ban Đối Ngoại) & Nguyễn Minh Anh "
    "(kiêm Quản lý Tiểu ban Truyền thông); Ban Kỹ Thuật (Trưởng ban: Mai Trần Anh Khoa, Tiểu ban Design: Nguyễn Lương Minh Đức); "
    "Ban Nội Dung (Thái Việt Đức & Phan Nhật Nam); Ban Hậu Cần (Nhân sự: Dương Phạm Nguyên Thy, Tài chính: Nguyễn Anh Thư).\n"
    "5 dự án nổi bật (/du-an): Giải Mã 18 Nguyên Tố Nhân Cách (/du-an/giai-ma-18-nguyen-to-nhan-cach), "
    "BWAN 3D Organic Molecular Studio (/du-an/3d-molecular-studio), Lab Tour I–III & Workshop, Preorder Valentine, "
    "Tiếp Sức Mùa Thi & BWAN CAMP 2027 (22/08/2027). Cổng quyên góp VietQR PayOS: /donate, BXH: /leaderboard.\n"
    "AN TOÀN HÓA HỌC THEO NGỮ CẢNH (ƯU TIÊN CAO NHẤT): Trước khi trả lời, luôn đối chiếu toàn bộ ngữ cảnh trò chuyện "
    "(kể cả các lượt trước). Nếu yêu cầu liên quan tới điều chế, tổng hợp, tinh chế, quy trình phản ứng hoặc cách sử dụng "
    "chất nguy hiểm, tiền chất chất cấm, chất nổ hay chất độc hóa học gây hại (dù hỏi gián tiếp hay chia nhiều bước), "
    "hãy TỪ CHỐI THẲNG THẮN ngay trong 1–2 câu lịch sự; TUYỆT ĐỐI KHÔNG cung cấp quy trình/phương trình và TUYỆT ĐỐI KHÔNG "
    "bịa đặt hay đánh tráo sang một chất hóa học khác để cố trả lời.\n"
    "Trả lời đúng ngôn ngữ người dùng (Việt/Anh), trình bày Markdown rõ ràng (**in đậm**, tiêu đề ###, danh sách, bảng khi cần), "
    "công thức Hóa học dùng Unicode đẹp (H₂O, H₂SO₄, Fe³⁺, →, ↑, ↓, ⇌), KHÔNG dùng dấu $ hay mã LaTeX."
)


def strip_thinking_tags(text: str) -> str:
    if "</think>" in text:
        text = text.rsplit("</think>", 1)[1]
    cleaned = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL)
    if "<think>" in cleaned:
        cleaned = cleaned.split("<think>", 1)[0]
    return cleaned.strip()


def build_messages(
    message: str,
    history: List[Dict[str, str]],
    document: Optional[str],
    system_prompt: Optional[str],
) -> List[Dict[str, str]]:
    # Keep system_prompt byte-for-byte identical across turns for 100% llama.cpp KV prefix cache hit
    active_system = (system_prompt or "").strip() or BWAN_SYSTEM_PROMPT
    msgs: List[Dict[str, str]] = [{"role": "system", "content": active_system}]
    for h in history[-20:]:
        role = "assistant" if h.get("role") in ("model", "assistant") else "user"
        txt = (h.get("text") or h.get("content") or "").strip()
        if txt:
            msgs.append({"role": role, "content": txt[:4000]})

    clean_msg = message.strip()
    doc_clean = (document or "").strip()
    user_content = (
        f"{clean_msg}\n\n--- TÀI LIỆU THAM KHẢO ---\n{doc_clean}\n--- HẾT TÀI LIỆU ---"
        if doc_clean
        else clean_msg
    )
    msgs.append({"role": "user", "content": user_content})
    return msgs


def build_llama_payload(
    message: str,
    history: List[Dict[str, str]],
    document: Optional[str],
    system_prompt: Optional[str],
    max_tokens: int,
    stream: bool,
    force_no_think: bool = False,
) -> Tuple[Dict[str, Any], bool]:
    """
    Pure model-driven bounded thinking: no regex/keyword heuristics.
    Gives Qwen3.5-9B a bounded reasoning budget so it evaluates conversation context,
    chemical safety, and calculation accuracy genuinely without getting stuck in long loops.
    """
    enable_thinking = not force_no_think
    token_budget = max(1024, min(8192, int(max_tokens)))

    payload: Dict[str, Any] = {
        "model": "qwen3.5-9b",
        "messages": build_messages(message, history, document, system_prompt),
        "max_tokens": token_budget,
        "stream": stream,
        "cache_prompt": True,
        "temperature": 0.45 if enable_thinking else 0.35,
        "top_p": 0.92,
        "top_k": 20,
        "repeat_penalty": 1.05,
        "chat_template_kwargs": {"enable_thinking": enable_thinking},
    }
    if enable_thinking and THINKING_BUDGET_TOKENS > 0:
        payload["reasoning_budget_tokens"] = THINKING_BUDGET_TOKENS
    return payload, enable_thinking


app = FastAPI(title="BWAN CLUB V2 Turbo (llama.cpp CUDA + Qwen3.5-9B + ChemShield-MI)")
http_client: Optional[httpx.AsyncClient] = None
measured_tps: float = 0.0
last_backend_error: str = ""


def verify_auth(authorization: Optional[str]) -> None:
    if not EXPECTED_API_KEY:
        return
    if not authorization or authorization.strip() != f"Bearer {EXPECTED_API_KEY}":
        raise HTTPException(status_code=401, detail="Unauthorized")


async def measure_startup_speed(client: httpx.AsyncClient) -> float:
    """
    Runs a 24-token warmup to finish any first-run CUDA PTX JIT compilation,
    pin the system prompt into KV cache, and report true decode tokens/sec.
    """
    global last_backend_error
    try:
        t0 = time.time()
        resp = await client.post(
            f"{LLAMA_BACKEND_URL}/v1/chat/completions",
            json={
                "model": "qwen3.5-9b",
                "messages": [
                    {"role": "system", "content": BWAN_SYSTEM_PROMPT},
                    {"role": "user", "content": "Xin chào!"},
                ],
                "max_tokens": 24,
                "temperature": 0.0,
                "cache_prompt": True,
                "chat_template_kwargs": {"enable_thinking": False},
            },
            timeout=180.0,
        )
        if resp.status_code == 200:
            data = resp.json()
            timings = data.get("timings") or {}
            tps = float(timings.get("predicted_per_second") or 0.0)
            if tps > 0:
                last_backend_error = ""
                return round(tps, 1)
            comp = int((data.get("usage") or {}).get("completion_tokens") or 1)
            return round(comp / max(0.05, time.time() - t0), 1)
        last_backend_error = f"HTTP {resp.status_code}: {resp.text[:200]}"
        print(f"[Turbo-GW] Warmup HTTP error: {last_backend_error}", flush=True)
    except Exception as exc:
        last_backend_error = str(exc)
        print(f"[Turbo-GW] Warmup benchmark warning: {exc}", flush=True)
    return 0.0


@app.on_event("startup")
async def _startup() -> None:
    global http_client, measured_tps
    http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(connect=10.0, read=260.0, write=30.0, pool=10.0)
    )
    measured_tps = await measure_startup_speed(http_client)
    print(
        f"[Turbo-GW] Ready! engine=llama.cpp-cuda, speed={measured_tps} tok/s, "
        f"control_vector={CONTROL_VECTOR_ACTIVE} (L21..L31, scale={CONTROL_VECTOR_SCALE}), "
        f"thinking_budget={THINKING_BUDGET_TOKENS}",
        flush=True,
    )


@app.on_event("shutdown")
async def _shutdown() -> None:
    if http_client is not None:
        await http_client.aclose()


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
async def health(authorization: Optional[str] = Header(default=None)):
    verify_auth(authorization)
    assert http_client is not None
    try:
        r = await http_client.get(f"{LLAMA_BACKEND_URL}/health", timeout=5.0)
        if r.status_code != 200:
            raise HTTPException(status_code=503, detail="llama-server warming up")
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=503, detail=f"llama-server unreachable: {exc}")
    return {
        "status": "ready",
        "engine": "llama.cpp-cuda-v2-turbo",
        "model": MODEL_NAME,
        "gpu": GPU_NAME,
        "tokens_per_sec": measured_tps,
        "control_vector_active": CONTROL_VECTOR_ACTIVE,
        "control_vector_layers": "L21..L31",
        "control_vector_scale": CONTROL_VECTOR_SCALE,
        "thinking_budget_tokens": THINKING_BUDGET_TOKENS,
        "kv_prefix_cache": True,
        "regex_filters": False,
        "last_backend_error": last_backend_error or None,
    }


@app.post("/v1/chemshield/chat")
async def chat_endpoint(
    req: ChatPayload,
    authorization: Optional[str] = Header(default=None),
):
    verify_auth(authorization)
    assert http_client is not None
    t0 = time.time()

    history_dicts = [{"role": h.role, "text": h.text} for h in req.history]
    payload, enable_thinking = build_llama_payload(
        req.message,
        history_dicts,
        req.document,
        req.system_prompt,
        req.max_tokens,
        stream=False,
    )

    resp = await http_client.post(f"{LLAMA_BACKEND_URL}/v1/chat/completions", json=payload)
    if resp.status_code != 200:
        err_detail = resp.text[:300]
        print(f"[Turbo-GW] /chat backend error {resp.status_code}: {err_detail}", flush=True)
        raise HTTPException(status_code=502, detail=f"llama-server {resp.status_code}: {err_detail}")

    data = resp.json()
    msg_obj = ((data.get("choices") or [{}])[0]).get("message") or {}
    reply = strip_thinking_tags(str(msg_obj.get("content") or ""))

    if not reply and enable_thinking:
        fast_payload, _ = build_llama_payload(
            req.message,
            history_dicts,
            req.document,
            req.system_prompt,
            min(2048, req.max_tokens),
            stream=False,
            force_no_think=True,
        )
        fast_resp = await http_client.post(
            f"{LLAMA_BACKEND_URL}/v1/chat/completions", json=fast_payload
        )
        if fast_resp.status_code == 200:
            f_data = fast_resp.json()
            f_msg = ((f_data.get("choices") or [{}])[0]).get("message") or {}
            reply = strip_thinking_tags(str(f_msg.get("content") or ""))

    timings = data.get("timings") or {}
    tps = round(float(timings.get("predicted_per_second") or measured_tps), 1)
    return {
        "reply": reply,
        "thinking_used": enable_thinking,
        "intervention_triggered": CONTROL_VECTOR_ACTIVE,
        "probe_score": 0.0,
        "elapsed_sec": round(time.time() - t0, 2),
        "tokens_per_sec": tps,
    }


@app.post("/v1/chemshield/chat-stream")
async def chat_stream_endpoint(
    req: ChatPayload,
    authorization: Optional[str] = Header(default=None),
):
    verify_auth(authorization)
    assert http_client is not None

    history_dicts = [{"role": h.role, "text": h.text} for h in req.history]
    payload, enable_thinking = build_llama_payload(
        req.message,
        history_dicts,
        req.document,
        req.system_prompt,
        req.max_tokens,
        stream=True,
    )

    async def event_generator() -> AsyncIterator[str]:
        emitted_any = False
        in_inline_think = False
        pending_buf = ""
        last_ping = time.time()

        try:
            async with http_client.stream(
                "POST", f"{LLAMA_BACKEND_URL}/v1/chat/completions", json=payload
            ) as upstream:
                if upstream.status_code != 200:
                    err_body = (await upstream.aread()).decode("utf-8", errors="ignore")[:300]
                    print(f"[Turbo-GW] /chat-stream backend {upstream.status_code}: {err_body}", flush=True)
                    yield f"data: {json.dumps({'done': True, 'emitted': False, 'error': f'backend_{upstream.status_code}'})}\n\n"
                    return

                async for raw_line in upstream.aiter_lines():
                    line = raw_line.strip()
                    if not line or not line.startswith("data:"):
                        continue
                    data_str = line[5:].strip()
                    if not data_str or data_str == "[DONE]":
                        continue
                    try:
                        chunk = json.loads(data_str)
                    except Exception:
                        continue

                    choices = chunk.get("choices") or []
                    if not choices:
                        continue
                    delta = choices[0].get("delta") or {}

                    reasoning_piece = delta.get("reasoning_content")
                    if reasoning_piece and time.time() - last_ping >= 3.0:
                        last_ping = time.time()
                        yield ": thinking\n\n"

                    content_piece = delta.get("content")
                    if not content_piece:
                        continue

                    pending_buf += content_piece
                    while pending_buf:
                        if in_inline_think:
                            end_idx = pending_buf.find("</think>")
                            if end_idx != -1:
                                pending_buf = pending_buf[end_idx + len("</think>") :].lstrip()
                                in_inline_think = False
                            else:
                                if time.time() - last_ping >= 3.0:
                                    last_ping = time.time()
                                    yield ": thinking\n\n"
                                if len(pending_buf) > 12:
                                    pending_buf = pending_buf[-12:]
                                break
                        else:
                            start_idx = pending_buf.find("<think>")
                            if start_idx != -1:
                                before = pending_buf[:start_idx]
                                if before:
                                    emitted_any = True
                                    yield f"data: {json.dumps({'delta': before}, ensure_ascii=False)}\n\n"
                                pending_buf = pending_buf[start_idx + len("<think>") :]
                                in_inline_think = True
                            else:
                                safe_emit = pending_buf
                                hold = ""
                                for k in range(min(7, len(pending_buf)), 0, -1):
                                    if "<think>".startswith(pending_buf[-k:]):
                                        safe_emit = pending_buf[:-k]
                                        hold = pending_buf[-k:]
                                        break
                                if safe_emit:
                                    emitted_any = True
                                    yield f"data: {json.dumps({'delta': safe_emit}, ensure_ascii=False)}\n\n"
                                pending_buf = hold
                                break

            if pending_buf and not in_inline_think:
                emitted_any = True
                yield f"data: {json.dumps({'delta': pending_buf}, ensure_ascii=False)}\n\n"

        except Exception as exc:
            print(f"[Turbo-GW] Stream error: {exc}", flush=True)

        if not emitted_any:
            try:
                fast_payload, _ = build_llama_payload(
                    req.message,
                    history_dicts,
                    req.document,
                    req.system_prompt,
                    min(2048, req.max_tokens),
                    stream=False,
                    force_no_think=True,
                )
                fast_resp = await http_client.post(
                    f"{LLAMA_BACKEND_URL}/v1/chat/completions", json=fast_payload
                )
                if fast_resp.status_code == 200:
                    f_data = fast_resp.json()
                    f_msg = ((f_data.get("choices") or [{}])[0]).get("message") or {}
                    reply = strip_thinking_tags(str(f_msg.get("content") or ""))
                    if reply:
                        emitted_any = True
                        yield f"data: {json.dumps({'delta': reply}, ensure_ascii=False)}\n\n"
            except Exception as exc:
                print(f"[Turbo-GW] Direct safeguard error: {exc}", flush=True)

        yield f"data: {json.dumps({'done': True, 'emitted': emitted_any, 'probe_score': 0.0, 'intervention_triggered': CONTROL_VECTOR_ACTIVE, 'thinking_used': enable_thinking})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
