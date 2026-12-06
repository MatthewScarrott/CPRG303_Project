# BoardBase

A board game companion app for CPRG 303 Mobile Development (Project Phase 3).
Browse a catalogue of board games, keep a shelf of the ones you own, record the
scores of each game you play, see statistics per game, and send feedback.

Built with Expo, React Native, Expo Router, TypeScript and Supabase.

## Team

- Matthew Scarrott: Supabase tables and Row Level Security, authentication, data functions
- Kevin Mathew Saji: tab layout and screens, design system, accessibility
- Hardy Ahuja: forms and validation, Sign In / Sign Up, camera, saved drafts

## Features

| Requirement | Where it is |
| --- | --- |
| Navigation | Tabs inside a root Stack (`src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`). Game Detail, Record Session, Score Detail, Feedback Detail and Profile open on top of the tabs with a back link. |
| Forms with validation | React Hook Form and Zod (`src/lib/schemas.ts`): Sign In, Sign Up, Feedback, Record Session and Profile name. Every message is our own and Submit stays disabled while a form is invalid. |
| Local persistence | Unfinished Record Session and Feedback forms are saved with AsyncStorage (`src/lib/drafts.ts`) and come back after the app is fully closed. |
| Authentication | Supabase Auth (`src/context/AuthContext.tsx`). The session is kept in AsyncStorage, signed-in screens are guarded with `Stack.Protected`, and a loading screen shows on launch. |
| Database and RLS | Supabase tables `games`, `shelf_games`, `sessions`, `feedback` and `profiles`. Row Level Security limits every user to their own rows; the app never filters by user id. |
| Device feature | The camera on Record Session (`src/components/CameraCapture.tsx`), with the permission flow from our Phase 2 plan, including refusal. |

## Running the app

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and
   publishable key. Never commit `.env.local`.

   ```
   EXPO_PUBLIC_SUPABASE_URL=
   EXPO_PUBLIC_SUPABASE_KEY=
   ```

3. Start Expo and open the app in Expo Go on a phone or an emulator:

   ```bash
   npx expo start -c
   ```

4. Check for TypeScript errors:

   ```bash
   npx tsc --noEmit
   ```

## Project structure

```
src/
  app/          Screens (Expo Router): (auth), (tabs) and the drill-down screens
  components/   Shared UI, form fields, the feedback and profile forms, the camera
  context/      AuthContext (useAuth) and BoardBaseContext (useBoardBase)
  lib/          Supabase client, data functions, Zod schemas, drafts, photos, helpers
  theme/        Colours, type and sizes from our Figma style guide
  types.ts      Shared TypeScript types
```
