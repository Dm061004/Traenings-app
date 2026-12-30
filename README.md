# Min træningslog

Træningsapp på dansk til to profiler. Appen gemmer på telefonen og synkroniserer med en Supabase-database.

- `index.html`: appen
- `synk.js`: gemmer lokalt, sender og henter ændringer
- `sw.js`: gør, at appen kan åbnes uden net
- `konfiguration.js`: databasens adresse og offentlige nøgle
- `database/opsaetning.sql`: køres i Supabase under SQL Editor

Koder sættes i Supabase under SQL Editor (mindst 8 tegn), aldrig i en fil her:

    select app.saet_kode('danial', 'skriv din kode her');
    select app.saet_kode('hammar', 'skriv Hammars kode her');

Muskelfigurerne kommer fra body-highlighter (MIT, licens i `index.html`). Skrifttypen Outfit er under OFL (`font/OFL.txt`).
