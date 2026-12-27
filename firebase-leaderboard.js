import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, signInAnonymously, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getDatabase, ref, set, onValue, get } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js?v=20261227-readallfix2";

// New Year 2027 uses its own path. Existing Christmas scores at /scores remain untouched.
const SCORE_PATH = "new-year-2027/scores";

const configured = firebaseConfig.apiKey && !firebaseConfig.apiKey.includes("PASTE_") &&
  firebaseConfig.projectId && !firebaseConfig.projectId.includes("PASTE_") &&
  firebaseConfig.databaseURL && !firebaseConfig.databaseURL.includes("PASTE_") &&
  firebaseConfig.appId && !firebaseConfig.appId.includes("PASTE_");

const emitStatus = status => {
  window.newYearFirebaseStatus = status;
  document.dispatchEvent(new CustomEvent("newyear-db-status", { detail: { status } }));
};
const emitRows = rows => document.dispatchEvent(new CustomEvent("newyear-top10-update", { detail: { rows } }));

if (!configured) {
  emitStatus("not-configured");
  window.newYearLeaderboard = {
    isReady: () => false,
    submit: async () => { throw new Error("Firebase is not configured"); },
    newRound: async () => {}
  };
} else {
  try {
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getDatabase(app);

    // Give each browser visit a fresh anonymous UID; each UID can save one score.
    let authPromise = new Promise((resolve, reject) => {
      let unsubscribe = () => {};
      unsubscribe = onAuthStateChanged(auth, async existingUser => {
        unsubscribe();
        try {
          if (existingUser) await signOut(auth);
          const credential = await signInAnonymously(auth);
          resolve(credential.user);
        } catch (error) { reject(error); }
      }, reject);
    });
    authPromise.catch(error => {
      console.error("Firebase anonymous sign-in failed:", error);
      emitStatus("error");
    });

    const scoresRef = ref(db, SCORE_PATH);
    const rowsFromSnapshot = snapshot => {
      const rows = [];
      snapshot.forEach(child => {
        const record = child.val();
        if (record && Number.isFinite(Number(record.score)) && Number(record.score) >= 0) {
          rows.push(record);
        }
      });
      rows.sort((a, b) => Number(b.score) - Number(a.score) || Number(a.createdAt || 0) - Number(b.createdAt || 0));
      return rows.slice(0, 10);
    };
    // Read all New Year scores and sort locally. This avoids requiring an RTDB .indexOn query.
    onValue(scoresRef, snapshot => {
      emitRows(rowsFromSnapshot(snapshot));
      emitStatus("connected");
    }, error => {
      console.error("New Year leaderboard read failed:", error);
      emitStatus("error");
    });

    window.newYearLeaderboard = {
      isReady: () => !!auth.currentUser,
      submit: async (name, score) => {
        // Wait for Anonymous Authentication even when Save Score is clicked immediately.
        await authPromise;
        const user = auth.currentUser;
        if (!user) throw new Error("Anonymous user is not signed in");
        const safeScore = Math.max(0, Math.min(1000, Math.floor(Number(score) || 0)));
        const safeName = String(name || "Guest").replace(/[<>]/g, "").trim().slice(0, 18) || "Guest";
        const scoreRecord = {
          uid: user.uid,
          name: safeName,
          score: safeScore,
          createdAt: Date.now()
        };
        const playerRef = ref(db, `${SCORE_PATH}/${user.uid}`);
        await set(playerRef, scoreRecord);

        // Verify the exact record and refresh the top 10 before reporting success.
        const savedSnapshot = await get(playerRef);
        if (!savedSnapshot.exists()) throw new Error("Saved score could not be verified in Firebase");
        const savedRecord = savedSnapshot.val();
        if (savedRecord.uid !== user.uid || Number(savedRecord.score) !== safeScore) {
          throw new Error("Firebase returned a different score than the one submitted");
        }
        const topSnapshot = await get(scoresRef);
        emitRows(rowsFromSnapshot(topSnapshot));
        emitStatus("connected");
      },
      newRound: async () => {
        await authPromise;
        await signOut(auth);
        const credential = await signInAnonymously(auth);
        authPromise = Promise.resolve(credential.user);
      }
    };

    await authPromise;
    // The database listener above is the source of truth for connection status.
    // Do not mark the leaderboard connected just because authentication succeeded.
  } catch (error) {
    console.error("Firebase New Year initialization failed:", error);
    emitStatus("error");
    window.newYearLeaderboard = {
      isReady: () => false,
      submit: async () => { throw error; },
      newRound: async () => {}
    };
  }
}
