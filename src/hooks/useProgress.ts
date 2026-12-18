import { useState, useEffect } from "react";
import { onSnapshot } from "firebase/firestore";
import {
  migrateLegacyProgress,
  progressRef,
  type UserProgressDoc,
} from "../services/progressService";

export const levelThresholds = [
  100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1500, 2000, 2500, 3000,
  3500, 4000, 4500, 5000, 5500, 6000, 6500, 7000, 7500, 8000, 8500, 9000,
  9500, 10000,
];

/** Users whose migration was already started in this session (avoid duplicate runs). */
const migrationStarted = new Set<string>();

const computeLevel = (wordCount: number) => {
  let level = 0;
  for (let i = 0; i < levelThresholds.length; i++) {
    if (wordCount >= levelThresholds[i]) level = i + 1;
    else break;
  }
  const prev = level === 0 ? 0 : levelThresholds[level - 1];
  const next = levelThresholds[level];
  const percent = next
    ? Math.min(100, Math.round(((wordCount - prev) / (next - prev)) * 100))
    : 100;
  return { level, percent };
};

export const useProgress = (user: any) => {
  const [progressWords, setProgressWords] = useState(0);
  const [progressLevel, setProgressLevel] = useState(0);
  const [progressPercent, setProgressPercent] = useState(0);

  useEffect(() => {
    if (!user) {
      setProgressWords(0);
      setProgressLevel(0);
      setProgressPercent(0);
      return;
    }

    // Listens to ONE summary document instead of every practice the user ever saved.
    const unsubscribe = onSnapshot(progressRef(user.uid), (snap) => {
      const data = (snap.data() ?? {}) as UserProgressDoc;

      if (!data.migrated && !migrationStarted.has(user.uid)) {
        migrationStarted.add(user.uid);
        migrateLegacyProgress(user.uid).catch((error) => {
          console.error("Progress migration failed:", error);
          migrationStarted.delete(user.uid); // retry on next mount
        });
      }

      const wordCount = (data.words?.length ?? 0) + (data.legacyScore ?? 0);
      const { level, percent } = computeLevel(wordCount);
      setProgressWords(wordCount);
      setProgressLevel(level);
      setProgressPercent(percent);
    });

    return () => unsubscribe();
  }, [user?.uid]);

  return {
    progressWords,
    progressLevel,
    progressPercent,
    levelThresholds,
  };
};
