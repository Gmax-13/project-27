# Project 27

A personal yearly planner for Windows, with a little climber who goes higher every time you tick something off.

![The Today page at sunrise](docs/today.jpg)

| Night | Finances | Monthly recap video |
|---|---|---|
| ![Night mode](docs/night.jpg) | ![Finances](docs/finances.jpg) | ![A frame from a recap video](docs/recap.jpg) |

![The full medal, won by finishing every yearly goal](docs/medal.jpg)

## What's in it

- **Today:** everyday tasks and habits, top 3, to-dos, mood, energy, a daily quote, the day's Bible reading (upload your church's monthly planner, or get a random chapter), your GitHub contributions, and a password-locked diary
- **Calendar** (off until you turn it on in Settings): week and month views, repeating plans, drag to move, `.ics` import
- **Health:** calories and protein estimated from the meals you write down, targets, weight trend, a step goal that follows both, and a graph that lines it all up, plus water, sleep, workouts and groceries
- **Goals:** the big yearly goals, each worth a shard of a medal that only comes together when you finish them all, plus step trails, a mountain to climb, a life wheel and a bucket list
- **Finances:** savings jar, budget, bills, subscriptions, no-spend days and a wishlist
- **Work:** projects and tasks
- **Vision board, Year in dots, Monthly reset** and a **monthly recap video** you can save as an MP4
- Five landscapes that change with the time of day, and seven colour themes

## Run it

You need Windows and [Node.js](https://nodejs.org) 22 or later.

```
npm install
npx install-electron
npm start
```

`npm run installer` builds `release/Project-27-Setup.exe`. It isn't code-signed, so Windows shows an "unknown publisher" warning.

To fill in your name on the setup screen, put `VITE_MY_NAME=YourName` in a file called `.env.local` before building.

## Your data

Everything is saved on your PC in `%APPDATA%\Project 27`, with daily backups. There is no account and no sync. The diary is encrypted with your password (scrypt and AES-256-GCM) and can't be recovered if you forget it. Everything else is stored as plain JSON.

The app goes online for these things only:

| What | Where | What is sent |
|---|---|---|
| Bible chapter | [bible.helloao.org](https://bible.helloao.org) (World English Bible, Catholic edition) | The chapter wanted |
| Contributions | Your public GitHub profile page | The username you enter |
| Calorie estimates | Claude, through the same login, once you turn it on | The text of your meals and foods you corrected. Never your weight, height or age |
| Church planner reading | Claude, through the same login | The picture you upload |
| Recap video text | Claude, through the [Claude Code](https://claude.com/claude-code) login on your PC | The month's totals, your name and word, habit, goal and project names, and your Monthly reset notes. Money only if you tick it. Never the diary |

The recap video itself is drawn on your PC. Without Claude Code, the app can make it with standard wording.

## Tests

```
npm test            # logic
npm run test:app    # the real app, with throwaway data
npx vitest run --config vitest.live.ts   # the online services
```

## Credit

The look is inspired by the 2027 planner by [@gabstaketwo](https://gabstaketwo.com). The code and artwork here are new. Fonts: Fraunces, Manrope and Doto (SIL Open Font License).
