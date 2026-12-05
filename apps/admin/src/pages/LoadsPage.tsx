import { useEffect, useState } from "react";
import { api } from "../api";
import type { translate } from "../i18n";

type Load = {
  id: string;
  referenceNumber: string;
  originCity: string;
  destCity: string;
  cargoName: string;
  cargoWeightTons: number;
  lifecycle: string;
  currency: string;
  targetPrice: number | null;
  customer?: { name: string } | null;
};

const empty = {
  originCity: "Bakı",
  originCountry: "Azərbaycan",
  destCity: "İstanbul",
  destCountry: "Türkiyə",
  cargoName: "",
  cargoWeightTons: 20,
  loadingDate: "2026-12-10",
  requiredTrailerType: "curtain",
  targetPrice: 1500,
  currency: "EUR",
};

export function LoadsPage({ t }: { t: ReturnType<typeof translate> }) {
  const [loads, setLoads] = useState<Load[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");

  async function load() {
    setLoads(await api<Load[]>("/api/admin/loads"));
  }

  useEffect(() => {
    void load().catch((err: Error) => setError(err.message));
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/admin/loads", { method: "POST", body: JSON.stringify(form) });
      setForm(empty);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Yaradıla bilmədi");
    }
  }

  return (
    <section>
      <div className="crumbs">{t.panel} · {t.loads}</div>
      <h2>{t.loads}</h2>
      <form className="panel form" onSubmit={create}>
        <label>Haradan<input value={form.originCity} onChange={(event) => setForm({ ...form, originCity: event.target.value })} /></label>
        <label>Ölkə<input value={form.originCountry} onChange={(event) => setForm({ ...form, originCountry: event.target.value })} /></label>
        <label>Hara<input value={form.destCity} onChange={(event) => setForm({ ...form, destCity: event.target.value })} /></label>
        <label>Ölkə<input value={form.destCountry} onChange={(event) => setForm({ ...form, destCountry: event.target.value })} /></label>
        <label>Yük<input value={form.cargoName} onChange={(event) => setForm({ ...form, cargoName: event.target.value })} required /></label>
        <label>Ton<input type="number" value={form.cargoWeightTons} onChange={(event) => setForm({ ...form, cargoWeightTons: Number(event.target.value) })} /></label>
        <label>Yükləmə<input value={form.loadingDate} onChange={(event) => setForm({ ...form, loadingDate: event.target.value })} /></label>
        <label>Qiymət<input type="number" value={form.targetPrice} onChange={(event) => setForm({ ...form, targetPrice: Number(event.target.value) })} /></label>
        <button className="primary span-2" type="submit">{t.create}</button>
        {error ? <p className="error span-2">{error}</p> : null}
      </form>
      <table style={{ marginTop: 16 }}>
        <thead>
          <tr><th>Ref</th><th>Marşrut</th><th>Yük</th><th>Status</th><th>Müştəri</th></tr>
        </thead>
        <tbody>
          {loads.map((load) => (
            <tr key={load.id}>
              <td>{load.referenceNumber}</td>
              <td>{load.originCity} → {load.destCity}</td>
              <td>{load.cargoName} · {load.cargoWeightTons} t</td>
              <td className="status">{load.lifecycle}</td>
              <td>{load.customer?.name ?? "—"} {load.targetPrice ? `· ${load.targetPrice} ${load.currency}` : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
