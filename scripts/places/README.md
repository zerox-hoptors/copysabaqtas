# Places on the maps

`kz.py` and `world.py` describe buildings and wonders of nature with the shapes and paints of `kit.py`; no outside pictures or models are used.
`build.py` paints one small picture per place, bakes soft shadows (Blender as a Python module, `pip install bpy numpy scipy pillow scikit-image fast-simplification`) and writes `src/assets/places/<id>.bin` and `.webp`, which `src/three/places.ts` reads.

    python build.py            # everything
    python build.py --show /tmp 61 FR   # two places, with pictures to look at

## Rooms

`inkz.py`, `inworld.py` and `infar.py` describe what is inside the buildings: `room.py` has walls, windows, doors and lamps, `props.py` the furniture and other things. `rooms.py` bakes the light and writes `src/assets/inside/<id>.bin`, `.webp` and `.json` (title, where one can walk, the things with their texts), which `src/three/inside.ts` reads.

    python rooms.py                      # everything, about a minute for each room
    python rooms.py --quick --show /tmp EG   # one room with rough light and three pictures

A room is shown for the place with the same id. The rooms are models for lessons, not exact copies.
