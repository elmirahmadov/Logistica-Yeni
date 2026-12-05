import { useEffect, useState } from "react";
import { api } from "../api";
import type { Lang, translate } from "../i18n";

type Bucket = { type: string; labelAz: string; labelRu: string; count: number };
type Overview = { totalNew: number; buckets: Bucket[] };
type Item = Record<string, unknown> & { id: string };

export function InboxPage({ t, lang }: { t: ReturnType<typeof translate>; lang: Lang }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [type, setType] = useState("MESSAGE");
  const [items, setItems] = useState<Item[]>([]);

  async function load(nextType = type) {
    const [nextOverview, nextItems] = await Promise.all([
      api<Overview>("/api/admin/inbox/overview"),
      api<Item[]>(`/api/admin/inbox?type=${nextType}`),
    ]);
    setOverview(nextOverview);
    setItems(nextItems);
  }

  useEffect(() => {
    void load();
  }, []);

  async function choose(nextType: string) {
    setType(nextType);
    await load(nextType);
  }

  async function act(path: string) {
    await api(path, { method: "POST", body: JSON.stringify({ adminNote: "Panel", status: "replied" }) });
    await load();
  }

  return (
    <section>
      <div className="topbar">
        <div>
          <div className="crumbs">{t.panel} · {t.inbox}</div>
          <h2>{t.inboxTitle}</h2>
          <p className="muted">{t.inboxLead}</p>
        </div>
        <div className="count-pill">{overview?.totalNew ?? 0}<small>{t.newBadge}</small></div>
      </div>
      <button className="ghost" onClick={() => void load()}>{t.refresh}</button>
      <div className="grid" style={{ marginTop: 16 }}>
        {overview?.buckets.map((bucket) => (
          <button key={bucket.type} className={type === bucket.type ? "card active" : "card"} onClick={() => void choose(bucket.type)}>
            <strong>{bucket.count}</strong>
            {lang === "ru" ? bucket.labelRu : bucket.labelAz}
          </button>
        ))}
      </div>
      <div className="stack">
        {items.map((item) => (
          <article className="panel row" key={item.id}>
            <div>
              <strong>{String(item.driverName ?? (item.driver as { firstName?: string } | undefined)?.firstName ?? item.type ?? item.fieldTitle ?? "Tələb")}</strong>
              <div className="muted">{String(item.message ?? item.newValue ?? item.fieldTitle ?? item.status ?? "")}</div>
            </div>
            <div className="actions">
              {type === "MESSAGE" ? <button className="primary" onClick={() => void act(`/api/admin/inbox/messages/${item.id}/resolve`)}>{t.approve}</button> : null}
              {type === "LOAD_INQUIRY" ? <button className="primary" onClick={() => void act(`/api/admin/inbox/inquiries/${item.id}/status`)}>{t.approve}</button> : null}
              {type === "REGISTRATION" || type === "PROFILE_CHANGE" ? (
                <>
                  <button className="primary" onClick={() => void act(`/api/admin/inbox/requests/${item.id}/approve`)}>{t.approve}</button>
                  <button className="danger" onClick={() => void act(`/api/admin/inbox/requests/${item.id}/reject`)}>{t.reject}</button>
                </>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
