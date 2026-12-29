"""Small, intentionally restricted Python runner for Private Python Lab.

This is not a general-purpose shell. It accepts simple expressions,
assignments, conditionals, bounded range loops, print(), and the math module.
No filesystem, network, process, dynamic import, function definition or shell
access is exposed.
"""
from __future__ import annotations

import ast
import contextlib
import io
import math
import re

MAX_CODE_LENGTH = 5000
MAX_AST_NODES = 1200
MAX_TOTAL_ITERATIONS = 2500
MAX_OUTPUT_LENGTH = 7000
MAX_VALUE_MAGNITUDE = 10**12
MATH_NAMES = {
    "pi", "e", "tau", "sin", "cos", "tan", "asin", "acos", "atan",
    "sqrt", "floor", "ceil", "log", "log10", "exp", "fabs",
    "degrees", "radians", "hypot",
}
SAFE_CALLS = {"print", "range", "abs", "round", "min", "max", "sum", "len", "int", "float"}
SAFE_NODES = {
    ast.Module, ast.Expr, ast.Assign, ast.AugAssign, ast.Name, ast.Load, ast.Store,
    ast.Constant, ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.Compare, ast.Call,
    ast.If, ast.For, ast.Import, ast.alias,
    ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow,
    ast.UAdd, ast.USub, ast.Not, ast.And, ast.Or, ast.Eq, ast.NotEq,
    ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.In, ast.NotIn,
    ast.JoinedStr, ast.FormattedValue, ast.IfExp, ast.Pass,
}


def _is_string_expression(node: ast.AST, known_strings: set[str]) -> bool:
    if isinstance(node, ast.Constant):
        return isinstance(node.value, str)
    if isinstance(node, ast.JoinedStr):
        return True
    if isinstance(node, ast.Name):
        return node.id in known_strings
    if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Add):
        return _is_string_expression(node.left, known_strings) or _is_string_expression(node.right, known_strings)
    if isinstance(node, ast.IfExp):
        return (
            _is_string_expression(node.body, known_strings)
            or _is_string_expression(node.orelse, known_strings)
        )
    return False


class _Validator(ast.NodeVisitor):
    def __init__(self):
        self.total_iterations = 0
        self.loop_depth = 0
        self.string_names: set[str] = set()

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
        is_string = _is_string_expression(node.value, self.string_names)
        self.visit(node.value)
        for target in node.targets:
            if is_string:
                self.string_names.add(target.id)
            self.visit(target)

    def visit_AugAssign(self, node):
        if not isinstance(node.target, ast.Name):
            raise ValueError("Augmented assignments must target a variable")
        if isinstance(node.op, ast.Mult) and node.target.id in self.string_names:
            raise ValueError("String multiplication is not allowed")
        self.visit(node.target)
        self.visit(node.op)
        self.visit(node.value)
        if isinstance(node.op, ast.Add) and _is_string_expression(node.value, self.string_names):
            self.string_names.add(node.target.id)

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
        if isinstance(node.op, ast.Mult) and (
            _is_string_expression(node.left, self.string_names)
            or _is_string_expression(node.right, self.string_names)
        ):
            raise ValueError("String multiplication is not allowed")
        if isinstance(node.op, ast.Pow):
            if not isinstance(node.right, ast.Constant) or not isinstance(node.right.value, (int, float)) or abs(node.right.value) > 12:
                raise ValueError("Exponent must be a numeric constant between -12 and 12")
        self.generic_visit(node)

    def visit_FormattedValue(self, node):
        if node.conversion not in (-1, ord("s"), ord("r")):
            raise ValueError("Unsupported f-string conversion")
        if node.format_spec is not None:
            if not isinstance(node.format_spec, ast.JoinedStr):
                raise ValueError("Unsupported f-string format")
            pieces = []
            for item in node.format_spec.values:
                if not isinstance(item, ast.Constant) or not isinstance(item.value, str):
                    raise ValueError("Dynamic f-string formats are not supported")
                pieces.append(item.value)
            spec = "".join(pieces)
            if spec and not re.fullmatch(r"\.[0-3][fFeEgG]", spec):
                raise ValueError("F-string format width or precision is not allowed")
        self.visit(node.value)
        if node.format_spec is not None:
            self.visit(node.format_spec)

    def visit_Constant(self, node):
        if isinstance(node.value, str) and len(node.value) > 1000:
            raise ValueError("String literals are limited to 1000 characters")
        if isinstance(node.value, int) and abs(node.value) > MAX_VALUE_MAGNITUDE:
            raise ValueError("Integer literals are too large")
        if isinstance(node.value, float) and (not math.isfinite(node.value) or abs(node.value) > MAX_VALUE_MAGNITUDE):
            raise ValueError("Numeric literals must be finite and bounded")


class _GuardAssignments(ast.NodeTransformer):
    """Check every assigned value before it can grow without bound."""
    def visit_Assign(self, node):
        self.generic_visit(node)
        checks = []
        for target in node.targets:
            checks.append(ast.Expr(ast.Call(
                func=ast.Name(id="__guard_value__", ctx=ast.Load()),
                args=[ast.Name(id=target.id, ctx=ast.Load())],
                keywords=[],
            )))
        return [node, *checks]

    def visit_AugAssign(self, node):
        self.generic_visit(node)
        check = ast.Expr(ast.Call(
            func=ast.Name(id="__guard_value__", ctx=ast.Load()),
            args=[ast.Name(id=node.target.id, ctx=ast.Load())],
            keywords=[],
        ))
        return [node, check]


def _bounded_range(*args):
    result = range(*args)
    if len(result) > MAX_TOTAL_ITERATIONS:
        raise ValueError("range() exceeds the loop limit")
    return result


def _guard_value(value):
    if isinstance(value, str) and len(value) > 1000:
        raise ValueError("String variables are limited to 1000 characters")
    if isinstance(value, bool) or value is None:
        return
    if isinstance(value, int) and abs(value) > MAX_VALUE_MAGNITUDE:
        raise ValueError("Numeric variables are limited to 1e12")
    if isinstance(value, float) and (not math.isfinite(value) or abs(value) > MAX_VALUE_MAGNITUDE):
        raise ValueError("Numeric variables must be finite and within 1e12")
    if not isinstance(value, (str, int, float, bool, type(None))):
        raise ValueError("Only scalar variables are supported")


def _run(code: str) -> dict:
    tree = ast.parse(code, mode="exec")
    if sum(1 for _ in ast.walk(tree)) > MAX_AST_NODES:
        raise ValueError("Program is too complex")
    _Validator().visit(tree)
    tree = _GuardAssignments().visit(tree)
    ast.fix_missing_locations(tree)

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
        "__guard_value__": _guard_value,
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
        if isinstance(exc, ValueError) and str(exc).startswith((
            "Unsupported", "Only ", "Private", "Function", "Assignments",
            "Augmented", "Loop", "Nested", "The program", "Exponent",
            "String", "Integer", "Numeric", "range", "rotation_speed",
        )):
            raise
        if isinstance(exc, SyntaxError):
            raise ValueError(f"SyntaxError on line {exc.lineno}: {exc.msg}") from exc
        raise ValueError(f"{type(exc).__name__}: {exc}") from exc
