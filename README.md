# Min træningslog

Træningsapp på dansk til to profiler. Appen gemmer på telefonen og synkroniserer med en Supabase-database.

- `index.html`: appen
- `synk.js`: gemmer lokalt, sender og henter ændringer
- `loeb.js`, `loeb.css`: løb, gang og cykling med GPS
- `tegning.js`: tegninger af øvelserne. [Exercise data by RepDB (repdb.co)](https://repdb.co). Animationer © Gym visual, https://gymvisual.com/. Billederne ligger i databasen, ikke her
- `ekstra.js`: sikkerhedskopi og tændt skærm under træning
- `kort/`: Leaflet (BSD-2-Clause, `kort/LICENSE`). Kortet kommer fra OpenStreetMap
- `stempel.py`: køres efter hver ændring, så telefonerne opdager den nye version
- `sw.js`: gør, at appen kan åbnes uden net
- `konfiguration.js`: databasens adresse og offentlige nøgle
- `database/opsaetning.sql` og derefter `database/overland.sql`: køres i Supabase under SQL Editor
- `madfrem.js`: Mad, Fremskridt (kalorier, næringsstoffer, makroer, vægt, skridt) og motion på dagen
- Løb: en hjemmeside får ingen GPS på iPhone, når telefonen er låst. Lommeskærmen i `loeb.js` holder skærmen tændt, sort og låst for tryk. Huller i GPS'en gemmes i `gab` og tegnes stiplet
- `krop3d.js` og `krop/`: kroppen i 3D under Krop. Kropsmodellen er fra [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0), pakket som en normal krop og fire yderformer pr. køn
- `oev3d.js` og `oev/`: muskelkroppen under Muskler og øvelserne i 3D. Figurer, bevægelser og udstyr er fra [talktofit-3d-exercises](https://github.com/cihataykas/talktofit-3d-exercises) (MIT), maskinerne fra [gym3d](https://github.com/devteamdrew/gym3d) (MIT). `oev/afspil.js` er en tilrettet udgave af deres afspiller pakket med three.js (MIT); kilden ligger i `oev/kilde/`. Ved ændringer i `oev/` skal `VER` i `oev3d.js` op, og filer, der ændrer indhold, skal have nyt navn, for telefonerne gemmer dem
- `oevtekst.js`: rettelser til fejl og musklernes andel. Idéerne er fra [exercise-viewer](https://github.com/hrshihab/exercise-viewer) (MIT). Huskeregler, rettelser og udseendet af forkert/rigtigt er for en stor del oversat og tilpasset fra [BAD REP](https://badrep.pages.dev/) af Kern, med mundtlig tilladelse. Skriften `oev/anybody.woff2` er under SIL OFL (`oev/anybody-OFL.txt`)
- `mad.js`, `mad.css` og `skan/`: kalorier og protein med stregkodescanner. `skan/` er zxing-wasm 3.1.9 (MIT). Varer slås op i Open Food Facts (ODbL). Fedttyper, kolesterol, kalium, vitaminer og mineraler for almindelig mad er fra USDA FoodData Central, SR Legacy 2018 (public domain), omregnet til de danske varer; retter er blandet af deres råvarer
- `database/overland/index.ts`: Supabase Edge Function `overland` (uden JWT-tjek), som modtager ture fra appen Overland

Koder sættes i Supabase under SQL Editor (mindst 8 tegn), aldrig i en fil her:

    select app.saet_kode('danial', 'skriv din kode her');
    select app.saet_kode('hammar', 'skriv Hammars kode her');

Muskelfigurerne kommer fra body-highlighter (MIT, licens i `index.html`). Skrifttypen Outfit er under OFL (`font/OFL.txt`).

## iPhone-app

`iphone/` er en lille iPhone-app, der viser hjemmesiden og måler ruten med låst telefon. GitHub bygger den ved ændringer i mappen og lægger `Traening.ipa` under Releases. Ændringer i selve træningsappen kræver ikke en ny fil.
