"""Download existing BW-28 Meshy GLBs. GET only, no generation requests."""
import hashlib
import json
import os
import struct
import sys
import tempfile
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TASKS = json.loads((ROOT / "scripts/meshy-bw28-tasks.json").read_text())
OUT = ROOT / "assets/modular"
MAX_BYTES = 90 * 1024 * 1024

class ValidationError(ValueError):
    """Messages are fixed strings and safe to print."""

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def get_task(task_id, key):
    opener = urllib.request.build_opener(NoRedirect())
    # Current generic endpoint, then documented legacy Text-to-3D endpoint.
    for endpoint in ("tasks", "text-to-3d"):
        request = urllib.request.Request(
            f"https://api.meshy.ai/openapi/v2/{endpoint}/{task_id}",
            headers={"Authorization": "Bearer " + key, "Accept": "application/json"},
            method="GET")
        try:
            with opener.open(request, timeout=60) as response:
                task = json.load(response)
        except urllib.error.HTTPError as exc:
            if endpoint == "text-to-3d" and exc.code in (400, 404, 405, 410):
                print(f"Legacy endpoint HTTP {exc.code}; no compatible GLB URL.")
                continue
            raise
        if task.get("status") != "SUCCEEDED":
            raise ValidationError("Task is not SUCCEEDED")
        output = task.get("output") or {}
        urls = output.get("model_urls") or task.get("model_urls") or {}
        url = urls.get("glb")
        if not url:
            print(f"{endpoint}: completed task but no GLB URL; available format names: " +
                  ", ".join(k for k in ("glb", "fbx", "obj", "usdz", "stl", "3mf", "blend") if k in urls))
            continue
        parsed = urllib.parse.urlsplit(url)
        if parsed.scheme != "https" or parsed.hostname != "assets.meshy.ai" or parsed.username or parsed.password:
            raise ValidationError("Unexpected asset host")
        print("Task API returned completed GLB link (URL withheld).")
        return url
    raise ValidationError("Neither task endpoint returned a completed GLB URL")

def validate_glb(data):
    if len(data) < 20 or len(data) > MAX_BYTES:
        raise ValidationError("Unexpected GLB size")
    magic, version, total = struct.unpack_from("<4sII", data)
    if magic != b"glTF" or version != 2 or total != len(data):
        raise ValidationError("Invalid GLB header")
    size, kind = struct.unpack_from("<I4s", data, 12)
    if kind != b"JSON" or size % 4 or 20 + size > len(data):
        raise ValidationError("Invalid GLB JSON chunk")
    model = json.loads(data[20:20+size])
    if not model.get("meshes") or not model.get("images") or not model.get("textures"):
        raise ValidationError("GLB lacks geometry or textures")
    for entry in model.get("buffers", []) + model.get("images", []):
        uri = entry.get("uri")
        if uri is not None and not uri.startswith("data:"):
            raise ValidationError("GLB requires an external file")
    return {"bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
            "meshes": len(model["meshes"]), "textures": len(model["textures"])}

def download(url):
    # No API credentials are sent to the asset server.
    opener = urllib.request.build_opener(NoRedirect())
    with opener.open(urllib.request.Request(url, method="GET"), timeout=120) as response:
        return response.read(MAX_BYTES + 1)

def main():
    key = os.environ.get("MESHY_API_KEY")
    if not key:
        print("Missing MESHY_API_KEY environment secret.", file=sys.stderr)
        return 1
    records = []
    # All three must pass before any result is copied into the asset directory.
    with tempfile.TemporaryDirectory() as temp:
        temp = Path(temp)
        for item in TASKS:
            name = item["name"]
            try:
                url = get_task(item["task_id"], key)
                data = download(url)
                print(f"{name}: received {len(data)} bytes; checking GLB header and embedded textures.")
                metadata = validate_glb(data)
            except urllib.error.HTTPError as exc:
                print(f"{name}: HTTP {exc.code}; check API account, task ownership and URL expiry.", file=sys.stderr)
                return 1
            except ValidationError as exc:
                print(f"{name}: {exc}", file=sys.stderr)
                return 1
            except (OSError, ValueError, KeyError, TypeError) as exc:
                # Do not print exceptions containing signed URLs or credentials.
                print(f"{name}: download/validation failed ({type(exc).__name__}).", file=sys.stderr)
                return 1
            (temp / (name + ".glb")).write_bytes(data)
            records.append({**item, "file": name + ".glb", **metadata})
            print(f"{name}: valid self-contained textured GLB, {metadata['bytes']} bytes")
        OUT.mkdir(parents=True, exist_ok=True)
        for item in records:
            (temp / item["file"]).replace(OUT / item["file"])
        (OUT / "manifest.json").write_text(json.dumps({"assets": records, "status": "raw assets; scale, aperture, collision and performance unverified"}, indent=2) + "\n")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
