"""Vercel serverless ASGI entrypoint exposing Ojavin FastAPI app."""

from __future__ import annotations

import sys
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlencode

_ROOT_DIR = Path(__file__).resolve().parent.parent
_BACKEND_DIR = _ROOT_DIR / "backend"
if str(_BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(_BACKEND_DIR))

from app.database import init_db
from app.main import app as fastapi_app

init_db()


class _VercelRewritePathMiddleware:
    """Restore original /api/... ASGI path when Vercel rewrites to /api/index.py."""

    def __init__(self, asgi_app):
        self.asgi_app = asgi_app

    async def __call__(self, scope, receive, send):
        if scope.get("type") == "http":
            raw_qs = scope.get("query_string", b"").decode("utf-8", errors="ignore")
            params = parse_qsl(raw_qs, keep_blank_values=True)
            vpath: str | None = None
            kept_params: list[tuple[str, str]] = []
            for k, v in params:
                if k == "__ojavin_path":
                    vpath = unquote(v)
                else:
                    kept_params.append((k, v))

            current_path = scope.get("path", "")
            if current_path in ("/api/index", "/api/index.py", "/") and vpath:
                cleaned = vpath.lstrip("/")
                restored_path = f"/{cleaned}" if cleaned.startswith("api/") else f"/api/{cleaned}"
                scope = dict(scope)
                scope["path"] = restored_path
                scope["raw_path"] = restored_path.encode("utf-8")
                scope["query_string"] = urlencode(kept_params).encode("utf-8")
            elif vpath is not None:
                scope = dict(scope)
                scope["query_string"] = urlencode(kept_params).encode("utf-8")

        await self.asgi_app(scope, receive, send)


app = _VercelRewritePathMiddleware(fastapi_app)
