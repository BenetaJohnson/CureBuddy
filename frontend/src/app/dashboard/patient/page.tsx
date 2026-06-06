"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Heart, 
  Calendar, 
  FileText, 
  Activity, 
  Brain, 
  Search, 
  Upload, 
  Video, 
  LogOut, 
  ChevronRight, 
  User, 
  AlertCircle, 
  Clock,
  Sparkles,
  CheckCircle,
  FileSpreadsheet
} from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function PatientDashboard() {
  const [me, setMe] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [records, setRecords] = useState<any[]>([]);
  
  // AI Symptom state
  const [symptomInput, setSymptomInput] = useState("");
  const [symptomResult, setSymptomResult] = useState<any>(null);
  const [checkingSymptom, setCheckingSymptom] = useState(false);
  const [matchedDoctors, setMatchedDoctors] = useState<any[]>([]);

  // Drug helper state
  const [drugInput, setDrugInput] = useState("");
  const [drugResult, setDrugResult] = useState<any>(null);
  const [checkingDrug, setCheckingDrug] = useState(false);

  // Health assistant query state
  const [queryInput, setQueryInput] = useState("");
  const [queryResult, setQueryResult] = useState<any>(null);
  const [loadingQuery, setLoadingQuery] = useState(false);

  // File upload state
  const [uploadType, setUploadType] = useState("report");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  // Book appointment state
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | "">("");
  const [appointmentTime, setAppointmentTime] = useState("");
  const [symptomsDesc, setSymptomsDesc] = useState("");
  const [bookSuccess, setBookSuccess] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [doctorsList, setDoctorsList] = useState<any[]>([]);

  // Telehealth video/chat simulated modal
  const [activeSession, setActiveSession] = useState<any>(null);
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    const checkMe = async () => {
      const u = await apiClient.getMe();
      if (!u || u.role !== "patient") {
         window.location.href = "/auth/login";
         return;
      }
      setMe(u);
      loadDashboardData(u.id);
    };
    checkMe();
  }, []);

  const loadDashboardData = async (uid: number) => {
     try {
       const apps = await apiClient.getMyAppointments();
       setAppointments(apps);
       
       const recs = await apiClient.getPatientRecords(uid);
       setRecords(recs);

       const docs = await apiClient.getDoctors();
       setDoctorsList(docs);
     } catch (e) {}
  };

  const handleSymptomCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symptomInput.trim()) return;
    setCheckingSymptom(true);
    setSymptomResult(null);
    setMatchedDoctors([]);

    try {
      const triage = await apiClient.checkSymptoms(symptomInput);
      setSymptomResult(triage);
      setSymptomsDesc(symptomInput);

      // Trigger doctor matching
      const matches = await apiClient.matchDoctors(symptomInput);
      setMatchedDoctors(matches);
    } catch (e) {}
    setCheckingSymptom(false);
  };

  const handleDrugCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!drugInput.trim()) return;
    setCheckingDrug(true);
    setDrugResult(null);
    try {
       const desc = await apiClient.explainMedication(drugInput);
       setDrugResult(desc);
    } catch (e) {}
    setCheckingDrug(false);
  };

  const handleKnowledgeQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryInput.trim()) return;
    setLoadingQuery(true);
    setQueryResult(null);
    try {
      const res = await apiClient.getHealthKnowledge(queryInput);
      setQueryResult(res);
    } catch (e) {}
    setLoadingQuery(false);
  };

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !me) return;
    setUploading(true);
    setUploadSuccess(false);

    try {
      await apiClient.uploadRecord(me.id, uploadType, uploadFile);
      setUploadSuccess(true);
      setUploadFile(null);
      loadDashboardData(me.id);
      setTimeout(() => setUploadSuccess(false), 3000);
    } catch (e) {}
    setUploading(false);
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookSuccess(false);
    if (!selectedDoctorId || !appointmentTime) {
      setBookingError("Please specify doctor and time slot.");
      return;
    }

    try {
      // time in format: YYYY-MM-DD HH:MM
      const timeStr = appointmentTime.replace("T", " ");
      await apiClient.bookAppointment(Number(selectedDoctorId), timeStr, symptomsDesc, "Self-booked via dashboard");
      setBookSuccess(true);
      setSelectedDoctorId("");
      setAppointmentTime("");
      setSymptomsDesc("");
      loadDashboardData(me.id);
      setTimeout(() => setBookSuccess(false), 3000);
    } catch (e: any) {
      setBookingError(e.message || "Failed to book slot.");
    }
  };

  const startTelehealth = async (appId: number) => {
    try {
      const session = await apiClient.getTelemedicineSession(appId);
      setActiveSession(session);
    } catch (e) {}
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim() || !activeSession || !me) return;
    try {
      const chat = await apiClient.sendChatMessage(activeSession.appointment_id, me.name, chatInput);
      setActiveSession({
         ...activeSession,
         chat_transcript: chat
      });
      setChatInput("");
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
      {/* Top Navbar */}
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
          <span className="text-xs bg-sky-50 text-sky-700 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-sky-100 flex items-center gap-1">
             <Activity className="w-3.5 h-3.5" /> Patient Workspace
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{me.name}</p>
            <p className="text-xs text-slate-400 font-semibold">{me.tenant_name}</p>
          </div>
          <div className="w-10 h-10 bg-sky-100 rounded-xl flex items-center justify-center text-sky-600 font-bold border border-sky-200">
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

      {/* Main Container */}
      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 w-full">
        {/* Left 2 Columns: Core Content */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Welcome Alert */}
          <div className="bg-gradient-to-r from-sky-600 to-teal-600 rounded-3xl p-6 text-white shadow-xl shadow-sky-100 flex justify-between items-center relative overflow-hidden">
             <div className="z-10">
                <h2 className="text-2xl font-bold mb-1">Hi, {me.name}!</h2>
                <p className="text-sky-100/90 text-sm max-w-md">Your health dashboard is active. Triage symptoms, view reports, or connect for consultation.</p>
             </div>
             <Sparkles className="w-16 h-16 text-teal-300 opacity-20 absolute -right-2 -bottom-2 rotate-12" />
          </div>

          {/* AI Symptom Checker card */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
            <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
              <Brain className="w-5 h-5 text-sky-600" /> AI Symptom Checker & Specialty Navigator
            </h3>
            <p className="text-slate-500 text-xs mb-4">Input your present condition to get an immediate educational triage report.</p>
            
            <form onSubmit={handleSymptomCheck} className="flex gap-2.5 mb-4">
              <input 
                type="text" 
                value={symptomInput}
                onChange={(e) => setSymptomInput(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-sky-500"
                placeholder="Describe your symptoms e.g., sore throat, mild dry cough, low-grade fever..."
              />
              <button 
                type="submit" 
                disabled={checkingSymptom}
                className="bg-sky-600 text-white font-bold px-6 py-3 rounded-xl hover:bg-sky-700 transition-all text-sm disabled:opacity-50 shrink-0"
              >
                {checkingSymptom ? "Analyzing..." : "Triage Symptoms"}
              </button>
            </form>

            {symptomResult && (
              <div className="bg-sky-50/50 border border-sky-100/80 rounded-2xl p-5 animate-fade-in text-sm text-slate-700">
                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Severity Profile</span>
                    <p className={`font-bold mt-1 ${symptomResult.severity === 'High' ? 'text-red-600' : 'text-sky-700'}`}>{symptomResult.severity}</p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Urgency Level</span>
                    <p className="font-bold text-slate-800 mt-1">{symptomResult.urgency}</p>
                  </div>
                </div>

                <div className="mb-4">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Matching Conditions</span>
                  <div className="flex gap-1.5 flex-wrap mt-1.5">
                    {symptomResult.conditions.map((c: string, idx: number) => (
                      <span key={idx} className="bg-white border border-slate-200 px-3 py-1 rounded-full font-semibold text-xs">{c}</span>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Home Care Guidance</span>
                  <p className="mt-1 leading-relaxed">{symptomResult.home_care}</p>
                </div>

                {symptomResult.emergency_indicators && (
                  <div className="mb-4 bg-red-50 border border-red-100/60 p-3 rounded-xl text-xs text-red-800 flex gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block mb-0.5">Emergency Warnings</span>
                      <span>{symptomResult.emergency_indicators}</span>
                    </div>
                  </div>
                )}

                <div className="text-[10px] text-slate-400 italic bg-white p-2 rounded-lg border border-slate-100 mb-3">
                   {symptomResult.disclaimer}
                </div>

                {/* Doctor Matches Recommendation */}
                {matchedDoctors.length > 0 && (
                  <div className="border-t border-slate-200/60 pt-4 mt-3">
                     <h4 className="font-bold text-xs uppercase tracking-wide text-slate-500 mb-2">Recommended Specialists (AI Matched)</h4>
                     <div className="flex flex-col gap-2">
                       {matchedDoctors.slice(0, 2).map((match, idx) => (
                         <div key={idx} className="bg-white border border-slate-200 p-3 rounded-xl flex items-center justify-between shadow-sm">
                           <div>
                              <p className="font-bold text-slate-800 text-sm">{match.doctor.name}</p>
                              <p className="text-xs text-sky-600 font-semibold">{match.doctor.specialty} &bull; ${match.doctor.fee}</p>
                           </div>
                           <button 
                             onClick={() => {
                                setSelectedDoctorId(match.doctor.id);
                                const section = document.getElementById("book-form");
                                section?.scrollIntoView({ behavior: 'smooth' });
                             }}
                             className="text-xs bg-slate-900 text-white font-bold px-3 py-1.5 rounded-lg hover:bg-slate-800 transition-all flex items-center gap-1"
                           >
                              Choose Doctor <ChevronRight className="w-3.5 h-3.5" />
                           </button>
                         </div>
                       ))}
                     </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Appointments list */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                   <Calendar className="w-5 h-5 text-sky-600" /> Upcoming Consultations
                </h3>
             </div>
             
             {appointments.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-slate-200 rounded-2xl text-slate-400 font-semibold text-sm">
                   No appointments listed. Book a consultation slot.
                </div>
             ) : (
                <div className="flex flex-col gap-3">
                  {appointments.map((app) => (
                    <div key={app.id} className="border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-slate-50 transition-all bg-white shadow-sm">
                      <div className="flex gap-3">
                        <div className="w-12 h-12 bg-sky-50 text-sky-600 rounded-xl flex items-center justify-center font-bold">
                           {app.doctor_name.replace("Dr. ", "").substring(0,2).toUpperCase()}
                        </div>
                        <div>
                           <p className="font-bold text-slate-800 text-sm">{app.doctor_name}</p>
                           <p className="text-xs text-slate-400 font-semibold">{app.doctor_specialty}</p>
                           <p className="text-xs font-semibold text-slate-500 mt-1 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> {app.appointment_time}
                           </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {app.status === "scheduled" ? (
                          <>
                            <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-full uppercase tracking-wider">Scheduled</span>
                            <button 
                              onClick={() => startTelehealth(app.id)}
                              className="bg-sky-600 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 hover:bg-sky-700 transition-all"
                            >
                              <Video className="w-3.5 h-3.5" /> Start Consult
                            </button>
                            <button 
                              onClick={async () => {
                                 await apiClient.cancelAppointment(app.id);
                                 loadDashboardData(me.id);
                              }}
                              className="text-xs text-red-500 font-semibold hover:bg-red-50 px-2.5 py-1.5 rounded-lg"
                            >
                               Cancel
                            </button>
                          </>
                        ) : app.status === "completed" ? (
                           <>
                             <span className="text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider">Completed</span>
                             <button 
                               onClick={() => startTelehealth(app.id)}
                               className="text-xs border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5"
                             >
                               <FileText className="w-3.5 h-3.5" /> View Session
                             </button>
                           </>
                        ) : (
                           <span className="text-xs font-semibold bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-full uppercase tracking-wider">Cancelled</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
             )}
          </div>
        </div>

        {/* Right 1 Column: Sidebar actions */}
        <div className="flex flex-col gap-6">
          
          {/* Appointment Booking Center */}
          <div id="book-form" className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                <Calendar className="w-5 h-5 text-sky-600" /> Book Consultation
             </h3>
             {bookSuccess && (
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-3 rounded-xl mb-4 text-center">
                   Appointment booked successfully!
                </div>
             )}
             {bookingError && (
                <div className="bg-red-50 border border-red-100 text-red-800 text-xs p-3 rounded-xl mb-4 text-center">
                   {bookingError}
                </div>
             )}
             <form onSubmit={handleBookAppointment} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                   <label className="text-xs font-semibold text-slate-500">Choose Doctor</label>
                   <select 
                     value={selectedDoctorId}
                     onChange={(e) => setSelectedDoctorId(e.target.value)}
                     className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                     required
                   >
                     <option value="">Select Specialty Doctor</option>
                     {doctorsList.map((d) => (
                       <option key={d.id} value={d.id}>{d.name} ({d.specialty})</option>
                     ))}
                   </select>
                </div>
                <div className="flex flex-col gap-1">
                   <label className="text-xs font-semibold text-slate-500">Select Date & Time</label>
                   <input 
                     type="datetime-local" 
                     value={appointmentTime}
                     onChange={(e) => setAppointmentTime(e.target.value)}
                     className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                     required 
                   />
                </div>
                <div className="flex flex-col gap-1">
                   <label className="text-xs font-semibold text-slate-500">Describe Symptoms</label>
                   <textarea 
                     rows={2}
                     value={symptomsDesc}
                     onChange={(e) => setSymptomsDesc(e.target.value)}
                     className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                     placeholder="Chest tightness, headache..."
                   />
                </div>
                <button 
                  type="submit"
                  className="bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all text-xs flex justify-center items-center gap-1.5"
                >
                  Book Appointment Slot
                </button>
             </form>
          </div>

          {/* Medical Records Center */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                <FileText className="w-5 h-5 text-sky-600" /> Medical Report Analyzer
             </h3>
             <p className="text-slate-500 text-xs mb-3">Upload PDF blood reports or imaging summaries for simple explanations.</p>

             {uploadSuccess && (
                <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-2.5 rounded-xl mb-3 text-center">
                   Report uploaded and analyzed successfully!
                </div>
             )}

             <form onSubmit={handleFileUpload} className="flex flex-col gap-3">
                <div className="flex gap-2">
                   <select 
                     value={uploadType}
                     onChange={(e) => setUploadType(e.target.value)}
                     className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                   >
                     <option value="report">Lab Report</option>
                     <option value="prescription">Prescription</option>
                     <option value="summary">Discharge Paper</option>
                   </select>
                </div>
                
                <input 
                  type="file"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="text-xs border border-dashed border-slate-200 p-3 rounded-xl bg-slate-50 cursor-pointer"
                  required
                />
                
                <button 
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold py-2.5 rounded-xl disabled:opacity-50 transition-all flex items-center justify-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" /> {uploading ? "Uploading..." : "Upload & Analyze"}
                </button>
             </form>

             <hr className="border-slate-100 my-4" />

             {/* Records List */}
             <div className="flex flex-col gap-2">
                <p className="font-bold text-xs uppercase tracking-wide text-slate-400">My Scans & Summaries</p>
                {records.length === 0 ? (
                  <p className="text-xs text-slate-400 font-semibold italic">No documents uploaded.</p>
                ) : (
                  <div className="flex flex-col gap-2.5 max-h-56 overflow-y-auto pr-1">
                    {records.map((r) => (
                      <div key={r.id} className="bg-slate-50/70 border border-slate-100 p-3 rounded-xl text-xs">
                        <div className="flex justify-between items-center font-bold mb-1">
                           <span className="text-slate-800 truncate max-w-36 flex items-center gap-1.5">
                              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-500" /> {r.file_name}
                           </span>
                           <span className="text-[10px] bg-sky-50 text-sky-600 px-2 py-0.5 rounded-full">{r.record_type}</span>
                        </div>
                        <p className="text-slate-500 text-[11px] leading-relaxed mt-1">{r.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
             </div>
          </div>

          {/* Health knowledge assistant card */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                <Brain className="w-5 h-5 text-sky-600" /> Health Knowledge Helper
             </h3>
             <form onSubmit={handleKnowledgeQuery} className="flex gap-1.5 mb-3">
                <input 
                  type="text" 
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-sky-500"
                  placeholder="Ask about Diabetes, BP..."
                />
                <button 
                  type="submit"
                  disabled={loadingQuery}
                  className="bg-slate-900 text-white text-xs font-bold px-3 rounded-xl"
                >
                   Ask
                </button>
             </form>
             {queryResult && (
                <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-700 animate-fade-in">
                   <p className="font-bold text-sky-700 mb-1">Overview:</p>
                   <p className="mb-2 leading-relaxed">{queryResult.explanation}</p>
                   <p className="font-bold text-sky-700 mb-0.5">Symptoms:</p>
                   <ul className="list-disc pl-4 mb-2">
                     {queryResult.symptoms.slice(0,3).map((s: string, i: number) => <li key={i}>{s}</li>)}
                   </ul>
                   <p className="font-bold text-sky-700 mb-0.5">Prevention:</p>
                   <p className="italic">{queryResult.prevention.join(", ")}</p>
                </div>
             )}
          </div>
        </div>
      </main>

      {/* TELEMEDICINE WEBTRC SIMULATOR MODAL */}
      {activeSession && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[580px] border border-slate-200">
              
              {/* Left Column: Simulated WebRTC Video Grid */}
              <div className="flex-1 bg-slate-950 p-4 flex flex-col justify-between relative text-white">
                 <div className="flex justify-between items-center z-10">
                    <span className="text-xs bg-red-500/80 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 pulse-green">
                       &bull; Live Call (RTC Link Active)
                    </span>
                    <span className="text-xs bg-slate-800/80 px-2.5 py-1 rounded-full font-bold">15:04 mins</span>
                 </div>

                 {/* Video Avatars */}
                 <div className="flex-1 flex items-center justify-center relative">
                    {/* Doctor Video box */}
                    <div className="w-full h-full max-h-80 bg-slate-900 rounded-2xl flex items-center justify-center text-slate-500 border border-slate-800 overflow-hidden relative">
                       <span className="font-bold text-slate-400 flex flex-col items-center gap-2">
                          <Video className="w-8 h-8 text-sky-500" /> Simulated Video: {appointments.find(a => a.id === activeSession.appointment_id)?.doctor_name || "Doctor"}
                       </span>
                       <div className="absolute bottom-3 left-3 bg-slate-950/80 px-3 py-1 rounded-lg text-xs font-semibold text-white">
                           Physician Video Source
                       </div>
                    </div>

                    {/* Patient PIP Self Video box */}
                    <div className="absolute right-3 bottom-3 w-28 h-36 bg-slate-800 rounded-xl border-2 border-sky-500 flex items-center justify-center text-slate-600 text-xs shadow-md">
                       Self View
                    </div>
                 </div>

                 {/* Audio Video Controls */}
                 <div className="flex justify-center gap-3 z-10">
                    <button className="bg-slate-800 hover:bg-slate-700 p-2.5 rounded-full text-white text-xs font-bold px-4">Mute Mic</button>
                    <button className="bg-slate-800 hover:bg-slate-700 p-2.5 rounded-full text-white text-xs font-bold px-4">Stop Cam</button>
                    <button 
                      onClick={() => setActiveSession(null)}
                      className="bg-red-600 hover:bg-red-500 p-2.5 rounded-full text-white text-xs font-bold px-6"
                    >
                       Hang Up Call
                    </button>
                 </div>
              </div>

              {/* Right Column: Chat Consultation panel */}
              <div className="w-full md:w-80 border-l border-slate-200 flex flex-col justify-between bg-slate-50">
                 <div className="p-4 border-b border-slate-200 bg-white flex justify-between items-center">
                    <div>
                       <h4 className="font-bold text-slate-800 text-sm">Consultation Room</h4>
                       <p className="text-[10px] text-slate-400 font-semibold">Active text channel</p>
                    </div>
                    <button onClick={() => setActiveSession(null)} className="text-xs text-slate-400 font-bold hover:text-slate-600">Close</button>
                 </div>

                 {/* Chat log transcript */}
                 <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 text-xs max-h-80 md:max-h-none">
                    {activeSession.chat_transcript.length === 0 ? (
                       <p className="text-slate-400 font-semibold italic text-center py-6">No chat messages. Introduce your queries.</p>
                    ) : (
                       activeSession.chat_transcript.map((chat: any, idx: number) => (
                         <div key={idx} className={`flex flex-col ${chat.sender === me.name ? "items-end" : "items-start"}`}>
                           <span className="text-[9px] text-slate-400 font-bold mb-0.5">{chat.sender}</span>
                           <div className={`p-2.5 rounded-2xl max-w-[90%] font-semibold leading-relaxed ${chat.sender === me.name ? "bg-sky-600 text-white rounded-tr-none" : "bg-white border border-slate-200 text-slate-700 rounded-tl-none"}`}>
                              {chat.message}
                           </div>
                         </div>
                       ))
                    )}
                 </div>

                 {/* Prescriptions and Clinical updates warning */}
                 {activeSession.prescription_approved && (
                    <div className="bg-teal-50 border-y border-teal-100 p-3 text-xs text-teal-800 flex flex-col gap-1">
                       <span className="font-bold flex items-center gap-1"><CheckCircle className="w-4 h-4 text-teal-600" /> Prescription Approved:</span>
                       <span className="italic block bg-white p-1 rounded border border-teal-100">{activeSession.prescription_draft}</span>
                    </div>
                 )}

                 {/* Input form */}
                 <div className="p-3 bg-white border-t border-slate-200 flex gap-2">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") sendChatMessage(); }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-xs focus:outline-none focus:border-sky-500"
                      placeholder="Type message..."
                    />
                    <button 
                      onClick={sendChatMessage}
                      className="bg-slate-900 text-white font-bold px-3 rounded-xl text-xs hover:bg-slate-800"
                    >
                       Send
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
