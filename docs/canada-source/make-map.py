"""Builds Canada Quest's maps from real boundary data. Nothing here is drawn by hand or generated.

  python3 docs/canada-source/make-map.py DATA_DIR

DATA_DIR holds (both free to use):
  ne_10m_admin_1_states_provinces_lakes.geojson, ne_10m_lakes.geojson   Natural Earth 1:10m, public domain,
      https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
  cec/NA_CEC_Eco_Level3.shp   Commission for Environmental Cooperation ecoregions, from the US EPA,
      https://dmap-prod-oms-edc.s3.us-east-1.amazonaws.com/ORD/Ecoregions/cec_na/NA_CEC_Eco_Level3.zip

Writes assets/clay/canada/map/*.webp and data/canada-map.json. Needs numpy, scipy, pillow, shapely, pyproj, pyshp.
The land regions follow the seven physiographic regions of the Atlas of Canada, put together from ecoregions.
"""
import json, os, sys
import numpy as np
import shapefile
import shapely
from PIL import Image, ImageDraw
from pyproj import Transformer
from scipy import ndimage as nd
from shapely.geometry import box, shape
from shapely.ops import unary_union

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
OUT = os.path.join(ROOT, 'assets/clay/canada/map')

# the projection Statistics Canada uses for maps of the whole country
LCC = '+proj=lcc +lat_1=49 +lat_2=77 +lat_0=63.390675 +lon_0=-91.8666666666667 +x_0=6200000 +y_0=3000000 +datum=NAD83'
to_map = Transformer.from_crs('EPSG:4326', LCC, always_xy=True).transform
from_cec = Transformer.from_crs('+proj=laea +lat_0=45 +lon_0=-100 +R=6370997', LCC, always_xy=True).transform

# the frame of the whole map, in projected metres; the map is 1000 units wide
X0, Y0, X1, Y1 = 3430000, 480000, 9230000, 5470000
def transform(change, g):
    return shapely.transform(g, change, interleaved=False)


UNIT = (X1 - X0) / 1000
HEIGHT = (Y1 - Y0) / UNIT

PLACES = {
    'BC': ('BC', '#7fd3a4'), 'AB': ('AB', '#ffb073'), 'SK': ('SK', '#ff9184'), 'MB': ('MB', '#bda3f2'),
    'ON': ('ON', '#ffd75c'), 'QC': ('QC', '#8ce0c8'), 'NB': ('NB', '#ff9184'), 'NS': ('NS', '#bda3f2'),
    'PE': ('PE', '#ffd75c'), 'NL': ('NL', '#ff9fbb'), 'YT': ('YT', '#ffd75c'), 'NT': ('NT', '#ff9fbb'),
    'NU': ('NU', '#b9dc78')}
CITIES = {  # longitude, latitude
    'BC': [('Victoria', -123.366, 48.428), ('Vancouver', -123.116, 49.250), ('Prince George', -122.750, 53.917)],
    'AB': [('Edmonton', -113.494, 53.544), ('Calgary', -114.071, 51.045), ('Fort McMurray', -111.380, 56.727)],
    'SK': [('Regina', -104.618, 50.445), ('Saskatoon', -106.670, 52.133), ('Prince Albert', -105.753, 53.203)],
    'MB': [('Winnipeg', -97.138, 49.895), ('Brandon', -99.950, 49.848), ('Churchill', -94.165, 58.768)],
    'ON': [('Toronto', -79.383, 43.653), ('Ottawa', -75.697, 45.421), ('Thunder Bay', -89.247, 48.382)],
    'QC': [('Québec City', -71.208, 46.813), ('Montréal', -73.567, 45.502), ('Kuujjuaq', -68.418, 58.106)],
    'NB': [('Fredericton', -66.643, 45.964), ('Moncton', -64.778, 46.088), ('Saint John', -66.063, 45.273)],
    'NS': [('Halifax', -63.575, 44.649), ('Sydney', -60.194, 46.137), ('Yarmouth', -66.117, 43.837)],
    'PE': [('Charlottetown', -63.127, 46.238), ('Summerside', -63.790, 46.395), ('Souris', -62.251, 46.355)],
    'NL': [('St. John’s', -52.713, 47.562), ('Corner Brook', -57.952, 48.949), ('Happy Valley-Goose Bay', -60.326, 53.302)],
    'YT': [('Whitehorse', -135.057, 60.721), ('Dawson City', -139.432, 64.060), ('Watson Lake', -128.709, 60.063)],
    'NT': [('Yellowknife', -114.372, 62.454), ('Inuvik', -133.723, 68.361), ('Hay River', -115.799, 60.816)],
    'NU': [('Iqaluit', -68.517, 63.747), ('Rankin Inlet', -92.085, 62.809), ('Cambridge Bay', -105.060, 69.117)]}
REGIONS = {'cordillera': '#7fd3a4', 'plains': '#ffd75c', 'shield': '#ff9fbb', 'hudson': '#bda3f2',
           'lowlands': '#ff9184', 'appalachian': '#ffb073', 'arctic': '#a9c4ff'}


UNGAVA = to_map(-80, 62.9)[0], to_map(-74, 62.75)[1]  # west and north edge of mainland Quebec


def region_of(code, centre):
    """The physiographic region an ecoregion lies in."""
    one, two = code.split('.')[0], '.'.join(code.split('.')[:2])
    if two in ('1.1', '2.1') and centre.x > UNGAVA[0] and centre.y < UNGAVA[1]: return 'shield'  # northern Quebec and Labrador
    if two in ('1.1', '2.1'): return 'arctic'                        # the Arctic islands
    if code == '2.4.1': return 'plains'
    if two == '2.4' or two in ('3.4', '5.1', '5.2'): return 'appalachian' if code == '5.1.4' else 'shield'
    if two == '3.3' or two == '5.4' or one == '9' or code == '6.2.6': return 'plains'
    if one == '4': return 'hudson'
    if code in ('8.1.8', '8.1.9') or two == '5.3': return 'appalachian'
    if one == '8': return 'lowlands'
    if one in ('6', '7', '10') or two in ('2.2', '2.3', '3.1', '3.2'): return 'cordillera'


def load():
    canada, others = {}, []
    frame = box(X0 - 4e5, Y0 - 4e5, X1 + 4e5, Y1 + 4e5)
    with open(os.path.join(SRC, 'ne_10m_admin_1_states_provinces_lakes.geojson')) as f:
        for item in json.load(f)['features']:
            p = item['properties']
            if p['admin'] == 'Canada':
                canada[p['iso_3166_2'][3:]] = transform(to_map, shape(item['geometry'])).buffer(0)
            elif p['admin'] in ('United States of America', 'Greenland', 'Saint Pierre and Miquelon'):
                g = shape(item['geometry'])
                if g.bounds[3] > 38 and g.bounds[0] < 0:
                    others.append(transform(to_map, g.simplify(.01)).buffer(0).intersection(frame))
    with open(os.path.join(SRC, 'ne_10m_lakes.geojson')) as f:
        lakes = [transform(to_map, shape(i['geometry'])).buffer(0) for i in json.load(f)['features']
                 if i['geometry'] and -141 < shape(i['geometry']).centroid.x < -52 and shape(i['geometry']).centroid.y > 41]
    water = unary_union([w for w in lakes if w.area > 2.2e9])
    canada = {k: v.difference(water) for k, v in canada.items()}
    return canada, unary_union(others).difference(water)


def polygons(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon']


def mask(g, x0, y1, scale, size):
    """1 where the shape is; scale is pixels per metre"""
    im = Image.new('L', size)
    d = ImageDraw.Draw(im)
    pts = lambda ring: [((x - x0) * scale, (y1 - y) * scale) for x, y in ring.coords]
    for p in sorted(polygons(g), key=lambda p: -p.area):
        if p.area * scale * scale < 1: continue
        d.polygon(pts(p.exterior), fill=255)
        for hole in p.interiors: d.polygon(pts(hole), fill=0)
    return np.asarray(im, np.float32) / 255


rng = np.random.default_rng(7)
NOISE = rng.standard_normal((2400, 2400)).astype(np.float32)
LUMPS = sum(a * (lambda n: n / n.std())(nd.gaussian_filter(NOISE, s, mode='wrap')) for s, a in ((5, .03), (22, .35), (60, .7)))


def clay(m, colour, bevel, soft=1.6, high=1.0):
    """A pressed-out sheet of modelling clay with the outline of m, as an RGBA picture"""
    m = nd.gaussian_filter(m, soft)
    alpha = np.clip((m - .42) * 5, 0, 1)
    inside = nd.distance_transform_edt(m > .45).astype(np.float32)
    t = np.clip(inside / bevel, 0, 1)
    h = np.sqrt(1 - (1 - t) ** 2) * bevel * .8 * high
    h = nd.gaussian_filter(h, max(1, bevel * .12))
    H, W = m.shape
    h = h + np.tile(LUMPS, (H // 2400 + 1, W // 2400 + 1))[:H, :W] * 1.5
    gy, gx = np.gradient(h)
    n = np.sqrt(gx * gx + gy * gy + 1)
    light = (gx * .42 + gy * .62 + .78) / n           # from the top left
    shine = np.clip((gx * .3 + gy * .5 + .93) / n / 1.09, 0, 1) ** 40
    base = np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
    shade = np.clip(light / .78, .45, 1.3)[..., None]
    plum = np.array([110, 60, 120], np.float32)       # shadows are plum, not grey
    rgb = np.where(shade < 1, base * shade + plum * (1 - shade) * .55, base + (255 - base) * (shade - 1) * 1.1)
    rgb += (shine * 26)[..., None]
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8), 'RGBA')


def path(g, x0, y1, unit, tolerance, smallest):
    out = []
    for p in polygons(g.simplify(tolerance * unit)):
        if p.area / unit / unit < smallest: continue
        out.append('M' + 'L'.join(f'{(x - x0) / unit:.1f} {(y1 - y) / unit:.1f}' for x, y in p.exterior.coords[:-1]) + 'Z')
    return ''.join(out)


def piece(g, name, colour, scale, bevel, pad, soft=1.6):
    """Render a shape by itself and return its place on the map as [x, y, w, h] in map units"""
    x0, y0, x1, y1 = g.bounds
    m = pad / scale
    x0, y0, x1, y1 = x0 - m, y0 - m, x1 + m, y1 + m
    size = (int((x1 - x0) * scale), int((y1 - y0) * scale))
    clay(mask(g, x0, y1, scale, size), colour, bevel, soft).save(os.path.join(OUT, name + '.webp'), quality=82, method=5)
    return [round(v, 2) for v in ((x0 - X0) / UNIT, (Y1 - y1) / UNIT, (x1 - x0) / UNIT, (y1 - y0) / UNIT)], (x0, y1, scale, size)


def main():
    os.makedirs(OUT, exist_ok=True)
    canada, others = load()
    data = {'width': 1000, 'height': round(HEIGHT, 1), 'places': {}, 'regions': {}}
    S = 2000 / (X1 - X0)                              # the whole map at 2000 pixels

    # the board: a clay sea with the neighbours' land in plain clay
    size = (2000, int(HEIGHT * 2))
    sea = clay(np.ones(size[::-1], np.float32), '#74bfe6', 1, 0, 0).convert('RGB')
    land = clay(mask(others, X0, Y1, S, size), '#eadfce', 9)
    sea.paste(land, (0, 0), land)
    sea.save(os.path.join(OUT, 'board.webp'), quality=76, method=5)

    for k, (_, colour) in PLACES.items():
        g = canada[k]
        smallest = 0 if k in ('PE', 'NS', 'NB') else 60e6
        g = unary_union([p for p in polygons(g) if p.area > smallest])
        spot, _ = piece(g, k.lower(), colour, S, 9, 6, 1.2)
        near = unary_union([p for p in polygons(g) if p.area > 45e6])   # without tiny islands far out at sea
        if k == 'NU':                                                        # nor its islands far south in James Bay
            near = unary_union([p for p in polygons(near) if p.centroid.y > to_map(-80, 61)[1]])
        zoom = 900 / max(near.bounds[2] - near.bounds[0], near.bounds[3] - near.bounds[1])
        _, (bx, by, sc, sz) = piece(near, k.lower() + '-big', colour, zoom, 15, 16)
        centre = max(polygons(g), key=lambda p: p.area).representative_point()
        cities = []
        for name, lon, lat in CITIES[k]:
            x, y = to_map(lon, lat)
            cities.append([name, round((x - bx) * sc / sz[0] * 100, 1), round((by - y) * sc / sz[1] * 100, 1)])
        data['places'][k] = {'at': spot, 'mid': [round((centre.x - X0) / UNIT, 1), round((Y1 - centre.y) / UNIT, 1)],
                             'big': list(sz), 'cities': cities, 'path': path(g, X0, Y1, UNIT, .8 if k not in ('PE', 'NS', 'NB') else .3, 1.2)}

    # land regions: every spot in Canada takes the region of the nearest ecoregion
    parts = {}
    reader = shapefile.Reader(os.path.join(SRC, 'cec/NA_CEC_Eco_Level3.shp'))
    all_land = unary_union(list(canada.values()))
    frame = box(*all_land.bounds)
    anticosti = to_map(-63.0, 49.5)
    for sr in reader.iterShapeRecords():
        if sr.record['NA_L1NAME'] == 'WATER': continue
        g = transform(from_cec, shape(sr.shape.__geo_interface__))
        if not g.envelope.intersects(frame): continue
        g = g.simplify(800).buffer(0)
        c = g.centroid
        r = region_of(sr.record['NA_L3CODE'], c)
        if abs(c.x - anticosti[0]) < 9e4 and abs(c.y - anticosti[1]) < 5e4 and g.area < 2e10: r = 'lowlands'
        if r: parts.setdefault(r, []).append(g)
    names = list(REGIONS)
    votes = np.stack([mask(unary_union(parts[r]), X0, Y1, S, size) for r in names])
    known = votes.max(0) > .5
    near = nd.distance_transform_edt(~known, return_distances=False, return_indices=True)
    owner = votes.argmax(0)[near[0], near[1]]
    ground = mask(all_land, X0, Y1, S, size)
    # smooth away specks: each spot goes to the region that is strongest around it
    smooth = np.stack([nd.gaussian_filter(((owner == i) & (ground > .4)).astype(np.float32), 8) for i in range(len(names))])
    owner = smooth.argmax(0)
    for i, r in enumerate(names):
        m = np.where(owner == i, ground, 0)
        ys, xs = np.where(m > .4)
        a, b, c, d = max(0, xs.min() - 6), max(0, ys.min() - 6), xs.max() + 7, ys.max() + 7
        clay(m[b:d, a:c], REGIONS[r], 9, 1.2).save(os.path.join(OUT, 'region-' + r + '.webp'), quality=82, method=5)
        data['regions'][r] = {'at': [round(float(v) / 2, 1) for v in (a, b, m[b:d, a:c].shape[1], m[b:d, a:c].shape[0])]}
    # which region is where, for taps: one letter for each 5 by 5 square of the map
    small, land_small = owner[5::10, 5::10], nd.maximum_filter(ground, 9)[5::10, 5::10]
    data['regionGrid'] = [''.join(str(o) if l > .3 else '.' for o, l in zip(a, b)) for a, b in zip(small, land_small)]
    data['regionOrder'] = names
    with open(os.path.join(ROOT, 'data/canada-map.json'), 'w') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))


main()
