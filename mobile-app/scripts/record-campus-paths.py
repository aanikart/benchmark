"""Build the bundled campus walking graph from the public OSM map API.

Run from mobile-app with Python 3. An optional .osm file reuses a downloaded extract.
The output is derived OpenStreetMap data, licensed under ODbL 1.0.
"""
import datetime
import json
from pathlib import Path
import sys
import urllib.request
import xml.etree.ElementTree as ET

URL = "https://api.openstreetmap.org/api/0.6/map?bbox=-122.1825,37.418,-122.157,37.437"
DEST = Path(__file__).resolve().parents[1] / "data/recorded/stanford-paths.json"
FOOT_PATHS = {"footway", "pedestrian", "path", "living_street"}
PERMITTED = {"yes", "designated", "permissive", "official"}
SAFE_BARRIERS = {"no", "bollard", "cycle_barrier", "entrance"}


def tags(element):
    return {item.get("k"): item.get("v") for item in element.findall("tag")}


def restricted(t):
    return (t.get("foot", t.get("access", "yes")) not in PERMITTED
            or any(key.endswith(":conditional") for key in t if key.startswith(("foot", "access")))
            or t.get("indoor") == "yes" or t.get("locked") == "yes"
            or t.get("barrier", "no") not in SAFE_BARRIERS)


def build(root):
    nodes = {n.get("id"): n for n in root.findall("node")}
    blocked = {i for i, n in nodes.items() if restricted(tags(n))}
    ids, points, ways = {}, [], []
    for way in root.findall("way"):
        t = tags(way)
        if (t.get("highway") not in FOOT_PATHS
                and not (t.get("highway") == "cycleway" and t.get("foot") in PERMITTED)):
            continue
        if restricted(t) or t.get("area") == "yes" or t.get("oneway:foot", "no") != "no" or "conveying" in t:
            continue
        chain = []
        for ref in [n.get("ref") for n in way.findall("nd")] + [None]:
            if ref not in nodes or ref in blocked:
                if len(chain) > 1:
                    ways.append([t.get("name", ""), chain])
                chain = []
                continue
            if ref not in ids:
                ids[ref] = len(points)
                points.append([float(nodes[ref].get("lon")), float(nodes[ref].get("lat"))])
            chain.append(ids[ref])
    return {"source": URL, "license": "ODbL-1.0", "attribution": "© OpenStreetMap contributors",
            "recordedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "points": points, "ways": ways}


if __name__ == "__main__":
    if len(sys.argv) > 1:
        root = ET.parse(sys.argv[1]).getroot()
    else:
        with urllib.request.urlopen(urllib.request.Request(URL, headers={"User-Agent": "BenchmarkCampusWalks/1.0"}), timeout=60) as response:
            root = ET.parse(response).getroot()
    graph = build(root)
    DEST.write_text(json.dumps(graph, separators=(",", ":"), ensure_ascii=False) + "\n")
    print(f"{len(graph['points'])} points, {len(graph['ways'])} walking ways")
