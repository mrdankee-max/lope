"use client";

import { useState } from "react";
import { Button as GlassButton } from "@/vendor/glisse";
import { api } from "@/lib/client";

export default function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, username, password }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не получилось войти");
      setBusy(false);
    }
  }

  return (
    <main className="auth scroll">
      <form className="auth-form" onSubmit={submit}>
        <div className="flex flex-col gap-4">
          <span className="wordmark text-[20px]">LOPE</span>
          <img className="auth-logo" src="/brand/logo.webp" width={112} height={112} alt="" />
          <h1>{mode === "login" ? "Вход в LOPE" : "Создайте аккаунт"}</h1>
          <p>Мессенджер для личных разговоров и заметок для себя</p>
        </div>

        <div className="auth-switch" role="tablist" data-glass="tabs">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => setMode("login")}
          >
            Вход
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => setMode("register")}
          >
            Регистрация
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {mode === "register" ? (
            <div className="field">
              <label htmlFor="name">Имя</label>
              <input
                id="name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={40}
                required
              />
            </div>
          ) : null}
          <div className="field">
            <label htmlFor="username">Имя пользователя</label>
            <input
              id="username"
              className="input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="password">Пароль</label>
            <input
              id="password"
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </div>
          {error ? <div className="error">{error}</div> : null}
        </div>

        <GlassButton className="btn block" variant="filled" type="submit" disabled={busy} loading={busy}>
          {mode === "login" ? "Войти" : "Создать аккаунт"}
        </GlassButton>
      </form>
    </main>
  );
}
