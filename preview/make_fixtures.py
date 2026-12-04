"""Faux contenu pour l'aperçu : affiches et images générées, films et séries inventés."""
import json, random, colorsys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
random.seed(7)
OUT = 'public/img'
os.makedirs(OUT, exist_ok=True)
try:
    BIG = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 40)
    MED = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
except Exception:
    BIG = MED = ImageFont.load_default()

GENRES = ['Drame', 'Comédie', 'Action', 'Science-Fiction', 'Thriller', 'Animation', 'Aventure', 'Crime', 'Romance', 'Horreur']
WORDS = ['Lumière', 'Nord', 'Orage', 'Rivage', 'Écho', 'Cendres', 'Horizon', 'Minuit', 'Vertige', 'Sillage', 'Comète', 'Archipel', 'Brume', 'Faille', 'Odyssée', 'Saphir', 'Rempart', 'Mirage']
def title(i):
    a, b = WORDS[i % len(WORDS)], WORDS[(i * 7 + 3) % len(WORDS)]
    return random.choice([f'{a}', f'Le {a}', f'{a} et {b}', f'Les {b}s', f'{a} {2 + i % 3}', f'La nuit du {a}'])

def art(path, w, h, hue, text, poster):
    img = Image.new('RGB', (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        r, g, b = colorsys.hsv_to_rgb((hue + t * 0.12) % 1, 0.65, 0.85 - t * 0.55)
        d.line([(0, y), (w, y)], fill=(int(r * 255), int(g * 255), int(b * 255)))
    for _ in range(6):
        x, y, s = random.randint(0, w), random.randint(0, h), random.randint(w // 8, w // 2)
        r, g, b = colorsys.hsv_to_rgb((hue + random.random() * 0.3) % 1, 0.5, 1)
        d.ellipse([x - s, y - s, x + s, y + s], fill=(int(r * 255), int(g * 255), int(b * 255)))
    img = img.filter(ImageFilter.GaussianBlur(w // 18))
    d = ImageDraw.Draw(img)
    # silhouette
    cx = w // 2 if poster else int(w * 0.68)
    d.ellipse([cx - w // 10, int(h * 0.30), cx + w // 10, int(h * 0.30) + w // 5], fill=(20, 20, 28))
    d.rounded_rectangle([cx - w // 6, int(h * 0.30) + w // 6, cx + w // 6, h], radius=w // 12, fill=(20, 20, 28))
    if poster:
        f = BIG if len(text) < 12 else MED
        tw = d.textlength(text.upper(), font=f)
        d.text(((w - tw) / 2, h * 0.08), text.upper(), font=f, fill=(255, 255, 255))
    img.save(path, quality=85)

movies, shows = [], []
now = 1764600000000
for i in range(40):
    hue = random.random()
    t = title(i)
    year = random.choice([2026, 2026, 2025, 2024, 2023, 2019, 2012, 2004, 1997, 1986, 1979, 1968])
    m = {
        'id': i + 1, 'title': t, 'year': year, 'rating': round(random.uniform(5.6, 8.9), 1),
        'runtime': random.randint(84, 168), 'genres': random.sample(GENRES, 2),
        'posterPath': f'/p{i+1}.jpg', 'backdropPath': f'/b{i+1}.jpg', 'logoPath': None,
        'video': {'height': random.choice([1080, 1080, 2160]), 'hdr': random.random() < 0.3},
        'addedAt': now - i * 86400000 * random.randint(1, 4),
        'progress': ({'position': 1800, 'duration': 6000, 'watched': False} if i in (2, 9) else {'position': 6000, 'duration': 6000, 'watched': True} if i in (4, 11, 17) else None),
        'overview': "Quand une tempête coupe l'île du reste du monde, une ancienne gardienne de phare doit affronter les secrets qu'elle croyait enterrés. Un récit haletant entre mer et brouillard.",
    }
    art(f'{OUT}/p{i+1}.jpg', 342, 513, hue, t, True)
    art(f'{OUT}/b{i+1}.jpg', 1280, 720, hue, t, False)
    movies.append(m)
for i in range(14):
    hue = random.random()
    t = title(i + 50)
    s = {
        'id': 100 + i, 'title': t, 'year': random.choice([2026, 2025, 2022, 2018, 2011]), 'rating': round(random.uniform(6.5, 9.0), 1),
        'genres': random.sample(GENRES, 2), 'posterPath': f'/sp{i}.jpg', 'backdropPath': f'/sb{i}.jpg', 'logoPath': None,
        'status': random.choice(['Ended', 'Returning Series']), 'episodeCount': 20, 'watchedCount': 3 if i in (1, 5) else 0,
        'startedCount': 3 if i in (1, 5) else 0, 'newEpisodes': 2 if i in (1,) else 0, 'addedAt': now - i * 86400000 * 3,
        'overview': "Dans une ville portuaire, quatre amis d'enfance se retrouvent pour enquêter sur la disparition d'un navire.",
    }
    art(f'{OUT}/sp{i}.jpg', 342, 513, hue, t, True)
    art(f'{OUT}/sb{i}.jpg', 1280, 720, hue, t, False)
    shows.append(s)
json.dump({'movies': movies, 'shows': shows}, open('fixtures.json', 'w'), ensure_ascii=False)
print(len(movies), len(shows))
