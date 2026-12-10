# ENDURA

AI-powered calorie and macro tracker that installs to your phone's home screen.

Created by **Nova**.

**Live:** https://novatweaksofficial.github.io/ENDURA-FREE/

## Features

- **Home**: calorie ring, macros, daily AI coach tip, goal progress with a predicted finish date, water, quick weigh-in, plus a full dashboard: weekly nutrition (consumed/remaining), expenditure and weight trend, weigh-in and food-logging habits, scale weight and body fat, today's nutrition, steps, period tracking and a nutrition data manager (CSV/JSON export)
- **Steps & walks**: tap Steps, press Start, allow location and motion, and ENDURA tracks your steps, miles, time and route on a live map
- **ENDURA AI coach**: knows your data, reminds you to weigh in, and can change your calories, macros, goal and pace (you tap Apply); remembers things you tell it
- **Coach**: chat with an AI coach that sees your food log, targets and weight trend; your plan, weekly check-in, weight chart with goal line and projection
- **Friends**: add friends by username, XP leaderboard, see friends' progress (only what they choose to share)
- **Onboarding**: goal setup on first sign-in that builds calories, macros and a goal date
- **Food Log**: a timeline of the day, with a week strip and macro bars
- **Add food**: Scan (barcode), Search (built-in foods + Open Food Facts), AI (snap a photo or describe a meal), Quick Add, Library
- **AI plate review**: per-item amounts, ingredient breakdown, plate vs day nutrition
- **Profile**: account, plan, themes (system / light / dark), privacy, data export/import, reminders
- Food logs sync across devices through Supabase

## Files

```
index.html            the whole app (built from src/)
manifest.json         home-screen app manifest
sw.js                 service worker for push reminders
endura-icon*.png/svg  app icons
endura-thumbnail.*    link-preview image
src/                  editable source; run `python3 build.py` inside src/ to rebuild index.html
supabase/functions/   scan-food (Gemini food analysis) and coach (AI coach chat + daily tip)
tools/ai-eval.sql     accuracy test for the AI scanner against meals with known nutrition
```

## Backend

Supabase project `bubcrqpdatpekpmxrqsx`: accounts, `user_docs` (synced food logs), `profiles`,
`stats`, `friendships`, push reminders, and the `scan-food`, `coach` and `reminders` edge functions.
The Gemini API key is stored as the `GEMINI_API_KEY` edge function secret.

The previous ENDURA-FREE app is kept on the `old-endura-free-v1` branch.
