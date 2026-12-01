"""Produce original, tileable sRGB color and linear tangent-space normal maps."""
import math
import struct
import zlib
from functools import lru_cache

SIZE = 128
SURFACES = {
    "oak": ((132, 96, 64), .87, 0, "grain"),
    "timber": ((78, 51, 35), .89, 0, "grain"),
    "paint_red": ((146, 66, 51), .84, 0, "paint"),
    "paint_sage": ((102, 119, 100), .85, 0, "paint"),
    "paint_cream": ((193, 167, 121), .88, 0, "paint"),
    "roof": ((103, 69, 52), .91, 0, "grain"),
    "rusted_iron": ((84, 70, 58), .71, .63, "stone"),
    "copper": ((153, 107, 69), .62, .67, "stone"),
    "sandstone": ((146, 125, 95), .94, 0, "stone"),
    "brick": ((143, 89, 67), .91, 0, "stone"),
    "bark": ((96, 74, 54), .94, 0, "grain"),
    "straw": ((168, 143, 70), .93, 0, "grain"),
    "cloth": ((137, 73, 52), .96, 0, "cloth"),
    "glass": ((54, 75, 81), .34, .13, "plain"),
    "leaf": ((154, 168, 85), .86, 0, "leaf"),
}


def png(path, rows, alpha=False):
    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))
    width = len(rows[0]) // (4 if alpha else 3)
    header = struct.pack(">IIBBBBB", width, len(rows), 8, 6 if alpha else 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                     + chunk(b"IDAT", zlib.compress(b"".join(b"\x00" + row for row in rows), 9)) + chunk(b"IEND", b""))


def byte(value):
    return max(0, min(255, round(value)))


@lru_cache(maxsize=3)
def field(style, size):
    result = []
    for y in range(size):
        for x in range(size):
            u, v = x / size * math.tau, y / size * math.tau
            grit = math.sin(u * 67 + v * 59) * math.sin(u * 31 - v * 49)
            if style in ("grain", "paint"):
                wave = v + .035 * math.sin(u) + .012 * math.sin(u * 3 - v * 7)
                structure = .55 * math.sin(wave * 37) + .30 * math.sin(wave * 13) + .13 * math.sin(wave * 71)
                if style == "paint":
                    structure *= .38 + .54 * abs(math.sin(v * 5 + math.cos(u * 2.0)))
            elif style == "cloth":
                structure = .29 * math.sin(u * 69) * math.sin(v * 66)
            elif style == "stone":
                structure = .31 * math.sin(u * 11 + math.cos(v * 9)) * math.sin(v * 14 - math.cos(u * 4))
            else:
                structure = 0
            result.append(structure + (.07 if style == "plain" else .16) * grit)
    return result


def maps(name, folder):
    rgb, _, _, style = SURFACES[name]
    color = folder / (name + ".png")
    normal = folder / (name + "_normal.png")
    if color.exists() and normal.exists():
        return color, normal
    size = 96 if style == "leaf" else SIZE
    if style == "leaf":
        rows = []
        # Leaves have asymmetric ellipses and a painted vein on a cutout card.
        for y in range(size):
            row = bytearray()
            for x in range(size):
                u, v = x / size, y / size
                edge = ((u - .48 + .10 * (v - .5)) / .43) ** 2 + ((v - .5) / .49) ** 2 + .035 * math.sin(v*310)
                value = .82 + .15 * math.sin(v * 3.1) + .09 * math.exp(-abs(u-.50)*48)
                row.extend([*(byte(c * value) for c in rgb), 255 if edge < 1 else 0])
            rows.append(bytes(row))
        png(color, rows, True)
    elif style != "leaf":
        heights = field(style, size)
        rows = [bytes(byte(value * (1 + heights[y*size+x] * .29)) for x in range(size) for value in rgb) for y in range(size)]
        png(color, rows)
    heights = field(style, size)
    strength = .8 if style in ("grain", "paint") else .38
    normal_rows = []
    for y in range(size):
        row = []
        for x in range(size):
            dx = (heights[y*size+(x+1)%size] - heights[y*size+(x-1)%size]) * strength
            dy = (heights[((y-1)%size)*size+x] - heights[((y+1)%size)*size+x]) * strength
            v = math.sqrt(1 + dx*dx + dy*dy)
            row.extend((byte(127.5 - 127.5*dx/v), byte(127.5 - 127.5*dy/v), byte(127.5 + 127.5/v)))
        normal_rows.append(bytes(row))
    png(normal, normal_rows)
    return color, normal
