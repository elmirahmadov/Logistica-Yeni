import { useEffect, useState } from "react";
import { api } from "../api";

type Trip = {
  id: string;
  referenceNumber: string;
  originCity: string;
  destinationCity: string;
  cargoName: string;
  price: number;
  currency: string;
  status: string;
  driver?: { firstName: string; lastName: string; availability: string; plateNumber: string | null };
};

const statuses = ["planned", "in_progress", "completed", "cancelled"];

export function TripsPage() {
  const [trips, setTrips] = useState<Trip[]>([]);

  async function load() {
    setTrips(await api<Trip[]>("/api/admin/trips"));
  }

  useEffect(() => {
    void load();
  }, []);

  async function changeStatus(id: string, status: string) {
    await api(`/api/admin/trips/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });
    await load();
  }

  return (
    <section>
      <div className="crumbs">İdarəetmə Paneli · Səfərlər</div>
      <h2>Səfərlər</h2>
      <table>
        <thead><tr><th>Ref</th><th>Sürücü</th><th>Marşrut</th><th>Qiymət</th><th>Status</th></tr></thead>
        <tbody>
          {trips.map((trip) => (
            <tr key={trip.id}>
              <td>{trip.referenceNumber}</td>
              <td>{trip.driver ? `${trip.driver.firstName} ${trip.driver.lastName}` : "—"}<div className="muted">{trip.driver?.plateNumber} · {trip.driver?.availability}</div></td>
              <td>{trip.originCity} → {trip.destinationCity}<div className="muted">{trip.cargoName}</div></td>
              <td>{trip.price} {trip.currency}</td>
              <td>
                <select value={trip.status} onChange={(event) => void changeStatus(trip.id, event.target.value)}>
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
