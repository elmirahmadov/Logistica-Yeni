import { useState } from "react";
import { api, type SessionUser } from "../api";
import type { translate } from "../i18n";

export function LoginPage({
  t,
  onSuccess,
}: {
  t: ReturnType<typeof translate>;
  onSuccess: (session: { token: string; user: SessionUser }) => void;
}) {
  const [login, setLogin] = useState("admin@azlogistics.local");
  const [password, setPassword] = useState("Admin1234!");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const session = await api<{ token: string; user: SessionUser }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ login, password }),
      });
      onSuccess(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Giriş alınmadı");
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="brand">
          <div className="brand-mark">🚚</div>
          <div>
            <strong>AzLogistics</strong>
            <div><small>ERP</small></div>
          </div>
        </div>
        <p className="eyebrow">Admin</p>
        <h1>{t.login}</h1>
        <p className="muted">{t.panel}</p>
        <div className="stack">
          <label>
            {t.email}
            <input value={login} onChange={(event) => setLogin(event.target.value)} />
          </label>
          <label>
            {t.password}
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button className="primary" type="submit">{t.login}</button>
        </div>
      </form>
    </main>
  );
}
