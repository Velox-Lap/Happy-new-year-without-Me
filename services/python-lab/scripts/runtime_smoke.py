"""Credential-free smoke checks against the deployed Python Lab API.

This verifies public health/info endpoints, CORS origin policy, and the
invalid-credential rejection path. It deliberately does not obtain or print
any real access key, session token, or signing secret.
"""
from __future__ import annotations

import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

BASE = os.environ["PYTHON_LAB_API_BASE"].rstrip("/")
ALLOWED_ORIGIN = os.environ["PYTHON_LAB_ALLOWED_ORIGIN"].rstrip("/")
BLOCKED_ORIGIN = "https://python-lab-disallowed-origin.invalid"


def request(method: str, path: str, *, origin: str | None = None,
            data: bytes | None = None, extra_headers: dict[str, str] | None = None):
    headers = dict(extra_headers or {})
    if origin:
        headers["Origin"] = origin
    req = Request(BASE + path, data=data, headers=headers, method=method)
    try:
        with urlopen(req, timeout=15) as response:
            return response.status, dict(response.headers.items()), response.read()
    except HTTPError as error:
        return error.code, dict(error.headers.items()), error.read()


def response_header(headers: dict[str, str], name: str) -> str | None:
    """HTTP field names are case-insensitive; proxies may normalize their case."""
    wanted = name.lower()
    return next((value for key, value in headers.items() if key.lower() == wanted), None)


def report(name: str, ok: bool, evidence: str):
    print(f"{'PASS' if ok else 'FAIL'} | {name} | {evidence}", flush=True)
    return ok


def get_json_with_retry(path: str):
    last_error = None
    for attempt in range(1, 13):
        try:
            status, headers, body = request("GET", path)
            if status == 200:
                return status, headers, json.loads(body.decode("utf-8"))
            last_error = f"HTTP {status}"
        except (URLError, TimeoutError, OSError) as error:
            last_error = type(error).__name__
        if attempt < 12:
            print(f"INFO | waiting for Render response ({attempt}/12) | {last_error}", flush=True)
            time.sleep(10)
    raise RuntimeError(f"{path} did not return HTTP 200 after retry window: {last_error}")


def main() -> int:
    failures = 0

    try:
        status, _, health = get_json_with_retry("/health")
        ok = status == 200 and health.get("status") == "ok"
        failures += not report("GET /health", ok, f"HTTP {status}; status={health.get('status')!r}")
    except Exception as error:
        failures += not report("GET /health", False, str(error))

    try:
        status, _, info = get_json_with_retry("/api/info")
        required = {"runtime", "renderer", "mode", "code_runner", "max_connections"}
        missing = sorted(required - set(info))
        ok = status == 200 and not missing and info.get("max_connections") == 2
        failures += not report(
            "GET /api/info", ok,
            f"HTTP {status}; runtime={info.get('runtime')!r}; max_connections={info.get('max_connections')!r}; missing={missing}"
        )
    except Exception as error:
        failures += not report("GET /api/info", False, str(error))

    preflight_headers = {
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "authorization,content-type",
    }
    try:
        status, headers, _ = request("OPTIONS", "/api/session", origin=ALLOWED_ORIGIN,
                                     extra_headers=preflight_headers)
        allow_origin = response_header(headers, "Access-Control-Allow-Origin")
        methods = response_header(headers, "Access-Control-Allow-Methods") or ""
        ok = status in (200, 204) and allow_origin == ALLOWED_ORIGIN and "POST" in methods
        failures += not report(
            "CORS configured preview origin", ok,
            f"HTTP {status}; allow-origin={allow_origin!r}; POST_allowed={'POST' in methods}"
        )
    except Exception as error:
        failures += not report("CORS configured preview origin", False, str(error))

    try:
        status, headers, _ = request("OPTIONS", "/api/session", origin=BLOCKED_ORIGIN,
                                     extra_headers=preflight_headers)
        allow_origin = response_header(headers, "Access-Control-Allow-Origin")
        ok = allow_origin != BLOCKED_ORIGIN and status >= 400
        failures += not report(
            "CORS rejects unlisted origin", ok,
            f"HTTP {status}; allow-origin={allow_origin!r}"
        )
    except Exception as error:
        failures += not report("CORS rejects unlisted origin", False, str(error))

    fake_key = "runtime-smoke-invalid-credential"
    payload = json.dumps({"access_key": fake_key}).encode("utf-8")
    try:
        status, _, _ = request(
            "POST", "/api/session", origin=ALLOWED_ORIGIN, data=payload,
            extra_headers={"Content-Type": "application/json"},
        )
        ok = status == 401
        failures += not report(
            "Authentication rejects invalid credential", ok,
            f"HTTP {status}; expected HTTP 401; no credential or response body logged"
        )
    except Exception as error:
        failures += not report("Authentication rejects invalid credential", False, str(error))

    try:
        status, _, _ = request(
            "POST", "/api/session", origin=BLOCKED_ORIGIN, data=payload,
            extra_headers={"Content-Type": "application/json"},
        )
        ok = status == 403
        failures += not report(
            "Session endpoint rejects unlisted origin", ok,
            f"HTTP {status}; expected HTTP 403"
        )
    except Exception as error:
        failures += not report("Session endpoint rejects unlisted origin", False, str(error))

    print(f"SUMMARY | {'FAIL' if failures else 'PASS'} | {6 - failures}/6 checks passed", flush=True)
    print("LIMITATION | Valid credential login, authenticated WebSocket, JPEG frames, concurrency and FPS are not tested by this credential-free probe.", flush=True)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
