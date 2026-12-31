import {
  EmailAuthProvider,
  deleteUser,
  reauthenticateWithCredential,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  getDocsFromServer,
  query,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebase";
import { pauseMigration, progressRef, resumeMigration } from "./progressService";

/** Every collection whose documents carry the owner's `userId`. Add new ones here. */
const USER_COLLECTIONS = ["vocabulary", "customVocabulary", "sentencePractices"];
/** Firestore allows at most 500 operations per batch. */
const MAX_BATCH_OPS = 450;

/**
 * Permanently deletes the user's data, then the account itself.
 * The password is checked first, so a wrong one deletes nothing. The account goes last because
 * the security rules only let a signed-in user delete their own data; if a step fails, it can be retried.
 */
export const deleteAccount = async (user: User, password: string) => {
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email ?? "", password));

  pauseMigration(user.uid);
  try {
    // Read everything from the server before deleting: offline, this fails with nothing deleted.
    const snaps = await Promise.all(
      USER_COLLECTIONS.map((name) =>
        getDocsFromServer(query(collection(db, name), where("userId", "==", user.uid))),
      ),
    );
    const refs = snaps.flatMap((snap) => snap.docs.map((d) => d.ref));
    for (let i = 0; i < refs.length; i += MAX_BATCH_OPS) {
      const batch = writeBatch(db);
      refs.slice(i, i + MAX_BATCH_OPS).forEach((ref) => batch.delete(ref));
      await batch.commit();
    }
    await deleteDoc(progressRef(user.uid));
    await deleteUser(user);
  } catch (error) {
    resumeMigration(user.uid);
    throw error;
  }
};
