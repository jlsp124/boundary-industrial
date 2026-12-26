"""Build the static Prince George SVG path data from open, georeferenced sources.

Run with Python 3.11+ and requests, pyproj, shapely>=2.0. The optional --cache
directory is a private, disposable snapshot of the queried source files.
Only the generated JSON is needed by the browser.
"""

import argparse
import csv
import hashlib
import io
import json
from collections import defaultdict
from itertools import groupby
from pathlib import Path

import requests
import shapely as shp
from pyproj import Transformer
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

CITY = "https://services2.arcgis.com/CnkB6jCzAsyli34z/arcgis/rest/services/OpenData_"
LICENCE = (
    "https://pgmapinfo.princegeorge.ca/opendata/"
    "CityofPrinceGeorge_Open_Government_License_Open_Data.pdf"
)
CREDIT = "Contains information licensed under the Open Government License – City of Prince George."
RUNWAYS = "https://davidmegginson.github.io/ourairports-data/runways.csv"

# City datasets use NAD83 / UTM zone 10N. Each SVG coordinate is 10 metres.
WEST, SOUTH, EAST, NORTH = EXTENT = (508000, 5963000, 526000, 5979000)
CLIP = shp.box(*EXTENT)
SCALE = 10
WGS84 = Transformer.from_crs(26910, 4326, always_xy=True)
UTM = Transformer.from_crs(4326, 26910, always_xy=True)

SESSION = requests.Session()
SESSION.mount("https://", HTTPAdapter(max_retries=Retry(
    total=3, backoff_factor=1, status_forcelist=(429, 500, 502, 503, 504)
)))


def download(url, cache):
    if cache:
        path = cache / hashlib.sha256(url.encode()).hexdigest()
        if path.exists():
            return path.read_bytes()
    response = SESSION.get(url, timeout=(10, 45))
    response.raise_for_status()
    if cache:
        cache.mkdir(parents=True, exist_ok=True)
        path.write_bytes(response.content)
    return response.content


def city(cache, dataset, layer, fields, where="1=1", tolerance=0):
    """Read just the attributes needed for the map. Respect ArcGIS page limits."""
    url = f"{CITY}{dataset}/FeatureServer/{layer}/query"
    query = {
        "geometryType": "esriGeometryEnvelope", "geometry": ",".join(map(str, EXTENT)),
        "inSR": 26910, "outSR": 26910, "geometryPrecision": 2, "f": "geojson",
        "spatialRel": "esriSpatialRelIntersects", "where": where, "outFields": fields,
        "returnGeometry": "true", "orderByFields": "OBJECTID", "resultOffset": 0,
        "resultRecordCount": 1000,
    }
    if tolerance:
        query["maxAllowableOffset"] = tolerance
    while True:
        request = requests.Request("GET", url, params=query).prepare()
        data = json.loads(download(request.url, cache))
        if "error" in data:
            raise ValueError(data["error"])
        for feature in data["features"]:
            if feature["geometry"]:
                geometry = shp.geometry.shape(feature["geometry"])
                if not geometry.is_valid:
                    geometry = shp.make_valid(geometry)
                yield feature["properties"], geometry
        if not data.get("properties", {}).get("exceededTransferLimit"):
            return
        if not data["features"]:
            raise ValueError(f"Empty page from {url}")
        query["resultOffset"] += len(data["features"])


def road_layer(name, category, geometry):
    if name == "Boundary Rd" and geometry.centroid.y >= 5967400:
        # There is a separate road with the same name southwest of Hwy 97.
        return "boundary"
    if name == "Roundabout" and geometry.distance(shp.Point(521130, 5972655)) < 30:
        return "boundary"
    if name == "Gunn Rd":
        return "gunn"
    if category == 2:
        if name in {"Hwy 97", "Hwy 97 S", "Hart Hwy"}:
            return "hwy97"
        if name in {"Hwy 16", "Hwy 16 E", "Hwy 16 W", "20th Ave", "Victoria St", "1st Ave"}:
            return "hwy16"
        raise ValueError(f"Check highway classification for {name}")
    return {3: "arterials", 4: "collectors", 5: "collectors", 6: "streets", 9: "ramps"}[category]


def coordinates(x, y, precision=0):
    u, v = (x - WEST) / SCALE, (NORTH - y) / SCALE
    if precision:
        return round(u, precision), round(v, precision)
    return round(u), round(v)


def marker(title, geometry):
    x, y = coordinates(geometry.x, geometry.y, 1)
    lon, lat = WGS84.transform(geometry.x, geometry.y)
    return dict(title=title, x=x, y=y, lat=round(lat, 5), lon=round(lon, 5))


def subpath(curve, closed=False):
    # Simplification may put adjacent points on the same grid coordinate.
    pts = [p for p, _ in groupby(coordinates(x, y) for x, y in curve.coords)]
    if closed and pts and pts[0] == pts[-1]:
        pts.pop()
    if len(pts) < (3 if closed else 2):
        return ""
    return "M" + " ".join(f"{x} {y}" for x, y in pts) + ("Z" if closed else "")


def path(geometry):
    if geometry.is_empty:
        return ""
    if isinstance(geometry, shp.Polygon):
        return subpath(geometry.exterior, True) + "".join(
            subpath(ring, True) for ring in geometry.interiors if shp.Polygon(ring).area >= 1000
        )
    if isinstance(geometry, shp.LineString):
        return subpath(geometry)
    if hasattr(geometry, "geoms"):
        return "".join(path(part) for part in geometry.geoms)
    return ""


def build(cache):
    roads = defaultdict(list)
    for p, g in city(cache, "RoadTraffic", 4, "RoadClass,FullName",
                     "LifeCycleStatus = 'ACT' AND RoadClass IN (2,3,4,5,6,9)", 2):
        roads[road_layer(p["FullName"], p["RoadClass"], g)].append(g)
    lines = {k: shp.line_merge(shp.union_all(v).intersection(CLIP)) for k, v in roads.items()}
    for layer in ("hwy16", "hwy97", "gunn"):
        if lines["boundary"].distance(lines[layer]) > 5:
            raise ValueError(f"Check connection from Boundary Road to {layer}")
    water = shp.union_all([g for _, g in city(
        cache, "Hydrography", 2, "FeatureCode",
        "Shape__Area > 10000 AND FeatureCode IN ('GA25001000','GB15300000','GB22100110')", 3
    )]).intersection(CLIP)
    parks = shp.union_all([g for _, g in city(
        cache, "ParkData", 12, "SubType_TEXT", "Shape__Area > 35000 AND LifeCycleStatus = 'ACT'", 3
    )]).intersection(CLIP)
    paths = {"parks": path(parks.simplify(12)), "water": path(water.simplify(8))}
    for layer in ("streets", "collectors", "arterials", "ramps", "hwy16", "hwy97", "gunn", "boundary"):
        tolerance = {"streets": 10, "collectors": 8, "arterials": 6}.get(layer, 4)
        paths[layer] = path(lines[layer].simplify(tolerance))

    # Public-domain runway endpoints are contextual marks only.
    runways = []
    for row in csv.DictReader(io.StringIO(download(RUNWAYS, cache).decode("utf-8-sig"))):
        if row["airport_ident"] == "CYXS" and row["closed"] == "0":
            pts = [UTM.transform(float(row[f"{end}_longitude_deg"]), float(row[f"{end}_latitude_deg"]))
                   for end in ("le", "he")]
            line = shp.LineString(pts)
            if not CLIP.contains(line) or abs(line.length - float(row["length_ft"]) * 0.3048) > 100:
                raise ValueError("Check CYXS runway endpoints")
            runways.append(line)
    paths["runways"] = "".join(path(g) for g in runways)
    if not all(paths.values()):
        raise ValueError("Review empty map layers")

    (_, junction), = city(cache, "RoadTraffic", 9, "StreetName1,StreetName2",
                          "LifeCycleStatus = 'ACT' AND UPPER(StreetName1) LIKE '%BOUNDARY%' "
                          "AND UPPER(StreetName2) LIKE '%GUNN%'")
    (_, airport), = city(cache, "Address", 4, "FullName",
                         "LifeCycleStatus = 'ACT' AND UPPER(FullName) = '4141 AIRPORT RD'")
    (_, downtown), = city(cache, "AdminBoundary", 0, "BylawNo")
    points = {
        "junction": marker("Boundary Road & Gunn Road", junction),
        "airport": marker("Prince George Airport", airport),
        "downtown": marker("Downtown Prince George", downtown.centroid),
    }
    # Snap label anchors to the actual road. The positions are editorial choices.
    for layer, title, x, y in [
        ("hwy16", "Highway 16", 519700, 5973200),
        ("hwy97", "Highway 97", 516240, 5971100),
        ("boundary", "Boundary Road", 519680, 5970500),
        ("gunn", "Gunn Road", 520200, 5972660),
    ]:
        anchor = shp.shortest_line(lines[layer], shp.Point(x, y)).coords[0]
        points[layer] = marker(title, shp.Point(*anchor))
    return {
        "width": (EAST - WEST) // SCALE, "height": (NORTH - SOUTH) // SCALE,
        "metresPerUnit": SCALE, "paths": paths, "points": points,
        "attribution": CREDIT, "licence": LICENCE,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=Path("prince-george.json"))
    parser.add_argument("--cache", type=Path)
    args = parser.parse_args()
    result = build(args.cache)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(result, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8", newline="\n"
    )
    print(f"Wrote {args.output} ({args.output.stat().st_size:,} bytes)")
