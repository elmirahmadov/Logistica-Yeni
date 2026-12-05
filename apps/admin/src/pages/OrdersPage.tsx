import { useEffect, useState } from "react";
import { api } from "../api";

type Order = {
  id: string;
  referenceNumber: string;
  originCity: string;
  destinationCity: string;
  cargoName: string;
  salesPrice: number;
  salesCurrency: string;
  status: string;
  customer?: { name: string } | null;
  driver?: { firstName: string; lastName: string } | null;
};

const statuses = ["pending", "assigned", "in_transit", "completed", "cancelled"];

export function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);

  async function load() {
    setOrders(await api<Order[]>("/api/admin/orders"));
  }

  useEffect(() => {
    void load();
  }, []);

  async function changeStatus(id: string, status: string) {
    await api(`/api/admin/orders/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
    await load();
  }

  return (
    <section>
      <div className="crumbs">İdarəetmə Paneli · Sifarişlər</div>
      <h2>Sifarişlər</h2>
      <table>
        <thead>
          <tr><th>Ref</th><th>Marşrut</th><th>Yük</th><th>Satış</th><th>Tərəflər</th><th>Status</th></tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>{order.referenceNumber}</td>
              <td>{order.originCity} → {order.destinationCity}</td>
              <td>{order.cargoName}</td>
              <td>{order.salesPrice} {order.salesCurrency}</td>
              <td>{order.customer?.name ?? "—"} / {order.driver ? `${order.driver.firstName} ${order.driver.lastName}` : "—"}</td>
              <td>
                <select value={order.status} onChange={(event) => void changeStatus(order.id, event.target.value)}>
                  {statuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
