# Plans with Friends

A calendar for making plans with friends. Everyone who joins the same **room code** sees each other's saved events under **Friends' calendars**. Each teammate builds one card in the **Student workshop** that uses those friends' plans:

| Card (starter name) | What we're building | Feature ID | File |
| --- | --- | --- | --- |
| My event suggestion | **Who's going**: friends' plans first, "· 2 friends going" | `first-choice` | `src/features/first-choice.mjs` |
| My short visit | **We're all free**: hide events that clash with a friend's plan | `short-visit` | `src/features/short-visit.mjs` |
| My online plan | **Pick for a friend**: events like friends' picks that nobody saved yet, "· 1 friend might like this" | `online-plan` | `src/features/online-plan.mjs` |

The app uses no outside service and no keys. Everyone sees the same fictional **Classroom sample** events (the week of January 11, 2027), so two friends always see the same list.

## Run it on your laptop

Install Node.js 24, open this folder in Terminal, then run:

```sh
npm ci
npm test
npm start
```

`npm test` reports **24 passing tests and 0 failures** (more as you add your own). Open the address `npm start` prints, normally `http://127.0.0.1:3000`. If port 3000 is busy, stop the other server with **Ctrl+C** or run `PORT=3001 npm start`. Your laptop keeps its accounts in `.classroom/data.sqlite`. The live link keeps them in the team's database, so accounts made on your laptop don't exist there.

## Try it with a friend (two windows)

1. Open the app. Click **Create account**, pick a made-up nickname and a class-only password, and leave **Room code** empty. Click **Copy room code**.
2. In a second window (a private window works), click **Create account** with a different nickname and paste the same room code.
3. In one window, click **Add** on an event. Reload the other window: the event shows under **Friends' calendars** with your friend's nickname.
4. Open **Room settings and activity** to see what people in the room did. To test a shared value, change the room choice and click **Save room choice**. The other window shows it without reloading.

Use made-up nicknames only. People in your room can see your saved events. Nobody outside your room can.

## Build your card across the week

Work on your own branch and open one pull request per day. Follow the [workshop instructions](exercises/README.md). Check your progress with:

```sh
node exercises/check.mjs 1 first-choice
```

Use your own feature ID and the day number (1–3). The check reports the first unfinished step. Run `npm test` before asking a teammate to review.

Every event on a card comes with three friend counts (all 0 when you're alone in the room): `friendsSaved` (friends who saved this event), `friendsBusy` (friends who saved a different event at the same time) and `friendsSimilar` (friends who saved a different event that shares a topic word, such as robotics).

## Where the pieces live

| File | What it does |
| --- | --- |
| `public/index.html`, `public/track.mjs`, `public/track.css` | The page: Events, My calendar, Friends' calendars. |
| `public/student-feature.mjs`, `src/student-feature.mjs`, `src/features/` | The Student workshop and the three cards. |
| `src/track.mjs` | Saving events, and the friend counts each card gets. |
| `src/events.mjs`, `data/classroom-events.json` | The classroom sample events. |
| `src/bandit.mjs` | The built-in learning that Good fit / Poor fit use. |
| `src/service.mjs`, `src/storage.mjs` | Accounts, rooms, friends' calendars, saved data and room activity. |
| `server.mjs`, `api/classroom.mjs`, `vercel.json` | The local server and the hosted version. |

The hosted live link runs on Vercel with a Neon database (`DATABASE_URL`, kept only in Vercel). Your instructor runs it, so there is nothing to set up. See [how a save travels](docs/storage.md).
