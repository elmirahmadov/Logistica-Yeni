import { useEffect, useState } from "react";
import { api } from "../api";
import type { translate } from "../i18n";

type Customer = {
  id: string;
  name: string;
  taxId: string;
  city: string;
  contactPhone: string;
  status: string;
  _count?: { orders: number; loads: number };
};

export function CustomersPage({ t }: { t: ReturnType<typeof translate> }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({ name: "", taxId: "", contactPhone: "", city: "Bakı", contactPerson: "" });

  async function load() {
    setCustomers(await api<Customer[]>("/api/admin/customers"));
  }

  useEffect(() => {
    void load();
  }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault();
    await api("/api/admin/customers", { method: "POST", body: JSON.stringify(form) });
    setForm({ name: "", taxId: "", contactPhone: "", city: "Bakı", contactPerson: "" });
    await load();
  }

  return (
    <section>
      <div className="crumbs">{t.panel} · {t.customers}</div>
      <h2>{t.customers}</h2>
      <form className="panel form" onSubmit={create}>
        <label>Ad<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></label>
        <label>VÖEN<input value={form.taxId} onChange={(event) => setForm({ ...form, taxId: event.target.value })} required /></label>
        <label>Telefon<input value={form.contactPhone} onChange={(event) => setForm({ ...form, contactPhone: event.target.value })} required /></label>
        <label>Əlaqə<input value={form.contactPerson} onChange={(event) => setForm({ ...form, contactPerson: event.target.value })} /></label>
        <button className="primary span-2" type="submit">{t.create}</button>
      </form>
      <table style={{ marginTop: 16 }}>
        <thead><tr><th>Müştəri</th><th>VÖEN</th><th>Şəhər</th><th>Telefon</th><th>İş</th></tr></thead>
        <tbody>
          {customers.map((customer) => (
            <tr key={customer.id}>
              <td>{customer.name}</td>
              <td>{customer.taxId}</td>
              <td>{customer.city}</td>
              <td>{customer.contactPhone}</td>
              <td>{customer._count?.loads ?? 0} yük · {customer._count?.orders ?? 0} sifariş</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
