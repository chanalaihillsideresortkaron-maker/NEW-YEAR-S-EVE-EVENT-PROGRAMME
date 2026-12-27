# Firebase Setup – Chanalai Hillside Resort New Year 2027 Gift Catch

This package uses the existing Firebase project and stores New Year scores separately from any old Christmas scores.

## Firebase identity and score location

- Firebase Project display name recommended: `Chanalai Hillside Resort – New Year 2027`
- Existing Firebase Project ID: `chanalai-christmas-game` (Firebase does not allow changing a provisioned Project ID)
- Existing Realtime Database URL remains: `https://chanalai-christmas-game-default-rtdb.asia-southeast1.firebasedatabase.app`
- New Year 2027 score node: `/new-year-2027/scores`
- Existing Christmas data at `/scores` is left in place and is not read or written by the New Year page.

The Database URL identifies the existing database. The path `/new-year-2027/scores` is the separate location inside that database where this game reads and writes scores. It is not necessary to create a second Firebase project just to separate the records.

## 1. Rename the Firebase project display name

1. Open https://console.firebase.google.com/project/chanalai-christmas-game/settings/general
2. In **Project settings → General**, find the **Project name** field at the top.
3. Edit it to `Chanalai Hillside Resort – New Year 2027` and save.
4. Do not delete the project or try to change the Project ID. The Project ID remains `chanalai-christmas-game`.

The Web App nickname is only an internal label in Firebase Console. It can be left as it is; it does not control where scores are stored. If the console offers an edit control for the nickname, it may be labelled `New Year 2027 Gift Catch`.

## 2. Keep the existing Web App configuration

The supplied `firebase-config.js` contains the existing project's config. Keep its `apiKey`, `authDomain`, `databaseURL`, `projectId`, `storageBucket`, `messagingSenderId`, and `appId` together as supplied. Do not replace individual values with made-up values.

To verify the config in Firebase Console, open Project settings → General → Your apps → select the Web App → SDK setup and configuration → Config.

## 3. Enable Anonymous Authentication

1. Open Firebase Console → Build → Authentication.
2. Select Sign-in method / Sign-in providers.
3. Enable **Anonymous** and save.

## 4. Publish the Realtime Database rules

1. Open Build → Realtime Database → Rules.
2. Replace the rules with the contents of `database.rules.json` in this package.
3. Click **Publish**.

The rules preserve the existing `/scores` node and add the same validation and UID-only write restrictions under `/new-year-2027/scores`.

## 5. Check Authorized Domains

In Authentication → Settings → Authorized domains, make sure the GitHub Pages host is listed, for example `YOUR-ACCOUNT.github.io` (host only; do not include a repository path).

## 6. Upload these files to the root of the GitHub Pages repository

- `index.html`
- `firebase-config.js`
- `firebase-leaderboard.js`
- `leaderboard.html`
- `database.rules.json` (also publish it in the Firebase Console as described above)
- `SETUP-FIREBASE.md`

Keep all files together in the same repository root. Commit and push the changes.

## 7. Test score saving

1. Open the GitHub Pages `index.html` URL.
2. Play until the game ends.
3. Enter a test nickname and press **Save Score**.
4. In Firebase Console → Realtime Database → Data, verify that a record appears under:

   `new-year-2027 → scores → <anonymous UID>`

5. Open `leaderboard.html` on a second device or TV. The New Year Top 10 should update from the same `/new-year-2027/scores` node.

## Included files

This package contains the New Year 2027 game page, Firebase config, New Year score integration, matching database rules, TV leaderboard page, and this setup guide.

## Notes

- This uses Anonymous Authentication; guests do not need to create accounts.
- Each anonymous UID can submit one record. The browser game requests a fresh anonymous UID when a new round starts.
- Public read access is enabled for the leaderboard. Writes require a signed-in user writing only their own UID, with field validation and a 0–1000 score limit.
- Because the score is calculated in the browser, this is suitable for a fun event leaderboard, not a high-value prize contest without server-side score verification.


## Top 10 display behavior

- The game and TV screen always show 10 ranking positions.
- Only real player records show a name and score; unused positions show a dash.
- After Save Score, the integration verifies the saved UID and score by reading the exact Firebase record, then fetches the latest Top 10 query before reporting success.
- The live count (for example, `1/10`) indicates how many real scores are currently stored. Ten actual scores require ten successful submissions from unique anonymous player sessions.
