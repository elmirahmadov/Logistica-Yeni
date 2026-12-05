import { useEffect, useState } from "react";
import { api } from "../api";

type Account = { id: string; accountName: string; bankName: string; currency: string; balance: number; accountType: string };
type Invoice = { id: string; invoiceNumber: string; counterpartyName: string; totalAmount: number; paidAmount: number; currency: string; status: string };

export function FinancePage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  async function load() {
    const [nextAccounts, nextInvoices] = await Promise.all([
      api<Account[]>("/api/admin/finance/accounts"),
      api<Invoice[]>("/api/admin/finance/invoices"),
    ]);
    setAccounts(nextAccounts);
    setInvoices(nextInvoices);
  }

  useEffect(() => {
    void load();
  }, []);

  async function pay(invoice: Invoice) {
    const account = accounts[0];
    if (!account) return;
    const amount = invoice.totalAmount - invoice.paidAmount;
    await api(`/api/admin/finance/invoices/${invoice.id}/payments`, {
      method: "POST",
      body: JSON.stringify({ amount, bankAccountId: account.id, paymentDate: "2026-12-03" }),
    });
    await load();
  }

  return (
    <section>
      <div className="crumbs">İdarəetmə Paneli · Maliyyə · Faza 4</div>
      <h2>Maliyyə</h2>
      <p className="muted">Satış və alış fakturaları əməliyyat xərclərindən ayrıdır. Ödəniş balans və ledger yazır.</p>
      <div className="grid">
        {accounts.map((account) => (
          <article className="card" key={account.id}>
            <strong>{account.balance}</strong>
            {account.accountName}
            <div className="muted">{account.bankName} · {account.currency} · {account.accountType}</div>
          </article>
        ))}
      </div>
      <table style={{ marginTop: 16 }}>
        <thead><tr><th>Faktura</th><th>Tərəf</th><th>Məbləğ</th><th>Ödənilib</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {invoices.map((invoice) => (
            <tr key={invoice.id}>
              <td>{invoice.invoiceNumber}</td>
              <td>{invoice.counterpartyName}</td>
              <td>{invoice.totalAmount} {invoice.currency}</td>
              <td>{invoice.paidAmount}</td>
              <td>{invoice.status}</td>
              <td>{invoice.status !== "PAID" ? <button className="primary" onClick={() => void pay(invoice)}>Ödə</button> : null}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
