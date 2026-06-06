"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Heart, User, Building, Mail, Lock, ArrowRight, Activity } from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function RegisterPage() {
  const [registerType, setRegisterType] = useState<"individual" | "organization">("individual");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("patient"); // patient, doctor, student, org_admin
  const [selectedTenantId, setSelectedTenantId] = useState<number | "">("");
  
  // Organization details
  const [tenantName, setTenantName] = useState("");
  const [tenantDomain, setTenantDomain] = useState("");
  const [tenantType, setTenantType] = useState("hospital"); // hospital, clinic, college, startup, practitioner

  const [tenantsList, setTenantsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    // Load tenants in mock mode or API
    const loadTenants = async () => {
       try {
         // Fallback directly to localStorage check
         const list = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
         setTenantsList(list);
         if (list.length > 0) {
           setSelectedTenantId(list[0].id);
         }
       } catch (e) {}
    };
    loadTenants();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (registerType === "organization") {
        if (!tenantName || !tenantDomain) {
           throw new Error("Please specify organization name and domain");
        }
        // 1. Create Tenant
        const newTenant = await apiClient.registerTenant(tenantName, tenantDomain, tenantType);
        // 2. Register User under the new Tenant
        await apiClient.registerUser(email, password, name, "org_admin", newTenant.id);
        
        setSuccess(true);
        setTimeout(() => {
           // Auto login
           apiClient.login(email, password).then(() => {
              window.location.href = "/dashboard/admin";
           });
        }, 1500);
      } else {
        // Individual Signup
        if (role !== "super_admin" && !selectedTenantId) {
           throw new Error("Please select an organization to join");
        }
        await apiClient.registerUser(email, password, name, role, Number(selectedTenantId));
        
        setSuccess(true);
        setTimeout(() => {
           apiClient.login(email, password).then(() => {
              if (role === "doctor") {
                window.location.href = "/dashboard/doctor";
              } else if (role === "student") {
                window.location.href = "/dashboard/student";
              } else {
                window.location.href = "/dashboard/patient";
              }
           });
        }, 1500);
      }
    } catch (e: any) {
      setError(e.message || "Registration failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
      <div className="glow-spot glow-blue top-20 left-10" />
      <div className="glow-spot glow-teal bottom-20 right-10" />

      <div className="w-full max-w-lg glass-panel border border-slate-200 p-8 rounded-3xl shadow-xl shadow-slate-100/50 z-10 bg-white/85">
        <div className="text-center mb-6">
          <Link href="/" className="inline-flex items-center gap-2 mb-3">
            <div className="bg-gradient-to-tr from-sky-500 to-teal-500 p-1.5 rounded-lg text-white">
              <Heart className="w-5 h-5 fill-white/10" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
              CureBuddy
            </span>
          </Link>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800">Create Account</h2>
          <p className="text-sm text-slate-500 mt-1">Register as a practitioner, patient, or list your facility</p>
        </div>

        {/* Choice Toggle */}
        <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl mb-6">
          <button 
            type="button"
            onClick={() => setRegisterType("individual")}
            className={`py-2 rounded-lg font-semibold text-xs transition-all flex items-center justify-center gap-1.5 ${registerType === "individual" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
          >
            <User className="w-3.5 h-3.5" /> Individual User
          </button>
          <button 
            type="button"
            onClick={() => setRegisterType("organization")}
            className={`py-2 rounded-lg font-semibold text-xs transition-all flex items-center justify-center gap-1.5 ${registerType === "organization" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500"}`}
          >
            <Building className="w-3.5 h-3.5" /> New Facility
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 text-sm p-3 rounded-xl mb-4 text-center">
            {error}
          </div>
        )}

        {success ? (
          <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-6 rounded-2xl text-center mb-4 animate-pulse">
            <Activity className="w-10 h-10 text-emerald-500 mx-auto mb-2 animate-bounce" />
            <h4 className="font-bold text-lg">Registration Successful!</h4>
            <p className="text-sm mt-1">Configuring dashboard access...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Common User details */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Your Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  placeholder="Jane Miller"
                  required 
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-slate-500">Email Address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  placeholder="jane@example.com"
                  required 
                />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-semibold text-slate-500">Create Password</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                placeholder="••••••••"
                required 
              />
            </div>

            {/* Individual Role Selection */}
            {registerType === "individual" ? (
              <div className="grid sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4 mt-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Select Role</label>
                  <select 
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="patient">Patient</option>
                    <option value="doctor">Medical Doctor</option>
                    <option value="student">Medical Student</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Select Facility</label>
                  <select 
                    value={selectedTenantId}
                    onChange={(e) => setSelectedTenantId(e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="">Choose Hospital/Clinic</option>
                    {tenantsList.map((t) => (
                      <option key={t.id} value={t.id}>{t.name} ({t.domain})</option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              /* Organization Settings */
              <div className="border-t border-slate-100 pt-4 mt-2 flex flex-col gap-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-500">Facility Name</label>
                    <input 
                      type="text" 
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      placeholder="St. Jude Network"
                      required={registerType === "organization"}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-500">Access Domain</label>
                    <input 
                      type="text" 
                      value={tenantDomain}
                      onChange={(e) => setTenantDomain(e.target.value)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                      placeholder="stjude.org"
                      required={registerType === "organization"}
                    />
                  </div>
                </div>
                
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500">Facility Type</label>
                  <select 
                    value={tenantType}
                    onChange={(e) => setTenantType(e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="hospital">General Hospital Network</option>
                    <option value="clinic">Private Specialist Clinic</option>
                    <option value="college">Academic Medical College</option>
                    <option value="startup">Healthcare Startup / Tech incubator</option>
                    <option value="practitioner">Individual Practitioner</option>
                  </select>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-sky-600 to-teal-600 text-white font-bold py-3 rounded-xl hover:brightness-105 hover:shadow-lg transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
            >
              {loading ? "Registering Account..." : (
                <>
                  Create Account <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-6 pt-6 border-t border-slate-100 text-center">
          <p className="text-sm text-slate-500">
            Already registered?{" "}
            <Link href="/auth/login" className="text-sky-600 font-bold hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
