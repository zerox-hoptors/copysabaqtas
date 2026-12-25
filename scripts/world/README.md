# Әлем картасының деректері

`src/world/map.ts`, `src/world/data.ts` және `src/assets/world/` осы жерден шығады. Қайта құру үшін бөлек жұмыс қалтасы керек:

- `dl/`: Natural Earth 10m (`iso.geojson` — ISO нұсқасы, `c10.geojson` — елдер), 50m көлдер (`lakes.geojson`); three-globe бумасындағы `earth-blue-marble.jpg`, `earth-topology.png`
- `npm/`: `world-countries` 5.1.0, `flag-icons` 7.10.0 (ашылған бумалар)
- `names.txt`: елдің қазақша аты, астанасы, қызық дерегі

```sh
python -I build.py <репозиторий>   # shapely, numpy, Pillow
node info.cjs <репозиторий>        # flags.png шығады, оны WebP-ке (сапасы 82) айналдырыңыз
```

Дереккөздер: Natural Earth (қоғамдық игілік), NASA Blue Marble (қоғамдық игілік), mledoze/countries (ODbL), flag-icons (MIT).
195 ел: БҰҰ-ға мүше 193 ел, Ватикан, Палестина. Шекара БҰҰ ұстанымына сай; даулы жерлер ойынға кірмейді.
