"use client";

import { useEffect, useState } from "react";

interface AdminUser {
  id: string;
  email: string;
  role: string;
  status: string;
  emailVerified: boolean;
  balance: number;
}

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [q, setQ] = useState("");

  async function load() {
    const res = await fetch(`/api/admin/users?q=${encodeURIComponent(q)}`);
    const d = await res.json();
    setUsers(d.users ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function adjust(id: string, amount: number) {
    const note = prompt(`Adjust credits by ${amount}. Note (optional):`) ?? undefined;
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "adjust_credits", amount, note }),
    });
    load();
  }

  async function setStatus(id: string, status: string) {
    await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_status", status }),
    });
    load();
  }

  return (
    <div>
      <div className="mb-3 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by email"
          className="rounded border px-3 py-1.5 text-sm"
        />
        <button onClick={load} className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white">
          Search
        </button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-slate-500">
            <tr>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Verified</th>
              <th className="px-3 py-2">Balance</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t">
                <td className="px-3 py-2">{u.email}</td>
                <td className="px-3 py-2">{u.role}</td>
                <td className="px-3 py-2">{u.status}</td>
                <td className="px-3 py-2">{u.emailVerified ? "Yes" : "No"}</td>
                <td className="px-3 py-2">{u.role === "ADMIN" ? "∞" : u.balance}</td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    <button onClick={() => adjust(u.id, 10)} className="rounded bg-green-100 px-2 py-0.5 text-green-700">+10</button>
                    <button onClick={() => adjust(u.id, -10)} className="rounded bg-red-100 px-2 py-0.5 text-red-700">-10</button>
                    {u.status === "ACTIVE" ? (
                      <button onClick={() => setStatus(u.id, "SUSPENDED")} className="rounded bg-amber-100 px-2 py-0.5 text-amber-700">Suspend</button>
                    ) : (
                      <button onClick={() => setStatus(u.id, "ACTIVE")} className="rounded bg-slate-100 px-2 py-0.5 text-slate-700">Activate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
