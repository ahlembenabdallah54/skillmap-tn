# Images of the Skillverse

Mappy, the islands, the city and the planets are original 3D drawings made for this project. These scripts draw
them with [Blender](https://www.blender.org) from Python. The application does not need them: it uses the
finished images in `web/src/assets`.

| File | Draws |
|---|---|
| `kit.py` | Shared shapes, materials, lights and camera |
| `mappy.py`, `poses.py` | Mappy and his 8 poses |
| `world.py` | The islands, the city by day and by night, the planets |

To draw an image again, in a separate Python 3.11 environment (`bpy` is large, about 350 MB):

```powershell
pip install bpy==4.5.18
python web/art/poses.py welcome
python web/art/world.py data city-day planet-data
```

The images arrive in `web/art/out` as PNG. Convert them to WebP before you copy them to `web/src/assets`.
