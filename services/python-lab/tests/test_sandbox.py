from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest
from app.sandbox import run_python


def test_executes_math_and_returns_rotation_speed():
    result = run_python(
        "import math\n"
        "rotation_speed = 1.2\n"
        "wave = math.sin(math.pi / 2)\n"
        "print(f'wave={wave:.2f}')\n"
    )
    assert result["rotation_speed"] == 1.2
    assert "wave=1.00" in result["output"]


def test_supports_bounded_for_loop():
    result = run_python("for i in range(3):\n    print(i)\n")
    assert result["output"].splitlines() == ["0", "1", "2"]


@pytest.mark.parametrize(
    "source",
    [
        "import os\n",
        "open('secret.txt')\n",
        "while True:\n    print('x')\n",
        "for i in range(3000):\n    print(i)\n",
        "math.__dict__\n",
        "exec('print(1)')\n",
        "x = 'a' * 1000000000\n",
        "print(f'{1:1000000000}')\n",
        "x = 1000000\nfor i in range(50):\n    x = x * x\n",
    ],
)
def test_rejects_unsafe_or_unbounded_source(source):
    with pytest.raises(ValueError):
        run_python(source)


def test_rejects_invalid_rotation_speed():
    with pytest.raises(ValueError, match="rotation_speed"):
        run_python("rotation_speed = 9\n")


def test_rejects_oversized_source():
    with pytest.raises(ValueError, match="limited to"):
        run_python("x = 1\n" * 1500)
