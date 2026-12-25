"""Grey seamless tiles for src/assets/tex from CC0 photos of Poly Haven and ambientCG (npm aframe-enviropacks).
python tiles.py <package/asset> <src/assets/tex>"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
A, OUT = sys.argv[1:3]
#        file, cut (share of the photo), turned, wanted mean and spread, share of ambient shade
WANT = dict(
    wood=('Wood027_2K-JPG/Wood027_2K_Color.jpg', 1, True, 172, 21, None),
    stone=('rock_05_2k_jpg/rock_05_diff_2k.jpg', 1, False, 190, 30, 'rock_05_2k_jpg/rock_05_ao_2k.jpg'),
    soil=('forrest_ground_03_2k_jpg/forrest_ground_03_diff_2k.jpg', 1, False, 185, 24, 'forrest_ground_03_2k_jpg/forrest_ground_03_AO_2k.jpg'),
    metal=('Metal009_2K-JPG/Metal009_2K_Color.jpg', 1, True, 206, 11, None),
    moon=('sandstone_cracks_2k_jpg/sandstone_cracks_diff_2k.jpg', 1, False, 192, 24, 'sandstone_cracks_2k_jpg/sandstone_cracks_AO_2k.jpg'),
    bark=('bark_brown_02_2k_jpg/bark_brown_02_diff_2k.jpg', 1, False, 165, 38, None),
    planks=('brown_planks_04_2k_jpg/brown_planks_04_diff_2k.jpg', 1, True, 185, 30, None))
for name, (f, cut, turned, mean, spread, ao) in WANT.items():
    a = np.asarray(Image.open(f'{A}/{f}').convert('L').resize((1024, 1024), Image.LANCZOS)).astype(float)
    if ao: a = a * (np.asarray(Image.open(f'{A}/{ao}').convert('L').resize((1024, 1024), Image.LANCZOS)).astype(float) / 255) ** 1.4
    a = a - .85 * gaussian_filter(a, 110, mode='wrap')          # no large blotches: the tile repeats
    a = np.asarray(Image.fromarray(a.astype('f4')).resize((512, 512), Image.LANCZOS)); a = a.T if turned else a
    a = (a - a.mean()) / a.std(); a = np.clip(mean + spread * np.clip(a, -3.2, 2.6), 0, 255)
    Image.fromarray(np.repeat(a.astype('u1')[..., None], 3, 2)).save(f'{OUT}/{name}.webp', quality=66, method=6)
