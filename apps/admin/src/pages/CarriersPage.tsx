import { useEffect, useState } from "react";
import { api } from "../api";
import type { translate } from "../i18n";

type Carrier = {
  id: string;
  name: string;
  taxId: string;
  country: string;
  phone: string;
  isVerified: boolean;
  _count?: { drivers: number; orders: number };
};

export function CarriersPage({ t }: { t: ReturnType<typeof translate> }) {
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [form, setForm] = useState({ name: "", taxId: "", contactPerson: "", phone: "", country: "Azərbaycan" });

  async function load() {
    setCarriers(await api<Carrier[]>("/api/admin/carriers"));
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/admin/carriers", { method: "POST", body: JSON.stringify(form) });
    setForm({ name: "", taxId: "", contactPerson: "", phone: "", country: "Azərbaycan" });
    await load();
  }

  return (
    <section>
      <div className="crumbs">{t.panel} · {t.carriers} · {t.phase5}</div>
      <h2>{t.carriers}</h2>
      <p className="muted">Xəritə və GPS izləmə növbəti fazadadır. Şirkət kartı və sürücü sayı işləyir.</p>
      <form className="panel form" onSubmit={create}>
        <label>Şirkət<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
        <label>VÖEN<input value={form.taxId} onChange={(event) => setForm({ ...form, taxId: event.target.value })} required /></label>
        <label>Əlaqə<input value={form.contactPerson} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} required /></label>
        <label>Telefon<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></label>
        <button className="primary span-2" type="submit">{t.create}</button>
      </form>
      <table style={{ marginTop: 16 }}>
        <thead><tr><th>Daşıyıcı</th><th>Ölkə</th><th>Telefon</th><th>Sürücü</th><th>Status</th></tr></thead>
        <tbody>
          {carriers.map((carrier) => (
            <tr key={carrier.id}>
              <td>{carrier.name}<div className="muted">{carrier.taxId}</div></td>
              <td>{carrier.country}</td>
              <td>{carrier.phone}</td>
              <td>{carrier._count?.drivers ?? 0}</td>
              <td>{carrier.isVerified ? "Təsdiqli" : "Gözləyir"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
