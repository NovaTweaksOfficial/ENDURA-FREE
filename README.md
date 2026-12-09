# ENDURA

AI-powered calorie and macro tracker that installs to your phone's home screen.

**Live:** https://novatweaksofficial.github.io/ENDURA-FREE/

## Features

- **Food Log**: a timeline of the day, with a week strip and macro bars
- **Add food**: Scan (barcode), Search (built-in foods + Open Food Facts), AI (snap a photo or describe a meal), Quick Add, Library
- **AI plate review**: per-item amounts, ingredient breakdown, plate vs day nutrition
- **Dashboard**: weekly nutrition, expenditure, weight trend, habits, body metrics
- **Strategy**: coaching goal setup, weekly macro program, weekly check-in
- **More**: account, themes (system / light / dark), data export/import, reminders
- Food logs sync across devices through Supabase

## Files

```
index.html            the whole app (built from src/)
manifest.json         home-screen app manifest
sw.js                 service worker for push reminders
endura-icon*.png/svg  app icons
endura-thumbnail.*    link-preview image
src/                  editable source; run `python3 build.py` inside src/ to rebuild index.html
supabase/functions/   the scan-food edge function (Gemini food analysis)
```

## Backend

Supabase project `bubcrqpdatpekpmxrqsx`: accounts, `user_docs` (synced food logs), `profiles`,
`stats`, push reminders, and the `scan-food` + `reminders` edge functions.
The Gemini API key is stored as the `GEMINI_API_KEY` edge function secret.

The previous ENDURA-FREE app is kept on the `old-endura-free-v1` branch.
