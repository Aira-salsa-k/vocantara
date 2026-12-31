import {
  arrayUnion,
  collection,
  doc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  type WriteBatch,
} from "firebase/firestore";
import { db } from "../firebase";

/**
 * One summary document per user: `userProgress/{uid}`.
 * Progress Kata = unique `words` + `legacyScore` (old practices that only stored a score).
 * Reading progress therefore costs 1 read instead of one read per practice ever saved.
 */
export const PROGRESS_COLLECTION = "userProgress";
const LEGACY_COLLECTION = "sentencePractices";

export interface UserProgressDoc {
  words?: string[];
  legacyScore?: number;
  migrated?: boolean;
}

export const progressRef = (uid: string) => doc(db, PROGRESS_COLLECTION, uid);

const normalize = (words: string[]) =>
  Array.from(new Set(words.map((w) => w.trim().toLowerCase()).filter(Boolean)));

/** Adds learned words to the summary inside an existing batch (no extra round-trip). */
export const addProgressWordsToBatch = (batch: WriteBatch, uid: string, words: string[]) => {
  const unique = normalize(words);
  if (unique.length === 0) return;
  batch.set(
    progressRef(uid),
    { words: arrayUnion(...unique), updatedAt: serverTimestamp() },
    { merge: true },
  );
};

/** Accounts being deleted: the migration must not write their summary back. */
const migrationPaused = new Set<string>();
export const pauseMigration = (uid: string) => void migrationPaused.add(uid);
export const resumeMigration = (uid: string) => void migrationPaused.delete(uid);

/**
 * One-time migration: builds the summary from the old `sentencePractices` history.
 * Idempotent (arrayUnion + deterministic legacyScore), so a rerun or two tabs racing is harmless.
 */
export const migrateLegacyProgress = async (uid: string) => {
  if (migrationPaused.has(uid)) return;
  const snap = await getDocs(query(collection(db, LEGACY_COLLECTION), where("userId", "==", uid)));
  const words: string[] = [];
  let legacyScore = 0;
  snap.forEach((d) => {
    const data = d.data();
    if (Array.isArray(data.matchedWords) && data.matchedWords.length > 0) {
      words.push(...data.matchedWords);
    } else if (typeof data.score === "number") {
      legacyScore += data.score;
    }
  });
  const unique = normalize(words);
  if (migrationPaused.has(uid)) return;
  await setDoc(
    progressRef(uid),
    {
      ...(unique.length > 0 ? { words: arrayUnion(...unique) } : {}),
      legacyScore,
      migrated: true,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};
