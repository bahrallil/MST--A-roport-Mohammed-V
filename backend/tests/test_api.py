from fastapi.testclient import TestClient

from backend.main import app

client = TestClient(app)


def test_endpoints():
    assert client.get("/api/health").json()["status"] == "ok"
    files = client.get("/api/algorithms").json()
    assert [f["id"] for f in files] == ["prim", "kruskal"]
    airport = client.get("/api/graphs").json()["airport"]
    body = {"algorithm": "kruskal", "graph": {k: airport[k] for k in ("vertices", "edges")}}
    trace = client.post("/api/run", json=body).json()
    assert trace["result"]["total"] == 45 and trace["digest"] == files[1]["digest"]


def test_rejects_nonsense():
    assert client.post("/api/run", json={"algorithm": "dijkstra", "graph": {"vertices": [{"id": "A"}], "edges": []}}).status_code == 422
    bad = {"algorithm": "prim", "graph": {"vertices": [{"id": "A"}, {"id": "B"}], "edges": [{"u": "A", "v": "Z", "w": 1}]}}
    assert client.post("/api/run", json=bad).status_code == 422


def test_interface_is_served_with_the_right_types():
    page = client.get("/")
    assert page.status_code == 200
    script = page.text.split('src="./')[1].split('"')[0]
    assert client.get("/" + script).headers["content-type"].startswith("text/javascript")
