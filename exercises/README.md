# Build your workshop card

Open **Student workshop** in the app (it's at the top, already open). Each teammate owns one card. The three cards keep separate saved choices and ratings, so all three can be merged.

| Feature ID | Starting card | The file you change |
| --- | --- | --- |
| `first-choice` | My event suggestion | `src/features/first-choice.mjs` |
| `online-plan` | My online plan | `src/features/online-plan.mjs` |
| `short-visit` | My short visit | `src/features/short-visit.mjs` |

Every event your card gets has three friend counts from your room, all 0 when you're alone: `friendsSaved`, `friendsBusy` and `friendsSimilar` (see the comment above `eligibleOptions` in your file). To see them change, use two windows in the same room and add an event in one of them.

## Monday · Make one change for your user

1. On your own branch, open your feature file. Give its title or question words your user would recognize.
2. Open the app, pick your card under **My card**, and click **Suggest for me**. Explain who would use this and give an example.
3. Run `node exercises/check.mjs 1 FEATURE`, replacing `FEATURE` with your ID (such as `first-choice`). Ask a teammate to review your pull request.

## Tuesday · Save your choice and share it with the room

The app sends the chosen event ID to `student.save`. Implement `saveChoice` to store it for this user. Empty (the **Pick a plan** option) means the user cleared it. Storage, the log under **Room settings and activity** and the automatic refresh are already built. The `activity` messages near the top of your file are what that log shows for your card. Keep them generic: never name the event.

1. Pick an event, click **Save my choice**, reload, then change it and clear it. Sign in with a second account (a private window works) and check that it has its own blank choice.
2. With two windows in the same room, save in one and watch **Room settings and activity** update by itself in the other. To test a shared value too, use **Save room choice**: your friend should see the new room choice appear without reloading. Your card's choice stays private.
3. Run `node exercises/check.mjs 2 FEATURE` (it includes Monday's check). Add one test that fails before your change and passes after it. Put it in its own file, `test/FEATURE.test.mjs` (such as `test/first-choice.test.mjs`), so the three of you never edit the same test file and your pull requests merge without conflicts.

## Wednesday · Make ratings change the next suggestion

Implement `recordVote` with the shared helper `observe(history, decisionId, arm, reward)` from `src/bandit.mjs`. Each suggestion has its own decision ID and a frozen `arm`. Your card keeps its ratings in `project.observations`. Good fit is +1 and Poor fit is -1. Then, in `scoreChoices`, pass those ratings to `rank` instead of the empty history.

- Click **Suggest for me**, then **Poor fit**, then **Suggest for me** again. It should suggest something else.
- Rating the same suggestion twice must count once. Run `node exercises/check.mjs 3 FEATURE`.
- `SAVED_CHOICE_BONUS` in your file is a scoring weight you own. Add a failing test for one improvement, make the change and rerun it.

The checker uses throwaway in-memory accounts and adds a few practice events from `exercises/practice-events.mjs` (40, 30, 120 and 180 minutes, online and in person), so a card that narrows its list still has choices. Your own test can use `withPracticeEvents` too. In the app, the classroom sample has six events of 60 and 90 minutes. For Thursday, bring your pull request, the live link, one repeatable test and what you found out.
