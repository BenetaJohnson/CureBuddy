"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Heart, 
  Users, 
  Calendar, 
  BookOpen, 
  FileText, 
  Brain, 
  MessageSquare, 
  Video, 
  LogOut, 
  CheckCircle, 
  ChevronRight, 
  Activity, 
  ArrowRight,
  Upload,
  Search,
  Check,
  AlertCircle
} from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function DoctorDashboard() {
  const [me, setMe] = useState<any>(null);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [selectedPatientId, setSelectedPatientId] = useState<number | null>(null);
  const [patientRecords, setPatientRecords] = useState<any[]>([]);
  const [patientsList, setPatientsList] = useState<any[]>([]);

  // AI Assistant States
  const [clinicalQuery, setClinicalQuery] = useState("");
  const [clinicalResult, setClinicalResult] = useState<any>(null);
  const [loadingClinical, setLoadingClinical] = useState(false);

  // RAG States
  const [ragQuery, setRagQuery] = useState("");
  const [ragResult, setRagResult] = useState<any>(null);
  const [loadingRAG, setLoadingRAG] = useState(false);
  const [ragDocsList, setRagDocsList] = useState<any[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadDocType, setUploadDocType] = useState("guideline");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Telehealth Active Session
  const [activeSession, setActiveSession] = useState<any>(null);
  const [chatInput, setChatInput] = useState("");
  
  // Prescription builder state
  const [prescSymptoms, setPrescSymptoms] = useState("");
  const [prescNotes, setPrescNotes] = useState("");
  const [prescDraft, setPrescDraft] = useState("");
  const [loadingPresc, setLoadingPresc] = useState(false);

  // Doctor availability state
  const [availSlots, setAvailSlots] = useState<string[]>([]);

  useEffect(() => {
    const checkMe = async () => {
      const u = await apiClient.getMe();
      if (!u || u.role !== "doctor") {
         window.location.href = "/auth/login";
         return;
      }
      setMe(u);
      setAvailSlots(u.availability?.slots || []);
      loadDashboardData();
    };
    checkMe();
  }, []);

  const loadDashboardData = async () => {
     try {
       const apps = await apiClient.getMyAppointments();
       setAppointments(apps);

       const docs = await apiClient.getDocuments();
       setRagDocsList(docs);

       // Retrieve patients list
       const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
       const pats = users.filter((x: any) => x.role === "patient");
       setPatientsList(pats);
     } catch (e) {}
  };

  const handlePatientSelect = async (patientId: number) => {
     setSelectedPatientId(patientId);
     try {
       const recs = await apiClient.getPatientRecords(patientId);
       setPatientRecords(recs);
     } catch (e) {}
  };

  const handleClinicalQuery = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!clinicalQuery.trim()) return;
     setLoadingClinical(true);
     setClinicalResult(null);
     try {
       const res = await apiClient.clinicalAssistant(clinicalQuery);
       setClinicalResult(res);
     } catch (e) {}
     setLoadingClinical(false);
  };

  const handleRAGSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQuery.trim()) return;
    setLoadingRAG(true);
    setRagResult(null);
    try {
      const res = await apiClient.queryGuidelines(ragQuery);
      setRagResult(res);
    } catch (e) {}
    setLoadingRAG(false);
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
     } catch (e) {}
     setUploading(false);
  };

  // Start Simulated video consult
  const startConsult = async (appId: number) => {
     try {
        const session = await apiClient.getTelemedicineSession(appId);
        setActiveSession(session);
        setPrescDraft(session.prescription_draft || "");
        
        // Populate symptom draft inputs
        const targetApp = appointments.find(a => a.id === appId);
        if (targetApp) {
           setPrescSymptoms(targetApp.symptoms || "");
        }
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

  const generatePrescriptionDraft = async () => {
    setLoadingPresc(true);
    try {
      const draft = await apiClient.prescriptionDraft(prescSymptoms, prescNotes);
      const textDraft = draft.medications.map((m: any) => `- ${m.name} (${m.dosage}) for ${m.duration}`).join("\n") + `\n\nInstructions: ${draft.instructions}`;
      setPrescDraft(textDraft);
      
      await apiClient.updatePrescriptionDraft(activeSession.appointment_id, textDraft);
    } catch (e) {}
    setLoadingPresc(false);
  };

  const approvePrescription = async () => {
     if (!activeSession) return;
     try {
       await apiClient.updatePrescriptionDraft(activeSession.appointment_id, prescDraft);
       await apiClient.approvePrescription(activeSession.appointment_id);
       setActiveSession(null);
       loadDashboardData();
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
      {/* Navbar Header */}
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
          <span className="text-xs bg-teal-50 text-teal-700 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-teal-100 flex items-center gap-1">
             <Activity className="w-3.5 h-3.5" /> Doctor Workspace
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{me.name}</p>
            <p className="text-xs text-slate-400 font-semibold">{me.tenant_name} &bull; {me.specialty}</p>
          </div>
          <div className="w-10 h-10 bg-teal-100 rounded-xl flex items-center justify-center text-teal-600 font-bold border border-teal-200">
             {me.name.replace("Dr. ", "").substring(0, 2).toUpperCase()}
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

      {/* Main content grid */}
      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 w-full">
        {/* Left 2 Columns: Patients & Appointments */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {/* Dashboard Summary alert */}
          <div className="bg-gradient-to-r from-teal-600 to-sky-600 rounded-3xl p-6 text-white shadow-xl shadow-teal-100 flex justify-between items-center relative overflow-hidden">
             <div>
                <h2 className="text-2xl font-bold mb-1">Welcome, {me.name}</h2>
                <p className="text-teal-100/90 text-sm max-w-md">Manage clinical slots, consult telemedicine queues, and analyze cases with decision support assistants.</p>
             </div>
             <Activity className="w-20 h-20 text-sky-300 opacity-20 absolute -right-4 -bottom-4 rotate-12" />
          </div>

          {/* Appointments Queue */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                <Calendar className="w-5 h-5 text-teal-600" /> Today's Consultations Queue
             </h3>
             {appointments.length === 0 ? (
                <p className="text-sm text-slate-400 italic text-center py-6 border border-dashed border-slate-200 rounded-2xl">No appointments requested today.</p>
             ) : (
                <div className="flex flex-col gap-3">
                   {appointments.map((app) => (
                      <div key={app.id} className="border border-slate-100 rounded-2xl p-4 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-50/50 hover:bg-slate-50 transition-all shadow-sm">
                         <div>
                            <p className="font-bold text-slate-800 text-sm">{app.patient_name}</p>
                            <p className="text-xs text-slate-400 font-semibold">Time: {app.appointment_time}</p>
                            {app.symptoms && <p className="text-xs text-slate-500 font-medium italic mt-1">Symptoms: "{app.symptoms}"</p>}
                         </div>
                         <div className="flex items-center gap-2">
                            {app.status === "scheduled" ? (
                               <>
                                 <button 
                                   onClick={() => startConsult(app.id)}
                                   className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all shadow-sm"
                                 >
                                    <Video className="w-3.5 h-3.5" /> Start Consult
                                 </button>
                                 <button 
                                    onClick={async () => {
                                      await apiClient.cancelAppointment(app.id);
                                      loadDashboardData();
                                    }}
                                    className="text-xs text-red-500 hover:bg-red-50 px-2 py-1 rounded-lg"
                                 >
                                    Cancel
                                 </button>
                               </>
                            ) : app.status === "completed" ? (
                               <span className="text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full uppercase tracking-wider">Completed</span>
                            ) : (
                               <span className="text-xs font-semibold bg-red-50 text-red-700 border border-red-100 px-2 py-0.5 rounded-full uppercase tracking-wider">Cancelled</span>
                            )}
                         </div>
                      </div>
                   ))}
                </div>
             )}
          </div>

          {/* Patient Directory Roster */}
          <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
             <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                <Users className="w-5 h-5 text-teal-600" /> Patient Records Directory
             </h3>
             <div className="grid sm:grid-cols-3 gap-4">
                {/* Patient Roster column */}
                <div className="sm:col-span-1 border-r border-slate-100 pr-3 flex flex-col gap-2 max-h-72 overflow-y-auto">
                   {patientsList.map((p) => (
                      <button 
                        key={p.id}
                        onClick={() => handlePatientSelect(p.id)}
                        className={`text-left p-2.5 rounded-xl text-xs font-semibold transition-all ${selectedPatientId === p.id ? "bg-teal-50 text-teal-700 border border-teal-100 shadow-sm" : "hover:bg-slate-50 text-slate-600"}`}
                      >
                         {p.name}
                      </button>
                   ))}
                </div>
                {/* Patient details column */}
                <div className="sm:col-span-2">
                   {selectedPatientId ? (
                      <div className="flex flex-col gap-3 animate-fade-in">
                         <div className="flex justify-between items-center bg-slate-50 p-3 rounded-2xl">
                            <span className="font-bold text-sm text-slate-800">
                               {patientsList.find(x => x.id === selectedPatientId)?.name}
                            </span>
                            <span className="text-[10px] text-slate-400">ID: {selectedPatientId}</span>
                         </div>
                         
                         {/* Patient medical files */}
                         <div className="flex flex-col gap-2">
                            <p className="font-bold text-xs uppercase tracking-wide text-slate-400">Uploaded Lab Panels</p>
                            {patientRecords.length === 0 ? (
                               <p className="text-xs text-slate-400 italic">No lab reports found for this patient.</p>
                            ) : (
                               <div className="flex flex-col gap-2.5">
                                  {patientRecords.map((r) => (
                                     <div key={r.id} className="border border-slate-100 p-3 rounded-xl text-xs bg-white shadow-sm">
                                        <div className="flex justify-between items-center mb-1 font-semibold text-slate-700">
                                           <span>{r.file_name}</span>
                                           <span className="text-[10px] bg-slate-50 px-2 py-0.5 rounded">{r.record_type}</span>
                                        </div>
                                        <p className="text-slate-500 text-[11px] leading-relaxed italic">{r.summary}</p>
                                     </div>
                                  ))}
                               </div>
                            )}
                         </div>
                      </div>
                   ) : (
                      <p className="text-xs text-slate-400 italic py-12 text-center">Select a patient from the left roster to view laboratory histories and diagnostic files.</p>
                   )}
                </div>
             </div>
          </div>
        </div>

        {/* Right 1 Column: Decision support and RAG */}
        <div className="flex flex-col gap-6">
           {/* Doctor Availability editor */}
           <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h3 className="text-base font-bold mb-3 flex items-center gap-1.5 text-slate-800">
                 <Calendar className="w-4.5 h-4.5 text-teal-600" /> Active Schedule Slots
              </h3>
              <div className="flex gap-2 flex-wrap mb-3">
                 {availSlots.map((slot, idx) => (
                   <span key={idx} className="bg-slate-50 border border-slate-200 text-slate-700 text-xs px-2.5 py-1 rounded-lg font-bold flex items-center gap-1">
                      {slot}
                      <button 
                        onClick={() => {
                           const remaining = availSlots.filter(s => s !== slot);
                           setAvailSlots(remaining);
                        }}
                        className="text-red-400 hover:text-red-600 ml-1"
                      >
                         &times;
                      </button>
                   </span>
                 ))}
              </div>
              <div className="flex gap-1.5">
                 <input 
                   type="text" 
                   id="slot-input"
                   placeholder="13:30, 18:00..."
                   className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:outline-none" 
                 />
                 <button 
                   onClick={() => {
                      const input = document.getElementById("slot-input") as HTMLInputElement;
                      if (input?.value.trim() && !availSlots.includes(input.value.trim())) {
                         setAvailSlots([...availSlots, input.value.trim()]);
                         input.value = "";
                      }
                   }}
                   className="bg-slate-900 text-white text-xs font-bold px-3.5 rounded-lg"
                 >
                    Add
                 </button>
              </div>
           </div>

           {/* AI Clinical Assistant Panel */}
           <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                 <Brain className="w-5 h-5 text-teal-600" /> AI Clinical Decision Advisor
              </h3>
              <p className="text-slate-500 text-xs mb-3">Lookup guideline references or request clinical differentials in real-time.</p>
              
              <form onSubmit={handleClinicalQuery} className="flex gap-2 mb-3">
                 <input 
                   type="text"
                   value={clinicalQuery}
                   onChange={(e) => setClinicalQuery(e.target.value)}
                   className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-sky-500"
                   placeholder="e.g. Differential diagnoses for chest pain..."
                 />
                 <button 
                   type="submit"
                   disabled={loadingClinical}
                   className="bg-slate-900 text-white text-xs font-bold px-4 rounded-xl shrink-0"
                 >
                    {loadingClinical ? "..." : "Ask"}
                 </button>
              </form>

              {clinicalResult && (
                 <div className="bg-teal-50/40 border border-teal-100 rounded-2xl p-4 text-xs text-slate-700 animate-fade-in">
                    <div className="mb-2.5">
                       <span className="font-bold text-teal-800 block mb-0.5">Differential Diagnoses:</span>
                       <ul className="list-disc pl-4 space-y-0.5">
                          {clinicalResult.differential_diagnoses.map((d: string, i: number) => <li key={i}>{d}</li>)}
                       </ul>
                    </div>
                    <div className="mb-2.5">
                       <span className="font-bold text-teal-800 block mb-0.5">Decision Advice:</span>
                       <p className="leading-relaxed">{clinicalResult.decision_support_advice}</p>
                    </div>
                    <div>
                       <span className="font-bold text-teal-800 block mb-0.5">Clinical References:</span>
                       <p className="italic text-slate-500">{clinicalResult.clinical_references.join(", ")}</p>
                    </div>
                 </div>
              )}
           </div>

           {/* Medical RAG search panel */}
           <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold mb-3 flex items-center gap-2 text-slate-800">
                 <BookOpen className="w-5 h-5 text-teal-600" /> RAG Guidelines Lookup
              </h3>
              <p className="text-slate-500 text-xs mb-3">Search organizational PDFs, guidelines, and textbooks indexed in FAISS.</p>
              
              <form onSubmit={handleRAGSearch} className="flex gap-2 mb-3">
                 <input 
                   type="text"
                   value={ragQuery}
                   onChange={(e) => setRagQuery(e.target.value)}
                   className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-sky-500"
                   placeholder="Search guidelines..."
                 />
                 <button 
                   type="submit"
                   disabled={loadingRAG}
                   className="bg-slate-900 text-white text-xs font-bold px-4 rounded-xl shrink-0"
                 >
                    {loadingRAG ? "..." : "Search"}
                 </button>
              </form>

              {ragResult && (
                 <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-700 animate-fade-in mb-3">
                    <p className="leading-relaxed mb-2">{ragResult.answer}</p>
                    {ragResult.citations.length > 0 && (
                       <div className="border-t border-slate-200 pt-2 mt-2">
                          <span className="font-bold block text-[10px] text-slate-400 mb-1">Citations:</span>
                          {ragResult.citations.map((c: any, i: number) => (
                             <div key={i} className="text-[10px] text-slate-500 font-semibold mb-0.5">
                                [{c.id}] {c.file_name} - <em>{c.document_type}</em>
                             </div>
                          ))}
                       </div>
                    )}
                 </div>
              )}

              {/* Guideline uploads */}
              <hr className="border-slate-100 my-4" />
              <p className="font-bold text-xs uppercase tracking-wide text-slate-400 mb-2">Upload Guideline PDF</p>
              {uploadSuccess && (
                 <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-2 rounded-xl mb-2 text-center">
                    Guidelines indexed in FAISS successfully!
                 </div>
              )}
              <form onSubmit={handleRAGUpload} className="flex flex-col gap-2.5">
                 <select 
                   value={uploadDocType}
                   onChange={(e) => setUploadDocType(e.target.value)}
                   className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                 >
                    <option value="guideline">Clinical Guideline</option>
                    <option value="protocol">Treatment Protocol</option>
                    <option value="sop">SOP Manual</option>
                    <option value="paper">Research Paper</option>
                 </select>
                 <input 
                   type="file" 
                   onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                   className="text-[10px] border border-dashed border-slate-200 p-2 rounded-lg"
                   required
                 />
                 <button 
                   type="submit"
                   disabled={uploading || !uploadFile}
                   className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold py-2 rounded-xl flex justify-center items-center gap-1"
                 >
                    <Upload className="w-3.5 h-3.5" /> {uploading ? "Indexing..." : "Index File"}
                 </button>
              </form>
           </div>
        </div>
      </main>

      {/* TELEMEDICINE CONSULTATION ROOM MODAL */}
      {activeSession && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row h-[600px] border border-slate-200">
              
              {/* Left Side: WebRTC grid */}
              <div className="flex-1 bg-slate-950 p-4 flex flex-col justify-between relative text-white">
                 <div className="flex justify-between items-center z-10">
                    <span className="text-xs bg-red-500/80 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 pulse-green">
                       &bull; Live Call (RTC Link Active)
                    </span>
                    <span className="text-xs bg-slate-800/80 px-2.5 py-1 rounded-full font-bold">15:04 mins</span>
                 </div>

                 {/* Video Avatars */}
                 <div className="flex-1 flex items-center justify-center relative">
                    <div className="w-full h-full max-h-80 bg-slate-900 rounded-2xl flex items-center justify-center text-slate-500 border border-slate-800 overflow-hidden relative">
                       <span className="font-bold text-slate-400 flex flex-col items-center gap-2">
                          <Video className="w-8 h-8 text-teal-500" /> Simulated Video: {appointments.find(a => a.id === activeSession.appointment_id)?.patient_name || "Patient"}
                       </span>
                       <div className="absolute bottom-3 left-3 bg-slate-950/80 px-3 py-1 rounded-lg text-xs font-semibold text-white">
                           Patient Video Source
                       </div>
                    </div>
                    {/* Doctor PIP */}
                    <div className="absolute right-3 bottom-3 w-28 h-36 bg-slate-800 rounded-xl border-2 border-teal-500 flex items-center justify-center text-slate-600 text-xs shadow-md">
                       Self View
                    </div>
                 </div>

                 {/* Controls */}
                 <div className="flex justify-center gap-3 z-10">
                    <button className="bg-slate-800 hover:bg-slate-700 p-2.5 rounded-full text-xs font-bold px-4">Mute Mic</button>
                    <button className="bg-slate-800 hover:bg-slate-700 p-2.5 rounded-full text-xs font-bold px-4">Stop Cam</button>
                    <button 
                      onClick={() => setActiveSession(null)}
                      className="bg-red-600 hover:bg-red-500 p-2.5 rounded-full text-xs font-bold px-6"
                    >
                       Hang Up Call
                    </button>
                 </div>
              </div>

              {/* Middle Column: Chat Room */}
              <div className="w-full md:w-72 border-l border-slate-200 flex flex-col justify-between bg-slate-50">
                 <div className="p-4 border-b border-slate-200 bg-white">
                    <h4 className="font-bold text-slate-800 text-sm">Consultation Room</h4>
                    <p className="text-[10px] text-slate-400 font-semibold">Active text channel</p>
                 </div>

                 {/* Message Stream */}
                 <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 text-xs max-h-48 md:max-h-none">
                    {activeSession.chat_transcript.length === 0 ? (
                       <p className="text-slate-400 font-semibold italic text-center py-6">No chat messages yet.</p>
                    ) : (
                       activeSession.chat_transcript.map((chat: any, idx: number) => (
                         <div key={idx} className={`flex flex-col ${chat.sender === me.name ? "items-end" : "items-start"}`}>
                           <span className="text-[9px] text-slate-400 font-bold mb-0.5">{chat.sender}</span>
                           <div className={`p-2.5 rounded-2xl max-w-[90%] font-semibold leading-relaxed ${chat.sender === me.name ? "bg-teal-600 text-white rounded-tr-none" : "bg-white border border-slate-200 text-slate-700 rounded-tl-none"}`}>
                              {chat.message}
                           </div>
                         </div>
                       ))
                    )}
                 </div>

                 <div className="p-3 bg-white border-t border-slate-200 flex gap-2">
                    <input 
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") sendChatMessage(); }}
                      className="flex-1 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 text-xs focus:outline-none"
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

              {/* Right Column: AI Prescription & Notes Helper */}
              <div className="w-full md:w-80 border-l border-slate-200 flex flex-col justify-between bg-white">
                 <div className="p-4 border-b border-slate-200">
                    <h4 className="font-bold text-slate-800 text-sm">Clinical Builder</h4>
                    <p className="text-[10px] text-slate-400 font-semibold">AI Assistant & Prescriptions</p>
                 </div>

                 <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4 text-xs">
                    {/* AI Prescription generator */}
                    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col gap-3">
                       <span className="font-bold text-slate-800 flex items-center gap-1.5"><Brain className="w-4 h-4 text-sky-500" /> AI Prescription Assistant</span>
                       
                       <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400">Symptoms Triage Context</label>
                          <input 
                            type="text" 
                            value={prescSymptoms}
                            onChange={(e) => setPrescSymptoms(e.target.value)}
                            className="bg-white px-2 py-1.5 border rounded-lg text-xs" 
                          />
                       </div>

                       <div className="flex flex-col gap-1">
                          <label className="text-[9px] font-bold text-slate-400">Doctor's Consultation Notes</label>
                          <textarea 
                            rows={2} 
                            value={prescNotes}
                            onChange={(e) => setPrescNotes(e.target.value)}
                            className="bg-white px-2 py-1.5 border rounded-lg text-xs"
                            placeholder="Mild pharyngitis signs, prescribe amoxicillin..."
                          />
                       </div>

                       <button 
                         onClick={generatePrescriptionDraft}
                         disabled={loadingPresc}
                         className="bg-slate-900 text-white font-bold py-1.5 rounded-lg text-xs hover:bg-slate-800 transition-all flex justify-center items-center gap-1"
                       >
                          {loadingPresc ? "Drafting..." : "Draft Prescription"}
                       </button>
                    </div>

                    {/* Prescription Textbox */}
                    <div className="flex flex-col gap-1.5 flex-1">
                       <label className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-teal-600" /> Active Prescription Draft
                       </label>
                       <textarea 
                         rows={5} 
                         value={prescDraft}
                         onChange={(e) => setPrescDraft(e.target.value)}
                         className="w-full p-3 border border-slate-200 bg-slate-50/50 rounded-xl text-xs flex-1 focus:outline-none"
                         placeholder="Prescriptions details..."
                       />
                       <span className="text-[9px] text-slate-400 italic">Verify and approve. Approved prescriptions are locked and visible to patients immediately.</span>
                    </div>
                 </div>

                 <div className="p-3 border-t border-slate-200">
                    <button 
                      onClick={approvePrescription}
                      disabled={!prescDraft}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl text-xs flex justify-center items-center gap-1.5 disabled:opacity-50"
                    >
                       <Check className="w-4 h-4" /> Verify & Approve Prescription
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
