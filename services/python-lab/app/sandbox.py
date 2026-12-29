"""Small, intentionally restricted Python runner for Private Python Lab.

This runner is not a general-purpose shell. It accepts simple expressions,
assignments, conditionals, bounded range loops, print(), and the math module.
No filesystem, network, process, dynamic import, function definition or shell
access is exposed.
"""
from __future__ import annotations

import ast
import contextlib
import io
import math

MAX_CODE_LENGTH = 5000
MAX_AST_NODES = 1200
MAX_TOTAL_ITERATIONS = 2500
MAX_OUTPUT_LENGTH = 7000
MATH_NAMES = {
    "pi", "e", "tau", "sin", "cos", "tan", "asin", "acos", "atan",
    "sqrt", "floor", "ceil", "log", "log10", "exp", "fabs",
    "degrees", "radians", "hypot",
}
SAFE_CALLS = {"print", "range", "abs", "round", "min", "max", "sum", "len", "int", "float"}
SAFE_NODES = {
    ast.Module, ast.Expr, ast.Assign, ast.AugAssign, ast.Name, ast.Load, ast.Store,
    ast.Constant, ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.Compare, ast.Call,
    ast.If, ast.For, ast.Import, ast.alias, ast.List, ast.Tuple, ast.Set,
    ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow,
    ast.UAdd, ast.USub, ast.Not, ast.And, ast.Or, ast.Eq, ast.NotEq,
    ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.In, ast.NotIn,
    ast.JoinedStr, ast.FormattedValue, ast.IfExp, ast.Pass,
}


class _Validator(ast.NodeVisitor):
    def __init__(self):
        self.total_iterations = 0
        self.loop_depth = 0

    def generic_visit(self, node):
        if type(node) not in SAFE_NODES:
            raise ValueError(f"Unsupported Python syntax: {type(node).__name__}")
        super().generic_visit(node)

    def visit_Name(self, node):
        if node.id.startswith("_") or node.id in {"open", "exec", "eval", "compile", "globals", "locals", "vars"}:
            raise ValueError("Private or dynamic names are not allowed")
        self.generic_visit(node)

    def visit_Attribute(self, node):
        if not isinstance(node.value, ast.Name) or node.value.id != "math" or node.attr not in MATH_NAMES:
            raise ValueError("Only approved math module attributes are allowed")
        self.visit(node.value)

    def visit_Import(self, node):
        if len(node.names) != 1 or node.names[0].name != "math" or node.names[0].asname:
            raise ValueError("Only 'import math' is allowed")

    def visit_Call(self, node):
        if node.keywords:
            raise ValueError("Keyword arguments are not supported")
        if isinstance(node.func, ast.Name):
            if node.func.id not in SAFE_CALLS:
                raise ValueError(f"Function '{node.func.id}' is not available")
        elif isinstance(node.func, ast.Attribute):
            self.visit_Attribute(node.func)
        else:
            raise ValueError("Only approved direct function calls are allowed")
        for arg in node.args:
            self.visit(arg)

    def visit_Assign(self, node):
        if not node.targets or any(not isinstance(target, ast.Name) for target in node.targets):
            raise ValueError("Assignments must target simple variable names")
        self.visit(node.value)
        for target in node.targets:
            self.visit(target)

    def visit_AugAssign(self, node):
        if not isinstance(node.target, ast.Name):
            raise ValueError("Augmented assignments must target a variable")
        self.visit(node.target)
        self.visit(node.op)
        self.visit(node.value)

    def visit_For(self, node):
        if self.loop_depth:
            raise ValueError("Nested loops are not supported")
        if not isinstance(node.target, ast.Name):
            raise ValueError("Loop target must be a variable")
        if not (
            isinstance(node.iter, ast.Call)
            and isinstance(node.iter.func, ast.Name)
            and node.iter.func.id == "range"
            and 1 <= len(node.iter.args) <= 3
            and all(isinstance(arg, ast.Constant) and isinstance(arg.value, int) for arg in node.iter.args)
        ):
            raise ValueError("Loops must use range() with integer constants")
        bounds = [arg.value for arg in node.iter.args]
        iterations = len(range(*bounds))
        self.total_iterations += iterations
        if self.total_iterations > MAX_TOTAL_ITERATIONS:
            raise ValueError("The program exceeds the loop limit")
        self.loop_depth += 1
        self.visit(node.target)
        self.visit(node.iter)
        for item in node.body:
            self.visit(item)
        for item in node.orelse:
            self.visit(item)
        self.loop_depth -= 1

    def visit_BinOp(self, node):
        if isinstance(node.op, ast.Pow):
            if not isinstance(node.right, ast.Constant) or not isinstance(node.right.value, (int, float)) or abs(node.right.value) > 12:
                raise ValueError("Exponent must be a numeric constant between -12 and 12")
        self.generic_visit(node)

    def visit_Constant(self, node):
        if isinstance(node.value, str) and len(node.value) > 1000:
            raise ValueError("String literals are limited to 1000 characters")
        if isinstance(node.value, int) and abs(node.value) > 10**12:
            raise ValueError("Integer literals are too large")
        if isinstance(node.value, float) and (not math.isfinite(node.value) or abs(node.value) > 10**12):
            raise ValueError("Numeric literals must be finite and bounded")


def _bounded_range(*args):
    result = range(*args)
    if len(result) > MAX_TOTAL_ITERATIONS:
        raise ValueError("range() exceeds the loop limit")
    return result


def _run(code: str) -> dict:
    tree = ast.parse(code, mode="exec")
    if sum(1 for _ in ast.walk(tree)) > MAX_AST_NODES:
        raise ValueError("Program is too complex")
    _Validator().visit(tree)

    output = io.StringIO()

    def safe_print(*values):
        current = output.getvalue()
        remaining = MAX_OUTPUT_LENGTH - len(current)
        if remaining <= 0:
            return
        text = " ".join(str(value) for value in values) + "\n"
        output.write(text[:remaining])

    def safe_import(name, globals=None, locals=None, fromlist=(), level=0):
        if name == "math" and level == 0:
            return math
        raise ImportError("Only the math module is available")

    safe_builtins = {
        "print": safe_print,
        "range": _bounded_range,
        "abs": abs,
        "round": round,
        "min": min,
        "max": max,
        "sum": sum,
        "len": len,
        "int": int,
        "float": float,
        "__import__": safe_import,
    }
    namespace = {"math": math}
    with contextlib.redirect_stdout(output):
        exec(compile(tree, "<python-lab>", "exec"), {"__builtins__": safe_builtins, "math": math}, namespace)

    result = {"output": output.getvalue() or "Program finished without printed output."}
    speed = namespace.get("rotation_speed")
    if speed is not None:
        if isinstance(speed, bool) or not isinstance(speed, (int, float)) or not math.isfinite(float(speed)):
            raise ValueError("rotation_speed must be a finite number")
        if not 0.1 <= float(speed) <= 2.0:
            raise ValueError("rotation_speed must be between 0.1 and 2.0")
        result["rotation_speed"] = round(float(speed), 2)
    return result


def run_python(code: str) -> dict:
    if not isinstance(code, str) or not code.strip():
        raise ValueError("Enter Python code before running")
    if len(code) > MAX_CODE_LENGTH:
        raise ValueError(f"Python source is limited to {MAX_CODE_LENGTH} characters")
    try:
        return _run(code)
    except (SyntaxError, TypeError, ZeroDivisionError, OverflowError, ValueError, ImportError) as exc:
        if isinstance(exc, ValueError) and str(exc).startswith(("Unsupported", "Only ", "Private", "Function", "Assignments", "Augmented", "Loop", "Nested", "The program", "Exponent", "String", "Integer", "Numeric", "range", "Program", "rotation_speed")):
            raise
        if isinstance(exc, SyntaxError):
            raise ValueError(f"SyntaxError on line {exc.lineno}: {exc.msg}") from exc
        raise ValueError(f"{type(exc).__name__}: {exc}") from exc
