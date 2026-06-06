"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Heart, 
  Users, 
  Calendar, 
  TrendingUp, 
  FileText, 
  Activity, 
  Plus, 
  Trash2, 
  Upload, 
  Settings, 
  Video, 
  LogOut, 
  CheckCircle,
  Building,
  UserPlus
} from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function HospitalAdminDashboard() {
  const [me, setMe] = useState<any>(null);
  
  // Metrics state
  const [metrics, setMetrics] = useState<any>({
     appointments: { total: 0, scheduled: 0, completed: 0, cancelled: 0 },
     staff: { active_doctors: 0, active_patients: 0 },
     revenue: { total: 0.0, pending: 0.0 },
     knowledge_base: { uploaded_guidelines: 0, patient_medical_records: 0 },
     telemedicine: { total_sessions: 0, video_minutes: 0, chat_messages: 0 }
  });

  // Staff management states
  const [staffList, setStaffList] = useState<any[]>([]);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState("nurse"); // nurse, receptionist, doctor
  const [addStaffSuccess, setAddStaffSuccess] = useState(false);

  // RAG States
  const [ragDocs, setRagDocs] = useState<any[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadDocType, setUploadDocType] = useState("sop");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const checkMe = async () => {
      const u = await apiClient.getMe();
      if (!u || u.role !== "org_admin") {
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
        const stats = await apiClient.getHospitalAnalytics();
        setMetrics(stats);

        const docs = await apiClient.getDocuments();
        setRagDocs(docs);

        // Fetch staff registered in the same tenant
        const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
        const matchUsers = users.filter((x: any) => x.tenant_id === Number(sessionStorage.getItem("cb_session_user") ? JSON.parse(sessionStorage.getItem("cb_session_user")!).tenant_id : 1));
        setStaffList(matchUsers);
     } catch (e) {}
  };

  const handleAddStaff = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!staffName || !staffEmail || !staffPassword || !me) return;
     setAddStaffSuccess(false);

     try {
       await apiClient.registerUser(staffEmail, staffPassword, staffName, staffRole, me.tenant_id);
       setAddStaffSuccess(true);
       setStaffName("");
       setStaffEmail("");
       setStaffPassword("");
       loadDashboardData();
       setTimeout(() => {
         setAddStaffSuccess(false);
         setShowAddStaff(false);
       }, 2000);
     } catch (e) {}
  };

  const handleRAGUpload = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!uploadFile) return;
     setUploading(true);
     setUploadSuccess(false);
     try {
       await apiClient.uploadGuideline(uploadDocType, uploadFile);
       setUploadSuccess(true);
       setUploadFile(null);
       loadDashboardData();
       setTimeout(() => setUploadSuccess(false), 3000);
     } catch(e) {}
     setUploading(false);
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
      {/* Navigation Header */}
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
          <span className="text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-emerald-100 flex items-center gap-1">
             <Building className="w-3.5 h-3.5" /> Hospital Admin
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{me.name}</p>
            <p className="text-xs text-slate-400 font-semibold">{me.tenant_name}</p>
          </div>
          <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
             {me.name.substring(0, 2).toUpperCase()}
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

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto p-6 flex flex-col gap-6 flex-1 w-full">
         
         {/* Welcome Dashboard alert banner */}
         <div className="bg-gradient-to-r from-emerald-600 to-sky-600 rounded-3xl p-6 text-white shadow-xl shadow-emerald-100 flex justify-between items-center relative overflow-hidden">
            <div>
               <h2 className="text-2xl font-bold mb-1">Administrative Console</h2>
               <p className="text-emerald-100/90 text-sm">Review facility utilization, modify schedules, onboard practitioners, and upload clinical SOP files.</p>
            </div>
            <Building className="w-20 h-20 text-sky-300 opacity-20 absolute -right-4 -bottom-4 rotate-12" />
         </div>

         {/* 4 Cards Stats Grid */}
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            
            {/* Appointments utilisation */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Appointments</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">{metrics.appointments.total}</p>
                  </div>
                  <div className="bg-sky-50 text-sky-600 p-2.5 rounded-xl border border-sky-100">
                     <Calendar className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Scheduled: {metrics.appointments.scheduled}</span>
                  <span>Completed: {metrics.appointments.completed}</span>
               </div>
            </div>

            {/* Total Active staff */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Active Staff</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">{metrics.staff.active_doctors}</p>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-xl border border-emerald-100">
                     <Users className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Patients: {metrics.staff.active_patients}</span>
                  <span>Doctors: {metrics.staff.active_doctors}</span>
               </div>
            </div>

            {/* Revenue Metrics */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Revenue Statistics</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">${metrics.revenue.total}</p>
                  </div>
                  <div className="bg-teal-50 text-teal-600 p-2.5 rounded-xl border border-teal-100">
                     <TrendingUp className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Pending: ${metrics.revenue.pending}</span>
                  <span>Realized: ${metrics.revenue.total}</span>
               </div>
            </div>

            {/* Telemedicine call breakdown */}
            <div className="glass-panel border border-slate-200 bg-white p-5 rounded-2xl flex flex-col justify-between shadow-sm">
               <div className="flex justify-between items-start">
                  <div>
                     <span className="text-slate-400 font-semibold text-xs uppercase tracking-wide">Telehealth Sessions</span>
                     <p className="text-2xl font-extrabold mt-1 text-slate-800">{metrics.telemedicine.total_sessions}</p>
                  </div>
                  <div className="bg-purple-50 text-purple-600 p-2.5 rounded-xl border border-purple-100">
                     <Video className="w-5 h-5" />
                  </div>
               </div>
               <div className="text-xs text-slate-500 font-semibold mt-3 pt-3 border-t border-slate-100 flex justify-between">
                  <span>Video mins: {metrics.telemedicine.video_minutes}</span>
                  <span>Messages: {metrics.telemedicine.chat_messages}</span>
               </div>
            </div>
         </div>

         {/* Bottom Split layout */}
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Staff Management Panel */}
            <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between min-h-[350px]">
               <div>
                  <div className="flex justify-between items-center mb-4">
                     <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                        <Users className="w-5 h-5 text-emerald-600" /> Facility Staff Management
                     </h3>
                     <button 
                       onClick={() => setShowAddStaff(!showAddStaff)}
                       className="bg-slate-900 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 hover:bg-slate-800 transition-all"
                     >
                        <UserPlus className="w-3.5 h-3.5" /> Onboard Staff
                     </button>
                  </div>

                  {showAddStaff && (
                     <form onSubmit={handleAddStaff} className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-4 flex flex-col gap-3 text-xs animate-fade-in">
                        <span className="font-bold text-slate-700 block border-b border-slate-200 pb-1.5 mb-1">New Staff Credentials</span>
                        
                        {addStaffSuccess && (
                           <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 p-2 rounded-lg text-center">
                              Staff registered successfully!
                           </div>
                        )}
                        
                        <div className="grid sm:grid-cols-2 gap-3">
                           <div className="flex flex-col gap-1">
                              <label className="font-semibold text-slate-500">Name</label>
                              <input 
                                type="text"
                                value={staffName}
                                onChange={(e) => setStaffName(e.target.value)}
                                className="px-3 py-2 border rounded-lg bg-white" 
                                placeholder="Dr. Arthur"
                                required
                              />
                           </div>
                           <div className="flex flex-col gap-1">
                              <label className="font-semibold text-slate-500">Email Address</label>
                              <input 
                                type="email"
                                value={staffEmail}
                                onChange={(e) => setStaffEmail(e.target.value)}
                                className="px-3 py-2 border rounded-lg bg-white" 
                                placeholder="arthur@hospital.org"
                                required
                              />
                           </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3">
                           <div className="flex flex-col gap-1">
                              <label className="font-semibold text-slate-500">Secure Password</label>
                              <input 
                                type="password"
                                value={staffPassword}
                                onChange={(e) => setStaffPassword(e.target.value)}
                                className="px-3 py-2 border rounded-lg bg-white" 
                                placeholder="••••••••"
                                required
                              />
                           </div>
                           <div className="flex flex-col gap-1">
                              <label className="font-semibold text-slate-500">Role Selection</label>
                              <select 
                                value={staffRole}
                                onChange={(e) => setStaffRole(e.target.value)}
                                className="px-3 py-2 border rounded-lg bg-white font-semibold"
                              >
                                 <option value="doctor">Medical Doctor</option>
                                 <option value="nurse">Nurse</option>
                                 <option value="receptionist">Receptionist</option>
                              </select>
                           </div>
                        </div>

                        <button 
                          type="submit"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs flex justify-center items-center mt-2"
                        >
                           Complete Onboarding Roster
                        </button>
                     </form>
                  )}

                  {/* Staff Roster list */}
                  <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                     {staffList.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No staff profiles registered under this facility.</p>
                     ) : (
                        staffList.map((staff) => (
                           <div key={staff.id} className="border border-slate-100 p-3 rounded-xl text-xs bg-slate-50/50 flex justify-between items-center hover:bg-slate-50 transition-all">
                              <div>
                                 <p className="font-bold text-slate-800">{staff.name}</p>
                                 <p className="text-[10px] text-slate-400 font-semibold">{staff.email}</p>
                              </div>
                              <span className="bg-emerald-50 border border-emerald-100 text-emerald-700 font-bold px-2 py-0.5 rounded text-[9px] uppercase tracking-wide">{staff.role}</span>
                           </div>
                        ))
                     )}
                  </div>
               </div>
            </div>

            {/* Knowledge base / Guidelines Manager */}
            <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between min-h-[350px]">
               <div>
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-800">
                     <FileText className="w-5 h-5 text-emerald-600" /> SOP & Policies Knowledge Base
                  </h3>
                  
                  {uploadSuccess && (
                     <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-2 rounded-xl mb-3 text-center">
                        Facility SOP indexed in RAG database successfully!
                     </div>
                  )}

                  <form onSubmit={handleRAGUpload} className="grid sm:grid-cols-2 gap-3.5 bg-slate-50 border border-slate-200/60 p-4 rounded-2xl mb-4 text-xs">
                     <div className="flex flex-col gap-1">
                        <label className="font-semibold text-slate-500">Document Classification</label>
                        <select 
                          value={uploadDocType}
                          onChange={(e) => setUploadDocType(e.target.value)}
                          className="px-3 py-2 border rounded-lg bg-white"
                        >
                           <option value="sop">SOP Manual</option>
                           <option value="guideline">Policy Guideline</option>
                           <option value="protocol">Clinical Protocol</option>
                        </select>
                     </div>
                     <div className="flex flex-col gap-1">
                        <label className="font-semibold text-slate-500">Upload File</label>
                        <input 
                          type="file" 
                          onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                          className="text-[10px] border border-dashed border-slate-200 p-2.5 rounded-lg bg-white"
                          required
                        />
                     </div>
                     <button 
                       type="submit"
                       disabled={uploading || !uploadFile}
                       className="sm:col-span-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs flex justify-center items-center gap-1.5"
                     >
                        <Upload className="w-3.5 h-3.5" /> {uploading ? "Indexing..." : "Index SOP Guideline"}
                     </button>
                  </form>

                  {/* SOP Documents List */}
                  <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                     <p className="font-bold text-xs uppercase tracking-wide text-slate-400 mb-1">Indexed Facility Files</p>
                     {ragDocs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic font-semibold">No organizational policies uploaded.</p>
                     ) : (
                        ragDocs.map((doc) => (
                           <div key={doc.id} className="border border-slate-100 p-3 rounded-xl text-xs bg-slate-50/50 flex justify-between items-center hover:bg-slate-50 transition-all shadow-sm">
                              <div>
                                 <p className="font-bold text-slate-700">{doc.file_name}</p>
                                 <p className="text-[10px] text-slate-400 font-semibold">{doc.document_type} &bull; {new Date(doc.created_at).toLocaleDateString()}</p>
                              </div>
                           </div>
                        ))
                     )}
                  </div>
               </div>
            </div>
         </div>
      </main>
    </div>
  );
}
