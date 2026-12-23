"""Web server: executes the Python algorithms and serves the interface."""

import json
import mimetypes
import os
import platform

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .engine import runner
from .engine.tracer import TraceLimit

# Windows can have a wrong type for .js in its registry, and browsers then refuse to run the interface
for ending, kind in ((".js", "text/javascript"), (".mjs", "text/javascript"), (".css", "text/css"),
                     (".json", "application/json"), (".wasm", "application/wasm"), (".woff2", "font/woff2")):
    mimetypes.add_type(kind, ending)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
app = FastAPI(title="MST Explorer", description="Runs prim.py and kruskal.py and returns every executed step.")


class Vertex(BaseModel):
    id: str = Field(min_length=1, max_length=12)
    label: str | None = Field(default=None, max_length=60)
    x: float | None = None
    y: float | None = None


class Edge(BaseModel):
    u: str
    v: str
    w: int = Field(ge=0, le=9999, description="Cost of the connection")
    id: str | None = None


class GraphIn(BaseModel):
    vertices: list[Vertex] = Field(min_length=1, max_length=16)
    edges: list[Edge] = Field(max_length=60)


class RunIn(BaseModel):
    algorithm: str = Field(pattern="^(prim|kruskal)$")
    graph: GraphIn
    start: str | None = None


@app.get("/api/health")
def health():
    return {"status": "ok", "python": platform.python_version()}


@app.get("/api/algorithms")
def algorithms():
    """Source code of both files, with the sections that have a written explanation."""
    return [runner.describe(a) for a in ("prim", "kruskal")]


@app.get("/api/graphs")
def graphs():
    with open(os.path.join(ROOT, "data", "graphs.json"), encoding="utf-8") as f:
        return json.load(f)


@app.post("/api/run")
def run(body: RunIn):
    """Execute one algorithm on one graph and return the full trace."""
    try:
        return JSONResponse(runner.run(body.algorithm, body.graph.model_dump(), body.start))
    except (ValueError, NameError) as error:
        raise HTTPException(422, str(error)) from error
    except TraceLimit as error:
        raise HTTPException(413, str(error)) from error
    except Exception as error:  # a mistake in prim.py or kruskal.py should be readable in the interface
        raise HTTPException(422, f"{body.algorithm}.py s’est arrêté sur une erreur {type(error).__name__} : {error}") from error


WEB = os.path.join(ROOT, "web")
if os.path.isdir(WEB):
    app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
