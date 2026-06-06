"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Heart, 
  Building, 
  Users, 
  TrendingUp, 
  DollarSign, 
  Activity, 
  LogOut, 
  CheckCircle,
  XCircle,
  Brain,
  ShieldAlert,
  Edit2
} from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function SuperAdminDashboard() {
  const [me, setMe] = useState<any>(null);
  
  // Platform stats state
  const [metrics, setMetrics] = useState<any>({
     platform: { total_users: 0, total_tenants: 0, active_tenants: 0 },
     subscription_breakdown: { free: 0, professional: 0, enterprise: 0 },
     tenant_type_breakdown: {},
     financials: { mrr: 0.0, arr: 0.0 },
     ai_cost_analytics: { total_queries: 0, estimated_tokens: 0, total_cost_usd: 0.0, tenant_breakdown: [] }
  });

  // Tenants states
  const [tenantsList, setTenantsList] = useState<any[]>([]);

  useEffect(() => {
    const checkMe = async () => {
      const u = await apiClient.getMe();
      if (!u || u.role !== "super_admin") {
         window.location.href = "/auth/login";
         return;
      }
      setMe(u);
      loadDashboardData();
    };
    checkMe();
  }, []);

  const loadDashboardData = async () => {
    try {
      const stats = await apiClient.getPlatformAnalytics();
      setMetrics(stats);

      // Load tenants
      const list = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
      setTenantsList(list);
    } catch (e) {}
  };

  const handleUpdateTenantSubscription = async (tenantId: number, newSub: string) => {
     try {
       const list = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
       const tIdx = list.findIndex((x: any) => x.id === tenantId);
       if (tIdx !== -1) {
          list[tIdx].subscription = newSub;
          localStorage.setItem("cb_tenants", JSON.stringify(list));
          loadDashboardData();
       }
     } catch (e) {}
  };

  const handleToggleTenantStatus = async (tenantId: number, currentStatus: string) => {
     try {
       const list = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
       const tIdx = list.findIndex((x: any) => x.id === tenantId);
       if (tIdx !== -1) {
          list[tIdx].status = currentStatus === "active" ? "suspended" : "active";
          localStorage.setItem("cb_tenants", JSON.stringify(list));
          loadDashboardData();
       }
     } catch (e) {}
  };

  const handleLogout = () => {
     apiClient.logout();
     window.location.href = "/";
  };

  if (!me) {
     return <div className="min-h-screen bg-slate-50 flex items-center justify-center font-bold">Verifying Session...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Navigation Top Header */}
      <header className="glass-panel border-b border-slate-200/80 px-6 py-4 flex justify-between items-center sticky top-0 z-30 bg-white/70">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="bg-gradient-to-tr from-sky-500 to-teal-500 p-1.5 rounded-lg text-white">
              <Heart className="w-5 h-5 fill-white/10" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
              CureBuddy
            </span>
          </Link>
          <span className="text-xs bg-red-50 text-red-700 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-red-100 flex items-center gap-1">
             <ShieldAlert className="w-3.5 h-3.5" /> Super Admin Dashboard
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{me.name}</p>
            <p className="text-xs text-slate-400 font-semibold">{me.tenant_name}</p>
          </div>
          <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center text-red-600 font-bold border border-red-200">
             SA
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
            title="Log Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Administrative Console */}
      <main className="max-w-7xl mx-auto p-6 flex flex-col gap-6 flex-1 w-full">
         
         {/* Welcome console banner */}
         <div className="bg-gradient-to-r from-red-600 to-sky-600 rounded-3xl p-6 text-white shadow-xl shadow-red-100 flex justify-between items-center relative overflow-hidden">
            <div>
               <h2 className="text-2xl font-bold mb-1">Platform Operations Control</h2>
               <p className="text-red-100/90 text-sm">Monitor ARR margins, modify subscription levels, review Gemini API cost indices, and suspend tenant access.</p>
            </div>
            <Activity className="w-20 h-20 text-red-300 opacity-20 absolute -right-4 -bottom-4 rotate-12" />
         </div>

         {/* 4 Cards Stats Grid */}
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Total Registered Facilities */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Total Facilities</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">{metrics.platform.total_tenants}</p>
                  </div>
                  <div className="bg-sky-50 text-sky-600 p-2.5 rounded-xl border border-sky-100">
                     <Building className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Active Tenants: {metrics.platform.active_tenants}</span>
               </div>
            </div>

            {/* Platform Total Users */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Platform Users</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">{metrics.platform.total_users}</p>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl border border-emerald-100">
                     <Users className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Pro Subscriptions: {metrics.subscription_breakdown.professional || 0}</span>
                  <span>Enterprise: {metrics.subscription_breakdown.enterprise || 0}</span>
               </div>
            </div>

            {/* Platform MRR / ARR */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Monthly Revenue</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">${metrics.financials.mrr}</p>
                  </div>
                  <div className="bg-teal-50 text-teal-600 p-2.5 rounded-xl border border-teal-100">
                     <DollarSign className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>ARR Target: ${metrics.financials.arr}</span>
                  <span>MRR Realized: ${metrics.financials.mrr}</span>
               </div>
            </div>

            {/* Gemini API Token Costs */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Gemini API cost</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">${metrics.ai_cost_analytics.total_cost_usd}</p>
                  </div>
                  <div className="bg-red-50 text-red-600 p-2.5 rounded-xl border border-red-100">
                     <Brain className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Queries count: {metrics.ai_cost_analytics.total_queries}</span>
                  <span>Est. Tokens: {metrics.ai_cost_analytics.estimated_tokens}</span>
               </div>
            </div>
         </div>

         {/* Bottom split: Tenant tables and costs */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Tenants Administration Table */}
            <div className="lg:col-span-2 glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4">
               <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Building className="w-5 h-5 text-red-600" /> Tenant Organizations Registry
               </h3>
               
               <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                     <thead>
                        <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                           <th className="py-3 px-2">Facility Name</th>
                           <th className="py-3 px-2">Access Domain</th>
                           <th className="py-3 px-2">Classification</th>
                           <th className="py-3 px-2">Sub Level</th>
                           <th className="py-3 px-2">Status</th>
                           <th className="py-3 px-2 text-right">Settings</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-slate-50">
                        {tenantsList.map((t) => (
                           <tr key={t.id} className="hover:bg-slate-50/50 transition-all font-semibold">
                              <td className="py-3.5 px-2 text-slate-800">{t.name}</td>
                              <td className="py-3.5 px-2 text-slate-500">{t.domain}</td>
                              <td className="py-3.5 px-2 capitalize text-slate-500">{t.tenant_type}</td>
                              <td className="py-3.5 px-2">
                                 <select 
                                   value={t.subscription}
                                   onChange={(e) => handleUpdateTenantSubscription(t.id, e.target.value)}
                                   className="px-2 py-1 border rounded bg-white font-bold text-[10px] text-slate-700"
                                 >
                                    <option value="free">Free MVP</option>
                                    <option value="professional">Professional</option>
                                    <option value="enterprise">Enterprise</option>
                                 </select>
                              </td>
                              <td className="py-3.5 px-2">
                                 <span className={`px-2 py-0.5 rounded text-[9px] uppercase tracking-wide border ${t.status === 'active' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' : 'bg-red-50 border-red-100 text-red-700'}`}>
                                    {t.status}
                                 </span>
                              </td>
                              <td className="py-3.5 px-2 text-right">
                                 <button 
                                   onClick={() => handleToggleTenantStatus(t.id, t.status)}
                                   className={`text-[10px] font-bold px-2 py-1 rounded transition-all border ${t.status === 'active' ? 'border-red-200 text-red-600 hover:bg-red-50' : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'}`}
                                 >
                                    {t.status === 'active' ? "Suspend" : "Activate"}
                                 </button>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>

            {/* AI Cost breakdown panel */}
            <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4">
               <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-red-600" /> AI Costs Per-Tenant Audit
               </h3>
               <p className="text-slate-500 text-xs">Monitors API queries log count, token usage estimates, and cost per tenant structure.</p>
               
               <div className="flex flex-col gap-3">
                  {metrics.ai_cost_analytics.tenant_breakdown.map((tb: any) => (
                     <div key={tb.tenant_id} className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl text-xs flex justify-between items-center shadow-sm font-semibold">
                        <div>
                           <p className="text-slate-800 font-bold text-sm">{tb.tenant_name}</p>
                           <p className="text-[10px] text-slate-400 mt-0.5">Queries: {tb.queries} &bull; Tier: <span className="capitalize">{tb.subscription}</span></p>
                        </div>
                        <div className="text-right">
                           <span className="text-sm font-extrabold text-red-600">${tb.cost}</span>
                           <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">USD API Cost</p>
                        </div>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      </main>
    </div>
  );
}
