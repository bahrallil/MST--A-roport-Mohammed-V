"""Make a copy of the built site that needs no server and no other website.

    python tools/static_site.py PYODIDE_FOLDER OUTPUT_FOLDER

PYODIDE_FOLDER is the unpacked npm package "pyodide" (npm pack pyodide@314.0.8).
Without this step the built site in web/ also works on any web host, but it then
loads Python from cdn.jsdelivr.net when somebody runs a graph that has no recording.
"""

import json
import shutil
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
# Modules that Pyodide, the tracer and typical algorithm files need. The rest of the library is left out.
KEEP = """__future__ _ast_unparse _collections_abc _colorize _opcode_metadata _py_abc _py_warnings _pydatetime _pyodide _sitebuiltins
_ssl _strptime _weakrefset abc annotationlib ast asyncio base64 bisect bz2 calendar codecs codeop collections compression
concurrent/__init__ concurrent/futures/__init__ concurrent/futures/_base contextlib contextvars copy copyreg dataclasses
datetime dis encodings/__init__ encodings/aliases encodings/ascii encodings/latin_1 encodings/utf_8 encodings/utf_8_sig enum
fnmatch fractions functools genericpath glob graphlib hashlib heapq importlib inspect io json keyword linecache locale logging
lzma ntpath numbers opcode operator os pathlib platform posixpath pprint pyodide queue random re reprlib selectors shutil signal
site socket ssl stat statistics string struct subprocess tempfile textwrap threading token tokenize traceback types typing
warnings weakref zipfile zipimport""".split()


NOTICE = """This folder holds Pyodide 314.0.8, the Python interpreter compiled to WebAssembly.
Pyodide: Mozilla Public License 2.0, source code at https://github.com/pyodide/pyodide
Python and its standard library: PSF License, https://docs.python.org/3/license.html
Change: library.json contains a part of the standard library as plain text instead of python_stdlib.zip.
"""


def wanted(path):
    stem = path.removesuffix(".py")
    return path.endswith(".py") and any(stem == k or stem.startswith(k + "/") and "/" not in k for k in KEEP)


def main(pyodide, out):
    pyodide, out = Path(pyodide), Path(out)
    if out.exists():
        sys.exit(f"{out} exists already. Choose a new folder.")
    shutil.copytree(ROOT / "web", out)
    home = out / "pyodide"
    home.mkdir()
    for name in ("pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "pyodide-lock.json"):
        shutil.copy(pyodide / name, home / name)
    with zipfile.ZipFile(pyodide / "python_stdlib.zip") as z:
        files = [[n, z.read(n).decode()] for n in sorted(z.namelist()) if wanted(n)]
    (home / "library.json").write_text("[\n" + ",\n".join(json.dumps(f, ensure_ascii=False) for f in files) + "\n]\n", encoding="utf-8")
    (home / "NOTICE.txt").write_text(NOTICE, encoding="utf-8")
    total = sum(f.stat().st_size for f in out.rglob("*") if f.is_file())
    print(f"{out}: {sum(1 for f in out.rglob('*') if f.is_file())} files, {total / 1e6:.1f} MB, {len(files)} library modules")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
