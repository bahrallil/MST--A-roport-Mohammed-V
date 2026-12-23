"""JSON in, JSON out. Used by the browser build, where there is no web server."""

import json

from . import runner
from .tracer import TraceLimit


def algorithms_json():
    return json.dumps([runner.describe(a) for a in ("prim", "kruskal")], ensure_ascii=False)


def run_json(algorithm, graph_json, start=None):
    try:
        return json.dumps({"ok": runner.run(algorithm, json.loads(graph_json), start)}, ensure_ascii=False, separators=(",", ":"))
    except (ValueError, NameError, TraceLimit) as error:  # reported in the interface, as main.py does
        return json.dumps({"error": str(error)}, ensure_ascii=False)
    except Exception as error:
        return json.dumps({"error": f"{algorithm}.py s’est arrêté sur une erreur {type(error).__name__} : {error}"}, ensure_ascii=False)
