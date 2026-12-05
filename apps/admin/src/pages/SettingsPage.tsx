import { useEffect, useState } from "react";
import { api } from "../api";
import type { Lang, translate } from "../i18n";

type Company = { name: string; legalName: string; defaultCurrency: string; language: Lang };

export function SettingsPage({ t, lang }: { t: ReturnType<typeof translate>; lang: Lang }) {
  const [form, setForm] = useState<Company>({ name: "AzLogistics", legalName: "AzLogistics MMC", defaultCurrency: "EUR", language: lang });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api<Company>("/api/admin/settings").then(setForm).catch(() => undefined);
  }, []);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const next = await api<Company>("/api/admin/settings", { method: "PUT", body: JSON.stringify(form) });
    setForm(next);
    setSaved(true);
  }

  return (
    <section>
      <div className="crumbs">{t.panel} · {t.settings} · {t.phase6}</div>
      <h2>{t.settings}</h2>
      <p className="muted">RBAC artıq API-dədir: admin, dispetçer, mühasib, sürücü. Şablon və sənəd dizaynı növbəti addımdır.</p>
      <form className="panel form" onSubmit={save}>
        <label>Brend<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Hüquqi ad<input value={form.legalName} onChange={(event) => setForm({ ...form, legalName: event.target.value })} /></label>
        <label>Valyuta<input value={form.defaultCurrency} onChange={(event) => setForm({ ...form, defaultCurrency: event.target.value })} /></label>
        <label>Dil
          <select value={form.language} onChange={(event) => setForm({ ...form, language: event.target.value as Lang })}>
            <option value="az">AZ</option>
            <option value="ru">RU</option>
          </select>
        </label>
        <button className="primary span-2" type="submit">{t.save}</button>
        {saved ? <p className="muted span-2">Saxlanıldı</p> : null}
      </form>
    </section>
  );
}
