# Pictures

`scenes.py` builds and renders every picture in `src/assets/art` with Blender (Cycles). Nothing is downloaded from photo sites.

    uv venv -p 3.13 v && uv pip install -p v/bin/python bpy==5.2.6 pillow fonttools brotli

Next to the scripts it needs `f/latin.ttf`, `f/cyrillic.ttf`, `f/cyrillic-ext.ttf` (Rubik, weight 800, made from `@fontsource-variable/rubik`) and `n/world-atlas/package/land-110m.json` (npm `world-atlas`, for the globe), and an `out/` folder.
`python scenes.py draft geo` gives a quick look, `python scenes.py geo` the full picture. Then save it as an 800×600 WebP.
