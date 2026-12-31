import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { User } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { deleteAccount } from "../services/accountService";

interface DeleteAccountDialogProps {
  user: User;
  onClose: () => void;
}

const errorMessage = (code?: string) => {
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
      return "Password salah. Akunmu belum dihapus.";
    case "auth/too-many-requests":
      return "Terlalu banyak percobaan. Coba lagi nanti.";
    case "auth/network-request-failed":
    case "unavailable":
      return "Koneksi bermasalah. Periksa internetmu, lalu coba lagi.";
    default:
      return "Akun belum berhasil dihapus sepenuhnya. Silakan coba lagi.";
  }
};

export const DeleteAccountDialog: React.FC<DeleteAccountDialogProps> = ({ user, onClose }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState<"idle" | "deleting" | "done">("idle");

  const close = () => {
    if (status === "deleting") return;
    // A full page load also drops the deleted user's words still held in memory.
    if (status === "done") window.location.assign("/");
    else onClose();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== "idle") return;
    setError("");
    setStatus("deleting");
    try {
      await deleteAccount(user, password);
      setStatus("done");
    } catch (err: any) {
      console.error("Delete account error:", err);
      setError(errorMessage(err?.code));
      setStatus("idle");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={close}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[95vh] overflow-y-auto p-5 sm:p-6 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800"
      >
        <h2 id="delete-account-title" className="text-xl font-semibold text-gray-900 dark:text-white">
          {status === "done" ? "Akun sudah dihapus" : "Hapus akun?"}
        </h2>

        {status === "done" ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-neutral-300">
              Akun dan semua datamu sudah dihapus. Terima kasih sudah belajar bersama Vocantara.
            </p>
            <button
              type="button"
              autoFocus
              onClick={close}
              className="mt-6 w-full h-11 rounded-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Selesai
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-neutral-300">
              Akun <strong className="break-all text-gray-800 dark:text-neutral-100">{user.email}</strong> akan dihapus
              permanen, termasuk vocabulary, Kata Saya, latihan kalimat, dan progres levelmu. Ini tidak bisa dibatalkan.
            </p>

            <label
              htmlFor="delete-account-password"
              className="block mt-5 mb-1.5 text-sm font-medium text-gray-700 dark:text-neutral-300"
            >
              Masukkan password untuk melanjutkan
            </label>
            <input
              id="delete-account-password"
              type="password"
              required
              autoFocus
              autoComplete="current-password"
              disabled={status === "deleting"}
              aria-invalid={!!error}
              aria-describedby={error ? "delete-account-error" : undefined}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              className={`w-full h-11 px-3.5 rounded-md border ${
                error ? "border-red-500" : "border-gray-300 dark:border-neutral-600"
              } bg-gray-50 dark:bg-neutral-700/50 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-indigo-500`}
            />
            {error && (
              <p id="delete-account-error" role="alert" className="mt-1.5 text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={close}
                disabled={status === "deleting"}
                className="h-11 rounded-md border border-gray-300 dark:border-neutral-600 text-sm font-semibold text-gray-700 dark:text-neutral-200 hover:bg-gray-50 dark:hover:bg-neutral-700 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={status === "deleting" || !password}
                className="h-11 inline-flex items-center justify-center gap-2 rounded-md text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
              >
                {status === "deleting" && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                {status === "deleting" ? "Menghapus..." : "Hapus akun"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
};
