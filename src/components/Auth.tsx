import React, { useState } from "react";
import { auth } from "../firebase";
import { Link, useNavigate } from "react-router-dom";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { z } from "zod";

const authSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const AuthForm = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
    general?: string;
  }>({});

  const getFriendlyErrorMessage = (code: string) => {
    switch (code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "Email atau password yang Anda masukkan salah.";
      case "auth/invalid-email":
        return "Format email tidak valid.";
      case "auth/email-already-in-use":
        return "Email sudah terdaftar. Silakan login.";
      case "auth/weak-password":
        return "Password terlalu lemah. Minimal 6 karakter.";
      case "auth/too-many-requests":
        return "Terlalu banyak percobaan login. Coba lagi nanti.";
      case "auth/network-request-failed":
        return "Koneksi jaringan bermasalah. Periksa koneksi internet Anda.";
      default:
        return "Terjadi kesalahan saat otentikasi. Silakan coba lagi.";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    const validationResult = authSchema.safeParse({ email, password });
    if (!validationResult.success) {
      const flatErrors = validationResult.error.flatten().fieldErrors;
      setErrors({
        email: flatErrors.email?.[0],
        password: flatErrors.password?.[0],
      });
      return;
    }

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        navigate("/app");
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        navigate("/app");
      }
    } catch (err: any) {
      console.error("Authentication error:", err);
      setErrors({ general: getFriendlyErrorMessage(err.code || "unknown") });
    }
  };

  const fieldClass = (hasError: boolean) =>
    `w-full h-11 px-3.5 rounded-md border ${
      hasError ? "border-red-500" : "border-gray-300 dark:border-neutral-600"
    } bg-gray-50 dark:bg-neutral-700/50 text-neutral-900 dark:text-neutral-100 placeholder-gray-400 dark:placeholder-neutral-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors`;
  const labelClass = "block mb-1.5 text-sm font-medium text-gray-700 dark:text-neutral-300";

  return (
    <div className="w-full max-w-md">
      <h1 className="text-3xl sm:text-4xl font-medium tracking-tight leading-tight text-gray-900 dark:text-white">
        {isLogin ? "Masuk ke akunmu" : "Buat akun baru"}
      </h1>
      <p className="mt-3 text-gray-600 dark:text-neutral-400">
        {isLogin ? "Lanjutkan belajar dari kata terakhirmu." : "Simpan kata, progres, dan levelmu."}
      </p>

      <div className="mt-8 p-5 sm:p-6 rounded-xl border border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 transition-colors">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="auth-email" className={labelClass}>
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              placeholder="contoh@email.com"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "auth-email-error" : undefined}
              className={fieldClass(!!errors.email)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: undefined, general: undefined }));
              }}
            />
            {errors.email && (
              <p id="auth-email-error" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="auth-password" className={labelClass}>
                Password
              </label>
              {isLogin && (
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Lupa password?
                </Link>
              )}
            </div>
            <input
              id="auth-password"
              type="password"
              required
              autoComplete={isLogin ? "current-password" : "new-password"}
              placeholder="Minimal 6 karakter"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "auth-password-error" : undefined}
              className={fieldClass(!!errors.password)}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors((prev) => ({ ...prev, password: undefined, general: undefined }));
              }}
            />
            {errors.password && (
              <p id="auth-password-error" className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.password}
              </p>
            )}
          </div>

          {errors.general && (
            <div
              role="alert"
              className="p-3 rounded-md border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-900/30 text-sm font-medium text-red-600 dark:text-red-400"
            >
              {errors.general}
            </div>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-md text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            {isLogin ? "Masuk" : "Buat Akun"}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-gray-600 dark:text-neutral-400">
        {isLogin ? "Belum punya akun?" : "Sudah punya akun?"}{" "}
        <button
          type="button"
          className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          onClick={() => {
            setIsLogin(!isLogin);
            setErrors({});
          }}
        >
          {isLogin ? "Daftar sekarang" : "Masuk di sini"}
        </button>
      </p>
    </div>
  );
};
