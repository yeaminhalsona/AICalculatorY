import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Search, Shield, ShieldCheck, ShieldOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAppState } from '../hooks/useAppState';
import { apiRequest, type AuthUser } from '../services/accountApi';
import { calcInputClass, PageHeader } from '../components/calculators/CalculatorUI';

interface OnlineVisitor {
  id: string;
  userLabel: string;
  page: string;
  lastSeen: number;
}

interface AdminOverview {
  stats: {
    totalUsers: number;
    verifiedUsers: number;
    unverifiedUsers: number;
    activeUsers: number;
    suspendedUsers: number;
    onlineNow: number;
    totalVisits: number;
    lifetimeViews: number;
  };
  users: AuthUser[];
  onlineVisitors: OnlineVisitor[];
}

export function AdminPage() {
  const { user } = useAuth();
  const { notify } = useAppState();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [search, setSearch] = useState('');

  const isAdmin = user?.role === 'admin' || user?.role === 'MASTER_ADMIN';
  const isMaster = user?.role === 'MASTER_ADMIN';

  const loadOverview = useCallback(async () => {
    try {
      const res = await apiRequest<AdminOverview>('/api/admin/overview');
      setData(res);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Admin access denied', 'error');
    }
  }, [notify]);

  useEffect(() => {
    if (!isAdmin) return;
    void loadOverview();
    const timer = window.setInterval(() => void loadOverview(), 15_000);
    return () => window.clearInterval(timer);
  }, [isAdmin, loadOverview]);

  const toggleSuspend = async (target: AuthUser) => {
    try {
      await apiRequest(`/api/admin/users/${target.id}/status`, {
        method: 'POST',
        body: JSON.stringify({ suspended: !target.suspended }),
      });
      notify(target.suspended ? 'Account reactivated' : 'Account suspended', 'success');
      void loadOverview();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Action failed', 'error');
    }
  };

  const changeRole = async (target: AuthUser, nextRole: 'user' | 'admin') => {
    try {
      await apiRequest(`/api/admin/users/${target.id}/role`, {
        method: 'POST',
        body: JSON.stringify({ role: nextRole }),
      });
      notify(`Updated ${target.email} role to ${nextRole}`, 'success');
      void loadOverview();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Only Master Admin can manage roles', 'error');
    }
  };

  if (!user || !isAdmin) {
    return (
      <div className="glass-panel max-w-xl rounded-3xl p-8 text-center">
        <Shield className="mx-auto mb-3 h-10 w-10 text-rose-500" />
        <h1 className="text-xl font-extrabold text-[var(--text-primary)]">Admin Access Required</h1>
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          Only authorized administrators can access user management and application settings.
        </p>
      </div>
    );
  }

  const filtered = (data?.users ?? []).filter(
    (u) =>
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageHeader
          badge={isMaster ? 'MASTER_ADMIN' : 'Admin'}
          title="Admin Dashboard"
          description="Monitor registered, verified, unverified, active, and suspended user accounts."
        />
        <button
          type="button"
          onClick={() => void loadOverview()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white/5 px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
          {[
            { label: 'Online Now', value: data.stats.onlineNow, highlight: true },
            { label: 'Lifetime Website Views', value: data.stats.lifetimeViews, accent: true },
            { label: 'Unique Visitors', value: data.stats.totalVisits },
            { label: 'Total Users', value: data.stats.totalUsers },
            { label: 'Verified', value: data.stats.verifiedUsers },
            { label: 'Unverified', value: data.stats.unverifiedUsers },
            { label: 'Active', value: data.stats.activeUsers },
            { label: 'Suspended', value: data.stats.suspendedUsers },
          ].map((s) => (
            <div
              key={s.label}
              className={`glass-panel rounded-2xl p-4 text-center ${
                s.highlight
                  ? 'ring-1 ring-emerald-500/40'
                  : s.accent
                    ? 'ring-1 ring-orange-400/40'
                    : ''
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                {s.highlight && <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />}
                {s.label}
              </div>
              <div className="mt-1 font-mono-num text-2xl font-black text-[var(--text-primary)]">
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {data && (
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
            Live Online Visitors ({data.onlineVisitors.length})
          </h2>
          {data.onlineVisitors.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No visitors active in the last 60 seconds.</p>
          ) : (
            <div className="space-y-2">
              {data.onlineVisitors.map((v) => (
                <div key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-[var(--text-primary)]">{v.userLabel}</span>
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    Page: <strong className="uppercase">{v.page}</strong> · Active just now
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {data && (
        <div className="glass-panel rounded-3xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Registered Users ({filtered.length})
            </h2>
            <div className="relative w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or email..."
                className={`${calcInputClass} py-1.5 pl-8 text-xs`}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {filtered.map((u) => (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white/[0.03] px-4 py-3 text-xs">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-bold text-[var(--text-primary)]">
                    <span>{u.name}</span>
                    <span className="font-normal text-[var(--text-muted)]">({u.email})</span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                      {u.role}
                    </span>
                    {u.suspended && (
                      <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-500">
                        SUSPENDED
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[var(--text-secondary)]">
                    {u.emailVerified ? 'Verified' : 'Unverified'} · Free Plan (Limit: {u.historyLimit}) · Joined {new Date(u.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {u.role !== 'MASTER_ADMIN' && (
                  <div className="flex flex-wrap gap-2">
                    {isMaster && (
                      <button
                        type="button"
                        onClick={() => void changeRole(u, u.role === 'admin' ? 'user' : 'admin')}
                        className="inline-flex items-center gap-1 rounded-lg border border-orange-400/40 bg-orange-500/10 px-2.5 py-1 text-[11px] font-semibold text-orange-500"
                      >
                        {u.role === 'admin' ? <ShieldOff className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                        {u.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void toggleSuspend(u)}
                      className="rounded-lg border border-rose-500/35 px-2.5 py-1 text-[11px] font-semibold text-rose-500"
                    >
                      {u.suspended ? 'Reactivate' : 'Suspend'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
