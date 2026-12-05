import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import type { SessionUser } from "./api";
import type { Lang } from "./i18n";

type Copy = ReturnType<typeof import("./i18n").translate>;

const links = [
  { to: "/", key: "inbox", badge: "active" },
  { to: "/loads", key: "loads", badge: "active" },
  { to: "/orders", key: "orders", badge: "active" },
  { to: "/customers", key: "customers", badge: "active" },
  { to: "/carriers", key: "carriers", badge: "phase5" },
  { to: "/finance", key: "finance", badge: "phase4" },
  { to: "/trips", key: "trips", badge: "driver" },
  { to: "/settings", key: "settings", badge: "phase6" },
] as const;

export function Shell({
  t,
  lang,
  setLang,
  user,
  onLogout,
  children,
}: {
  t: Copy;
  lang: Lang;
  setLang: (lang: Lang) => void;
  user: SessionUser;
  onLogout: () => void;
  children: ReactNode;
}) {
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">🚚</div>
          <div>
            <strong>AzLogistics</strong>
            <div><small>ERP</small></div>
            <small>{t.panel}</small>
          </div>
        </div>
        <nav className="nav">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.to === "/"}>
              <span>{t[link.key]}</span>
              <span className="badge">{t[link.badge]}</span>
            </NavLink>
          ))}
        </nav>
        <button className="logout" onClick={onLogout}>
          {user.name} · {t.logout}
        </button>
      </aside>
      <main className="content">
        <div className="lang" style={{ justifyContent: "flex-end", marginBottom: 12 }}>
          <button className={lang === "az" ? "active" : ""} onClick={() => setLang("az")}>AZ</button>
          <button className={lang === "ru" ? "active" : ""} onClick={() => setLang("ru")}>RU</button>
        </div>
        {children}
      </main>
    </div>
  );
}
