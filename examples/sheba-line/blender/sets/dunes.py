"""The desert between Sheba and Jerusalem: long dunes, a few rocks. Lights: sunset, night."""
import bpy, math, random
from lib import *

LIGHTS = {
    "sunset": dict(top="#3b3f7a", hor="#ffb27a", sun=(-0.9, 0.25, -0.18), col="#ffc08a", e=5.5,
                   sand=("#f0b56c", "#b0624e"), amb="#5a3850", rim="#fff0c0"),
    "night": dict(top="#0b1130", hor="#2c3a6e", sun=(-0.5, 0.6, -0.45), col="#9fb8ff", e=2.4,
                  sand=("#6f7fae", "#2c3258"), amb="#1a2040", rim="#c8d8ff"),
}


def build(light="sunset"):
    L = LIGHTS[light]
    sky(L["top"], L["hor"], 1.0, ambient=L["amb"], amb_strength=0.4)
    s = sun_to(L["sun"], L["e"], L["col"], 1.0)
    sand = toon("sand", L["sand"][0], L["sand"][1], steps=(0.38,), rim=L["rim"])
    rnd = random.Random(21)
    hills = []
    # long ridges running across the frame, built from chains of gaussians
    for row in range(7):
        y = 18 + row * 22
        h = 3.5 + row * 1.6
        x0 = rnd.uniform(-80, -40)
        for k in range(14):
            hills.append((x0 + k * 11 + rnd.uniform(-3, 3), y + math.sin(k * 0.7 + row) * 6, rnd.uniform(9, 14), h * rnd.uniform(0.7, 1.1)))
    ground(sand, size=700, noise=0.15, seed=5, sub=220, hills=hills)

    def hz(x, y):
        return sum(hh * math.exp(-((x - hx) ** 2 + (y - hy) ** 2) / (hr * hr)) for hx, hy, hr, hh in hills)

    def crest(x):  # the highest point of the first ridge at this x
        ys = [8 + k * 0.25 for k in range(100)]
        y = max(ys, key=lambda yy: hz(x, yy))
        return (x, y, None)
    rock = toon("rock", "#8a6a5a", "#4a3442", rim=L["rim"])
    scatter(lambda x, y, r: sphere((x, y, 0.1), r.uniform(0.3, 1.1), rock, 0.03, scale=(1.4, 1, 0.55), seg=10), 18,
            (-30, 30, -8, 14), seed=6)
    if light == "night":
        moon = glow("moon", "#f4f0e0", 6.0)
        sphere((-260, 520, 160), 14, moon, 0.0, seg=32)
    anchors = {f"crest{k}": crest(-24 + k * 4) for k in range(13)}
    anchors.update({"near_l": (-6.0, 2.0, None), "near_r": (6.0, 2.0, None)})
    return anchors
