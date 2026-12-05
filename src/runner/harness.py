# Judge harness shared by the browser runner (Pyodide worker) and
# scripts/gen-tests.py. Entry point: run(code, spec_json, mode) -> json string.
#
# spec = {
#   "fn": "methodName" | "ClassName",       # method to call, or class for kind=design
#   "kind": "return" | "inplace" | "inplace_prefix" | "design",
#   "arg": 0,                                  # which argument inplace kinds inspect
#   "argTypes": ["int", "ListNode", "TreeNode", ...],   # optional, per argument
#   "returnType": "ListNode" | "TreeNode" | ...,        # optional
#   "compare": "exact" | "unordered" | "unordered_inner" | "float",
#   "cases": [{"args": [...], "expected": ..., "public": bool}],
# }
import copy
import io
import json
import sys
import time
import traceback
from collections import deque
from typing import Dict, List, Optional, Set, Tuple


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({_list_to_array(self)})"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({_tree_to_array(self)})"


def _array_to_list(values):
    head = cur = ListNode()
    for v in values:
        cur.next = ListNode(v)
        cur = cur.next
    return head.next


def _list_to_array(node):
    out, seen = [], 0
    while node is not None:
        out.append(node.val)
        node = node.next
        seen += 1
        if seen > 100000:
            raise ValueError("Linked list has a cycle")
    return out


def _array_to_tree(values):
    if not values or values[0] is None:
        return None
    nodes = [None if v is None else TreeNode(v) for v in values]
    kids = deque(nodes[1:])
    for node in nodes:
        if node is None:
            continue
        if kids:
            node.left = kids.popleft()
        if kids:
            node.right = kids.popleft()
    return nodes[0]


def _tree_to_array(root):
    out, q = [], deque([root])
    while q:
        node = q.popleft()
        if node is None:
            out.append(None)
            continue
        out.append(node.val)
        q.append(node.left)
        q.append(node.right)
    while out and out[-1] is None:
        out.pop()
    return out


def _to_python(value, typ):
    if typ == "ListNode":
        return _array_to_list(value)
    if typ == "TreeNode":
        return _array_to_tree(value)
    return value


def _to_json(value, typ=None):
    if typ == "ListNode" or isinstance(value, ListNode):
        return _list_to_array(value)
    if typ == "TreeNode" or isinstance(value, TreeNode):
        return _tree_to_array(value)
    if isinstance(value, tuple):
        value = list(value)
    if isinstance(value, (set, frozenset)):
        value = sorted(value)
    if isinstance(value, list):
        return [_to_json(v) for v in value]
    if isinstance(value, dict):
        return {str(k): _to_json(v) for k, v in value.items()}
    return value


def _sort_key(v):
    return json.dumps(v, sort_keys=True)


def compare(mode, actual, expected):
    if mode == "float":
        if isinstance(expected, list):
            return isinstance(actual, list) and len(actual) == len(expected) and all(
                compare("float", a, e) for a, e in zip(actual, expected))
        if expected is None or actual is None:
            return actual == expected
        try:
            return abs(float(actual) - float(expected)) <= 1e-5
        except (TypeError, ValueError):
            return False
    if mode == "unordered":
        return isinstance(actual, list) and sorted(actual, key=_sort_key) == sorted(expected, key=_sort_key)
    if mode == "unordered_inner":
        return (isinstance(actual, list) and len(actual) == len(expected) and all(
            isinstance(a, list) and sorted(a, key=_sort_key) == sorted(e, key=_sort_key)
            for a, e in zip(actual, expected)))
    return actual == expected


def _user_trace():
    """Traceback limited to frames from the user's file."""
    etype, err, tb = sys.exc_info()
    frames = [f for f in traceback.extract_tb(tb) if f.filename == "solution.py"]
    lines = traceback.format_list(frames) if frames else []
    return "".join(lines) + "".join(traceback.format_exception_only(etype, err))


def _call(namespace, spec, case):
    args = copy.deepcopy(case["args"])
    kind = spec.get("kind", "return")
    if kind == "design":
        ops, params = args
        cls = namespace[spec["fn"]]
        obj, out = None, []
        for op, p in zip(ops, params):
            if obj is None:
                obj = cls(*p)
                out.append(None)
            else:
                out.append(_to_json(getattr(obj, op)(*p)))
        return out
    types = spec.get("argTypes") or []
    py_args = [_to_python(a, types[i] if i < len(types) else None) for i, a in enumerate(args)]
    solution = namespace["Solution"]()
    ret = getattr(solution, spec["fn"])(*py_args)
    if kind == "inplace":
        return _to_json(py_args[spec.get("arg", 0)])
    if kind == "inplace_prefix":
        if not isinstance(ret, int):
            raise TypeError(f"Expected an int length to be returned, got {type(ret).__name__}")
        return _to_json(py_args[spec.get("arg", 0)][:ret])
    return _to_json(ret, spec.get("returnType"))


def run(code, spec_json, mode="run"):
    """mode: 'run' = public cases only, 'submit' = all cases (stop at first failure),
    'all' = every case without stopping (used by the test generator)."""
    spec = json.loads(spec_json)
    namespace = {
        "__name__": "solution", "List": List, "Optional": Optional, "Dict": Dict,
        "Set": Set, "Tuple": Tuple, "ListNode": ListNode, "TreeNode": TreeNode,
    }
    try:
        exec(compile(code, "solution.py", "exec"), namespace)
    except Exception:
        return json.dumps({"error": _user_trace()})
    if spec.get("kind") != "design" and "Solution" not in namespace:
        return json.dumps({"error": "No `class Solution` found in your code."})

    cases = list(enumerate(spec["cases"]))
    if mode == "run":
        cases = [(i, c) for i, c in cases if c.get("public")]
    results = []
    for index, case in cases:
        buf, old = io.StringIO(), sys.stdout
        sys.stdout = buf
        started = time.perf_counter()
        error, actual = None, None
        try:
            actual = _call(namespace, spec, case)
            ok = compare(spec.get("compare", "exact"), actual, case.get("expected"))
        except Exception:
            ok, error = False, _user_trace()
        finally:
            sys.stdout = old
        results.append({
            "index": index,
            "ok": ok,
            "actual": actual,
            "stdout": buf.getvalue()[:4000],
            "error": error,
            "ms": round((time.perf_counter() - started) * 1000, 2),
        })
        if mode == "submit" and not ok:
            break
    try:
        return json.dumps({"results": results})
    except (TypeError, ValueError):
        for r in results:
            r["actual"] = repr(r["actual"])
        return json.dumps({"results": results})


def fill(code, spec_json, force=False):
    """Run `code` (a reference solution) and set "expected" on cases that lack one.
    Returns json {"cases": [...]} or {"error": ...}. Used by the admin editor."""
    spec = json.loads(spec_json)
    namespace = {**globals(), "__name__": "solution"}
    try:
        exec(compile(code, "solution.py", "exec"), namespace)
        for case in spec["cases"]:
            if force or "expected" not in case:
                case["expected"] = _call(namespace, spec, case)
    except Exception:
        return json.dumps({"error": _user_trace()})
    return json.dumps({"cases": spec["cases"]})
