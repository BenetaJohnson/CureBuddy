"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, Lock, Mail, ArrowRight, Shield } from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    try {
      const res = await apiClient.login(email, password);
      // Route user to appropriate portal
      const role = res.user.role;
      if (role === "super_admin") {
        window.location.href = "/dashboard/super";
      } else if (role === "org_admin") {
        window.location.href = "/dashboard/admin";
      } else if (role === "doctor") {
        window.location.href = "/dashboard/doctor";
      } else if (role === "student") {
        window.location.href = "/dashboard/student";
      } else {
        window.location.href = "/dashboard/patient";
      }
    } catch (e: any) {
      setError(e.message || "Failed to log in. Please check your credentials.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      {/* Glow Backdrops */}
      <div className="glow-spot glow-blue top-20 left-10" />
      <div className="glow-spot glow-teal bottom-20 right-10" />

      <div className="w-full max-w-md glass-panel border border-slate-200 p-8 rounded-3xl shadow-xl shadow-slate-100/50 z-10 bg-white/85">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2 mb-4">
            <div className="bg-gradient-to-tr from-sky-500 to-teal-500 p-1.5 rounded-lg text-white">
              <Heart className="w-5 h-5 fill-white/10" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
              CureBuddy
            </span>
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">Welcome Back</h2>
          <p className="text-sm text-slate-500 mt-1">Access your healthcare intelligence dashboard</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-sm p-3 rounded-xl mb-4 text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-500">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                placeholder="jane.doe@gmail.com"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-500">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-gradient-to-r from-sky-600 to-teal-600 text-white font-bold py-3.5 rounded-xl hover:brightness-105 hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            {loading ? "Authenticating..." : (
              <>
                Sign In <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-6 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Don't have an account?{" "}
            <Link href="/auth/register" className="text-sky-600 font-bold hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        {/* Small credentials reminder */}
        <div className="mt-4 p-3 rounded-lg bg-sky-50/50 border border-sky-100 text-[11px] text-sky-800 leading-relaxed">
          <div className="flex items-center gap-1 font-bold mb-1">
             <Shield className="w-3.5 h-3.5" /> Mock Mode Credentials:
          </div>
          <div>Patient: <code>patient@gmail.com</code> / Doc: <code>doctor@citymed.org</code></div>
          <div>Super Admin: <code>super@curebuddy.com</code> (pw: anything)</div>
        </div>
      </div>
    </div>
  );
}
