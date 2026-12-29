from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import _issue_token, _valid_token


def test_signed_session_token_round_trip(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    token = _issue_token()
    assert _valid_token(token)


def test_invalid_session_token_is_rejected(monkeypatch):
    monkeypatch.setenv("PYTHON_LAB_SIGNING_SECRET", "test-signing-secret-" * 3)
    assert not _valid_token("not-a-valid-token")
