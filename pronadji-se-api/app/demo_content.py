"""Primeri objava i parkova iz dizajna, za probu na tvom računaru. Dodaje ih app/seed_demo.py."""

from datetime import timedelta

from sqlalchemy import delete, func, select

from app.models import (
    City,
    Equipment,
    Park,
    ParkEquipment,
    ParkImage,
    ParkRating,
    Post,
    PostCategory,
    PostStatus,
    PostTag,
    ReviewStatus,
    Tag,
)
from app.services.posts import slugify

# Po ovome se zna šta je primer, pa se pri brisanju ne dira ništa drugo
SLUG = "primer-"
PARK_NOTE = "Primer podataka, nije proveren."

NO_INJURY = """\
Većina povreda u teretani ne nastaje zbog jednog lošeg pokreta, već zbog previše opterećenja za \
premalo vremena. Telo se prilagođava sporije nego što bismo želeli: mišići jačaju za nekoliko \
nedelja, ali tetivama i zglobovima treba i nekoliko meseci. Zato je strpljenje jedna od \
najvažnijih veština svakog vežbača.

## Zašto je progresija važna

Da bi napredovalo, telo mora da dobije nešto teži zadatak nego prošli put. To je princip \
progresivnog opterećenja. Ali ključna reč je „malo“: dodaj jedno ili dva ponavljanja, 2,5 kg na \
šipku ili jednu seriju više – i to tek kada prethodni trening izvedeš čistom tehnikom.

## Tri pravila za siguran napredak

1. **Povećavaj samo jednu stvar odjednom**
   Ili kilažu, ili broj ponavljanja, ili broj serija – nikada sve tri u istoj nedelji.
2. **Pravilo 10 %**
   Ukupno nedeljno opterećenje ne povećavaj više od oko 10 % u odnosu na prethodnu nedelju.
3. **Slušaj telo, ne ego**
   Oštar bol, škljocanje u zglobu ili gubitak tehnike znak su da staneš. Umor je u redu, bol nije.

> EGO OSTAVI NA ULAZNIM VRATIMA TERETANE.

> **Savet trenera**
>
> Vodi dnevnik treninga. Kada zapišeš kilažu, ponavljanja i osećaj posle svake serije, tačno \
vidiš kada si spreman za sledeći korak – i ne nagađaš.

![Kontrolisano spuštanje i stabilan trup važniji su od broja tegova na šipki.](/slike/objave/mrtvo-dizanje.webp)

## Zaključak

Napredak koji traje gradi se nedeljama, a ne na jednom treningu. Ako se držiš malih koraka, za \
nekoliko meseci dizaćeš više nego što misliš – i to bez pauza zbog povrede.
"""

SHORT_WORKOUT = """\
Najčešći razlog zbog kog preskačemo trening nije lenjost, već osećaj da nemamo dovoljno vremena. \
Dobra vest je da ti ne treba ni teretana ni sat vremena: dovoljno je 15 minuta, prostirka i malo \
slobodnog prostora pored kauča.

## Zašto je 15 minuta dovoljno

Kratak trening visokog intenziteta podiže puls, aktivira velike mišićne grupe i ubrzava \
cirkulaciju. Kada ga radiš redovno, četiri do pet puta nedeljno, rezultati se vide brže nego posle \
jednog dugog treninga koji odradiš „kad stigneš“.

## Tvoj trening od 15 minuta

1. **Zagrevanje – 3 minuta**
   Hodanje u mestu, kruženje ramenima i kukovima, lagani polučučnjevi.
2. **Glavni krug – 10 minuta**
   Čučnjevi, sklekovi, iskoraci i plank: 40 sekundi rada i 20 sekundi pauze. Ponovi krug dva i po \
puta.
3. **Hlađenje i istezanje – 2 minuta**
   Smiri disanje i istegni butine, leđa i ramena. Ne preskači ovaj deo.

> SVAKI VID AKTIVNOSTI SE RAČUNA.

> **Savet trenera**
>
> Postavi tajmer na telefonu i ostavi ga na vidnom mestu. Kada ne moraš da brojiš sekunde, lakše se \
fokusiraš na pravilno izvođenje i disanje.

![Za ceo trening dovoljna je prostirka i oko dva kvadratna metra slobodnog prostora.](/slike/objave/trbusnjaci.webp)

## Zaključak

Ne čekaj savršen dan ni savršene uslove. Odvoji 15 minuta danas, sutra ponovi – i za mesec dana \
videćeš koliko male navike mogu da promene tvoju formu i raspoloženje.
"""

OTHER = """\
{excerpt}

## Odakle da počneš

- Kreni lakše nego što misliš da treba.
- Prvo nauči pokret, pa tek onda povećavaj opterećenje.
- Zapiši šta si uradio/la, da sledeći put znaš odakle nastavljaš.

## Zaključak

Ovo je primer objave, sa kratkim tekstom, da vidiš kako blog izgleda kada ima sadržaja.
"""

# pre koliko dana, kategorija, tagovi, slika, istaknuto, naslov, kratak opis
POSTS = [
    (1, "teretana", ["Tehnika", "Početnici", "Oporavak"], "ledja", True, "Kako da napreduješ bez povrede", "Napredak u teretani ne meri se samo kilogramima na šipki. Pokazaćemo ti kako da postepeno povećavaš opterećenje, a da pri tome sačuvaš zglobove, leđa i motivaciju."),
    (2, "street-workout", ["Početnici"], "../street-benefiti", False, "Tvoj prvi zgib: plan za 4 nedelje", "Od visa na vratilu do prvog punog zgiba, korak po korak."),
    (2, "trcanje", ["Oprema"], "patike", False, "Kako da izabereš prve patike za trčanje", "Na šta da obratiš pažnju pre nego što kupiš prve patike za trčanje."),
    (3, "kod-kuce", ["Kratki treninzi", "Bez opreme"], "istezanje-kuca", False, "Trening od 15 minuta za ceo dan", "Nemaš vremena za dug trening? Ovaj kratak krug bez opreme budi celo telo, a možeš da ga uradiš u dnevnoj sobi, pre posla ili tokom pauze za ručak."),
    (5, "teretana", ["Tehnika"], "cucanj", False, "Čučanj bez bola u kolenima: 5 ključnih saveta", "Položaj stopala, dubina i tempo koji čuvaju kolena."),
    (5, "trcanje", ["Oprema"], "trcanje-zima", False, "Trčanje zimi: šta obući", "Slojevi, rukavice i vidljivost kada zahladni."),
    (6, "street-workout", ["Veštine"], "muscle-up", False, "Muscle-up: šta ti treba pre nego što probaš", "Koliko zgibova i propadanja treba da umeš pre prvog pokušaja."),
    (7, "kod-kuce", ["Bez opreme"], "sklek", True, "5 vežbi koje možeš da radiš pored kreveta", "Jutarnja rutina od pet vežbi – bez opreme i bez izgovora."),
    (9, "teretana", ["Ishrana"], "ishrana", False, "Šta jesti pre i posle treninga", "Jednostavni obroci koji ti daju energiju i pomažu oporavku."),
    (9, "street-workout", ["Snaga"], "sklek", False, "Kako da zaštitiš zglobove šaka", "Zagrevanje i položaj šaka za sklekove i stoj na rukama."),
    (9, "trcanje", ["Trke"], "polumaraton", False, "Pripreme za prvi polumaraton", "Kako da rasporediš treninge u poslednjih dvanaest nedelja."),
    (10, "kod-kuce", ["Sa rekvizitima"], "tegovi-kuca", False, "Kako da napraviš teg od flaše vode", "Flaša, pesak i traka: rekviziti koje već imaš kod kuće."),
    (12, "teretana", ["Oporavak"], "san", False, "Zašto je san najjači suplement", "Mišići jačaju dok spavaš, a ne dok treniraš."),
    (13, "street-workout", ["Početnici"], "../parkovi/limanski", True, "Trening u parku zimi", "Kako da nastaviš sa street workoutom i kada temperatura padne."),
    (13, "trcanje", ["Početnici"], "trcanje-par", False, "Kako da dišeš dok trčiš", "Ritam disanja koji ti pomaže da izdržiš duže."),
    (14, "kod-kuce", ["Mobilnost"], "mobilnost", False, "Jutarnja mobilnost za bolji dan", "Deset minuta za kukove, leđa i ramena."),
    (16, "teretana", ["Novosti"], "../moj-plan", False, "Pronađi se dobija novu sekciju za trenere", "Treneri sada imaju svoj panel, klijente i termine na jednom mestu."),
    (17, "street-workout", ["Snaga"], "../street-workout", False, "Najčešće greške kod propadanja", "Tri greške koje opterećuju ramena i kako da ih ispraviš."),
    (17, "trcanje", ["Oporavak"], "istezanje", False, "Istezanje posle trčanja", "Pet položaja za listove, zadnju ložu i kukove."),
    (18, "kod-kuce", ["Bez opreme"], "plank", False, "Plank izazov: 30 dana", "Od 20 sekundi do dva minuta, uz jedan dan odmora nedeljno."),
    (19, "teretana", ["Tehnika"], "mrtvo-dizanje", False, "Mrtvo dizanje: najčešće greške početnika", "Leđa, šipka i kukovi: šta da proveriš pre svake serije."),
    (21, "street-workout", ["Događaji"], "../parkovi/veliki-park", False, "Street workout okupljanje u Novom Sadu", "Kako izgleda jedno okupljanje i zašto vredi da dođeš."),
    (21, "trcanje", ["Trke"], "../maraton", False, "Kalendar trka u Srbiji", "Kako da izabereš trku koja odgovara tvojoj formi."),
    (22, "kod-kuce", ["Kratki treninzi"], "kutak", False, "Kako da se motivišeš kada si sam", "Male navike koje te drže kada nema trenera ni društva."),
    (23, "teretana", ["Oporavak"], "istezanje", False, "Istezanje posle treninga – koliko je dovoljno?", "Koliko dugo i koje mišiće da istegneš posle treninga."),
]  # fmt: skip
FULL_TEXT = {
    "Kako da napreduješ bez povrede": NO_INJURY,
    "Trening od 15 minuta za ceo dan": SHORT_WORKOUT,
}

# naziv, grad, adresa, širina, dužina, podloga, osvetljenje, sprave, slika, ocene, ko je poslao, opis
PARKS = [
    ("Limanski park – street workout zona", "Novi Sad", "Liman, kod Dunava", "45.2380", "19.8430", "Gumena", True, ["Vratilo", "Razboj", "Ripstol", "Monkey bars"], "limanski", (5, 5, 5, 5, 4), None, "Prostrana zona sa više visina vratila, razbojem i ripstolom. Vikendom živo – dođi ranije ujutru."),
    ("Ada Ciganlija – fitnes zona", "Beograd", "Ada Ciganlija, Čukarica", "44.7890", "20.4120", "Pesak", True, ["Vratilo", "Razboj", "Paralelke", "Klupa"], "ada", (5, 5, 4), "Nikola P.", "Sprave pored staze za trčanje, sa pogledom na jezero."),
    ("Park Ušće", "Beograd", "Novi Beograd, uz Savu", "44.8190", "20.4400", "Trava", False, ["Vratilo", "Razboj", "Klupa za trbušnjake"], "usce", (5, 4), None, "Otvoren prostor, dovoljno mesta i za veće društvo."),
    ("Tvrđava – sportski kutak", "Niš", "Centar, kod Nišave", "43.3255", "21.8950", "Gumena", True, ["Vratilo", "Razboj"], "../street-workout", (5, 4, 4), "Ana M.", "Mali kutak u hladu, dobar za jutarnji trening."),
    ("Veliki park", "Kragujevac", "Centar", "44.0060", "20.9040", "Gumena", True, ["Vratilo", "Ripstol", "Monkey bars"], "veliki-park", (5, 4, 4, 4), None, "Nove sprave i meka podloga."),
    ("Dudova šuma", "Subotica", "Severni deo grada", "46.0960", "19.6560", "Trava", False, ["Vratilo", "Razboj"], "../objave/muscle-up", (4,), "Marko J.", "Miran park, odličan za početnike."),
    ("Kej na Savi", "Šabac", "Šetalište uz Savu", "44.7570", "19.6860", "Gumena", True, ["Vratilo", "Razboj", "Paralelke"], "../street-benefiti", (4, 4, 4, 4, 4, 4, 4, 4, 4, 3), None, "Uz šetalište, pa trening lako spojiš sa trčanjem."),
    ("Gradski park", "Čačak", "Centar", "43.8910", "20.3480", "Trava", False, ["Vratilo"], None, (4, 4, 3, 4, 3), "Stefan R.", "Jedno vratilo i dosta prostora za vežbe na podu."),
]  # fmt: skip


def add_posts(db, author_ids: list[int]) -> str:
    categories = {c.slug: c.id for c in db.scalars(select(PostCategory))}
    if not categories:
        return "Prvo pokreni: python -m app.seed_content"
    tags = {t.name.lower(): t.id for t in db.scalars(select(Tag))}
    existing = set(db.scalars(select(Post.slug).where(Post.slug.startswith(SLUG))))
    added = 0
    for number, (ago, category, names, image, featured, title, excerpt) in enumerate(POSTS):
        slug = SLUG + slugify(title)
        if slug in existing:
            continue
        post = Post(
            category_id=categories[category],
            author_id=author_ids[number % len(author_ids)] if author_ids else None,
            title=title,
            slug=slug,
            excerpt=excerpt,
            body=FULL_TEXT.get(title) or OTHER.format(excerpt=excerpt),
            cover_url=_image("objave", image),
            is_featured=featured,
            status=PostStatus.published,
            published_at=func.now() - timedelta(days=ago, minutes=number),
        )
        db.add(post)
        db.flush()
        for name in names:
            if name.lower() not in tags:
                tag = Tag(name=name)
                db.add(tag)
                db.flush()
                tags[name.lower()] = tag.id
            db.add(PostTag(post_id=post.id, tag_id=tags[name.lower()]))
        added += 1
    db.commit()
    return f"Dodato objava: {added}. Blog je na adresi /blog."


def _image(folder: str, name: str) -> str:
    path = f"/slike/{folder}/{name}.webp"
    return path.replace(f"/{folder}/../", "/")


def add_parks(db) -> str:
    cities = {c.name: c.id for c in db.scalars(select(City))}
    equipment = {e.name: e.id for e in db.scalars(select(Equipment))}
    needed = {name for park in PARKS for name in park[7]}
    if not cities or needed - equipment.keys():
        return "Prvo pokreni: python -m app.seed i python -m app.seed_content"
    if db.scalar(select(Park.id).where(Park.description.endswith(PARK_NOTE)).limit(1)):
        return "Primeri parkova su već dodati."
    for name, city, address, lat, lng, surface, light, items, image, ratings, sender, text in PARKS:
        park = Park(
            city_id=cities[city], name=name, address=address, latitude=lat, longitude=lng,
            surface=surface, has_lighting=light, description=f"{text} {PARK_NOTE}",
            submitted_name=sender, status=ReviewStatus.approved,
        )  # fmt: skip
        db.add(park)
        db.flush()
        db.add_all(ParkEquipment(park_id=park.id, equipment_id=equipment[item]) for item in items)
        db.add_all(ParkRating(park_id=park.id, rating=rating) for rating in ratings)
        if image:
            db.add(ParkImage(park_id=park.id, image_url=_image("parkovi", image)))
    db.commit()
    return f"Dodato parkova: {len(PARKS)}. Mapa je na adresi /sportovi/street-workout/parkovi."


def remove_content(db) -> str:
    posts = db.execute(delete(Post).where(Post.slug.startswith(SLUG)))
    parks = db.execute(delete(Park).where(Park.description.endswith(PARK_NOTE)))
    db.commit()
    return f"Obrisano primera: objava {posts.rowcount}, parkova {parks.rowcount}."
