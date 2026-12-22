/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Wallet, Landmark, RefreshCw } from 'lucide-react';

interface FinancePayload {
  accounts: Array<{
    id: string;
    accountName: string;
    accountNumber: string;
    bankName: string;
    currency: string;
    balance: number;
    accountType: string;
  }>;
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    invoiceType: string;
    counterpartyName: string;
    totalAmount: number;
    paidAmount: number;
    currency: string;
    status: string;
    issueDate: string;
    dueDate: string;
  }>;
  summary: {
    salesTotal: number;
    salesPaid: number;
    purchaseTotal: number;
    purchasePaid: number;
    bankBalanceAzn: number;
  };
}

export const FinanceView: React.FC = () => {
  const [data, setData] = useState<FinancePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/finance');
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Maliyyə məlumatı yüklənmədi');
      setData(json);
      setError(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="bg-white p-8 rounded-xl border border-slate-200 text-xs text-slate-500">Maliyyə yüklənir...</div>;
  }

  if (error || !data) {
    return <div className="bg-white p-8 rounded-xl border border-slate-200 text-xs text-red-600">{error}</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Maliyyə</h1>
          <p className="text-xs text-slate-500 mt-1">Bank hesabları, satış və alış invoysları.</p>
        </div>
        <button onClick={load} className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard label="Satış invoysları" value={`${data.summary.salesTotal.toLocaleString()} EUR`} />
        <SummaryCard label="Satışdan ödənilən" value={`${data.summary.salesPaid.toLocaleString()} EUR`} />
        <SummaryCard label="Alış invoysları" value={`${data.summary.purchaseTotal.toLocaleString()} EUR`} />
        <SummaryCard label="AZN bank qalığı" value={`${data.summary.bankBalanceAzn.toLocaleString()} AZN`} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Landmark className="w-4 h-4 text-blue-600" />
          Bank və kassa hesabları
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-5 py-2.5">Hesab</th>
              <th className="text-left px-5 py-2.5">Bank</th>
              <th className="text-left px-5 py-2.5">Nömrə</th>
              <th className="text-right px-5 py-2.5">Qalıq</th>
            </tr>
          </thead>
          <tbody>
            {data.accounts.map((account) => (
              <tr key={account.id} className="border-t border-slate-100">
                <td className="px-5 py-3 font-semibold text-slate-800">{account.accountName}</td>
                <td className="px-5 py-3 text-slate-600">{account.bankName}</td>
                <td className="px-5 py-3 font-mono text-slate-500">{account.accountNumber}</td>
                <td className="px-5 py-3 text-right font-semibold text-slate-900">
                  {Number(account.balance).toLocaleString()} {account.currency}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Wallet className="w-4 h-4 text-emerald-600" />
          İnvoyslar
        </div>
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="text-left px-5 py-2.5">Nömrə</th>
              <th className="text-left px-5 py-2.5">Növ</th>
              <th className="text-left px-5 py-2.5">Tərəf</th>
              <th className="text-left px-5 py-2.5">Status</th>
              <th className="text-right px-5 py-2.5">Məbləğ</th>
            </tr>
          </thead>
          <tbody>
            {data.invoices.map((invoice) => (
              <tr key={invoice.id} className="border-t border-slate-100">
                <td className="px-5 py-3 font-semibold text-slate-800">{invoice.invoiceNumber}</td>
                <td className="px-5 py-3 text-slate-600">{invoice.invoiceType === 'SALES' ? 'Satış' : 'Alış'}</td>
                <td className="px-5 py-3 text-slate-600">{invoice.counterpartyName}</td>
                <td className="px-5 py-3 text-slate-600">{invoice.status}</td>
                <td className="px-5 py-3 text-right font-semibold">
                  {Number(invoice.paidAmount).toLocaleString()} / {Number(invoice.totalAmount).toLocaleString()} {invoice.currency}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const SummaryCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white p-4 rounded-xl border border-slate-200">
    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{label}</div>
    <div className="text-lg font-black text-slate-900 mt-1">{value}</div>
  </div>
);
