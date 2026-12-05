import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api, getToken, setToken, type SessionUser } from "./api";
import { translate, type Lang } from "./i18n";
import { Shell } from "./Shell";
import { LoginPage } from "./pages/LoginPage";
import { InboxPage } from "./pages/InboxPage";
import { LoadsPage } from "./pages/LoadsPage";
import { OrdersPage } from "./pages/OrdersPage";
import { CustomersPage } from "./pages/CustomersPage";
import { CarriersPage } from "./pages/CarriersPage";
import { FinancePage } from "./pages/FinancePage";
import { TripsPage } from "./pages/TripsPage";
import { SettingsPage } from "./pages/SettingsPage";

export function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang>((localStorage.getItem("logis_lang") as Lang) || "az");
  const t = translate(lang);

  useEffect(() => {
    localStorage.setItem("logis_lang", lang);
  }, [lang]);

  useEffect(() => {
    if (!getToken()) {
      setReady(true);
      return;
    }
    api<{ user: SessionUser }>("/api/auth/me")
      .then((result) => setUser(result.user))
      .catch(() => setToken(null))
      .finally(() => setReady(true));
  }, []);

  if (!ready) return null;
  if (!user) {
    return (
      <LoginPage
        t={t}
        onSuccess={(next) => {
          setToken(next.token);
          setUser(next.user);
        }}
      />
    );
  }

  return (
    <Shell t={t} lang={lang} setLang={setLang} user={user} onLogout={() => { setToken(null); setUser(null); }}>
      <Routes>
        <Route path="/" element={<InboxPage t={t} lang={lang} />} />
        <Route path="/loads" element={<LoadsPage t={t} />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/customers" element={<CustomersPage t={t} />} />
        <Route path="/carriers" element={<CarriersPage t={t} />} />
        <Route path="/finance" element={<FinancePage />} />
        <Route path="/trips" element={<TripsPage />} />
        <Route path="/settings" element={<SettingsPage t={t} lang={lang} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}
