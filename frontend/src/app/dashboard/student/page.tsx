"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Heart, 
  BookOpen, 
  Brain, 
  GraduationCap, 
  HelpCircle, 
  FileText, 
  Activity, 
  Send, 
  RotateCcw, 
  CheckCircle, 
  XCircle, 
  ChevronRight, 
  ChevronLeft, 
  Sparkles,
  LogOut,
  Upload,
  BookMarked
} from "lucide-react";
import { apiClient } from "@/app/apiClient";

export default function StudentDashboard() {
  const [me, setMe] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"tutor" | "simulator" | "quiz" | "flashcards" | "rag">("tutor");

  // AI Tutor states
  const [tutorQuery, setTutorQuery] = useState("");
  const [tutorComplexity, setTutorComplexity] = useState("Intermediate");
  const [tutorResponse, setTutorResponse] = useState<any>(null);
  const [loadingTutor, setLoadingTutor] = useState(false);

  // Case Simulator states
  const [chatHistory, setChatHistory] = useState<any[]>([
     { role: "assistant", message: "Patient Arthur enters the room. He looks anxious, rubbing his chest. You may begin the clinical interview." }
  ]);
  const [simInput, setSimInput] = useState("");
  const [simLoading, setSimLoading] = useState(false);
  const [evaluation, setEvaluation] = useState<any>(null);

  // Quiz Engine states
  const [quizTopic, setQuizTopic] = useState("Cardiovascular Physiology");
  const [quizzesList, setQuizzesList] = useState<any[]>([]);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: number }>({});
  const [showExplanations, setShowExplanations] = useState<{ [key: number]: boolean }>({});

  // Flashcards states
  const [flashcardTopic, setFlashcardTopic] = useState("Neurological Pathways");
  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  // RAG States
  const [ragQuery, setRagQuery] = useState("");
  const [ragResult, setRagResult] = useState<any>(null);
  const [loadingRAG, setLoadingRAG] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [ragDocsList, setRagDocsList] = useState<any[]>([]);

  useEffect(() => {
    const checkMe = async () => {
      const u = await apiClient.getMe();
      if (!u || u.role !== "student") {
         window.location.href = "/auth/login";
         return;
      }
      setMe(u);
      loadRAGDocs();
    };
    checkMe();
  }, []);

  const loadRAGDocs = async () => {
    try {
      const list = await apiClient.getDocuments();
      setRagDocsList(list);
    } catch(e) {}
  };

  const handleTutorSearch = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!tutorQuery.trim()) return;
     setLoadingTutor(true);
     setTutorResponse(null);
     try {
       const res = await apiClient.studentTutor(tutorQuery, tutorComplexity);
       setTutorResponse(res);
     } catch (e) {}
     setLoadingTutor(false);
  };

  const handleSimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!simInput.trim() || simLoading) return;
    
    const nextHistory = [...chatHistory, { role: "user", message: simInput }];
    setChatHistory(nextHistory);
    setSimInput("");
    setSimLoading(true);

    try {
       // Package history format matching simulator requirements
       const res = await apiClient.simulatePatient(
         nextHistory.map(h => ({ sender: h.role === 'user' ? 'student' : 'patient', message: h.message })),
         simInput
       );
       if (res.is_patient_reply) {
         setChatHistory([...nextHistory, { role: "assistant", message: res.patient_message }]);
       }
    } catch (e) {}
    setSimLoading(false);
  };

  const requestEvaluation = async () => {
     setSimLoading(true);
     try {
        const res = await apiClient.simulatePatient(
          chatHistory.map(h => ({ sender: h.role === 'user' ? 'student' : 'patient', message: h.message })),
          "Evaluate my performance."
        );
        setEvaluation(res.evaluation);
     } catch (e) {}
     setSimLoading(false);
  };

  const resetSimulator = () => {
     setChatHistory([
        { role: "assistant", message: "Patient Arthur enters the room. He looks anxious, rubbing his chest. You may begin the clinical interview." }
     ]);
     setEvaluation(null);
  };

  const generateQuizQuestions = async (e: React.FormEvent) => {
     e.preventDefault();
     setLoadingQuiz(true);
     setQuizzesList([]);
     setSelectedAnswers({});
     setShowExplanations({});
     try {
       const res = await apiClient.generateQuiz(quizTopic);
       setQuizzesList(res);
     } catch(e) {}
     setLoadingQuiz(false);
  };

  const generateRevisionCards = async (e: React.FormEvent) => {
     e.preventDefault();
     setLoadingCards(true);
     setFlashcards([]);
     setCardIndex(0);
     setCardFlipped(false);
     try {
        const res = await apiClient.generateFlashcards(flashcardTopic);
        setFlashcards(res);
     } catch(e) {}
     setLoadingCards(false);
  };

  const handleRAGSearch = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!ragQuery.trim()) return;
     setLoadingRAG(true);
     setRagResult(null);
     try {
       const res = await apiClient.queryGuidelines(ragQuery);
       setRagResult(res);
     } catch(e) {}
     setLoadingRAG(false);
  };

  const handleRAGUpload = async (e: React.FormEvent) => {
     e.preventDefault();
     if (!uploadFile) return;
     setUploading(true);
     setUploadSuccess(false);
     try {
       await apiClient.uploadGuideline("paper", uploadFile);
       setUploadSuccess(true);
       setUploadFile(null);
       loadRAGDocs();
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
      {/* Top Header */}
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
          <span className="text-xs bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full font-bold uppercase tracking-wider border border-indigo-100 flex items-center gap-1">
             <GraduationCap className="w-3.5 h-3.5" /> Academic Tutor Workspace
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-slate-800">{me.name}</p>
            <p className="text-xs text-slate-400 font-semibold">{me.tenant_name}</p>
          </div>
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 font-bold border border-indigo-200">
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

      {/* Layout Grid */}
      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 w-full">
         
         {/* Sidebar Navigation */}
         <div className="lg:col-span-1 flex flex-col gap-2.5">
            <div className="glass-panel p-4 rounded-3xl border border-slate-200 bg-white/80 shadow-sm flex flex-col gap-2">
               <p className="font-bold text-xs uppercase tracking-wide text-slate-400 px-2.5 mb-1">Study Tools</p>
               
               <button 
                 onClick={() => setActiveTab("tutor")}
                 className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'tutor' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                  <Brain className="w-4.5 h-4.5" /> AI Medical Tutor
               </button>

               <button 
                 onClick={() => setActiveTab("simulator")}
                 className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'simulator' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                  <Activity className="w-4.5 h-4.5" /> Clinical Simulator
               </button>

               <button 
                 onClick={() => setActiveTab("quiz")}
                 className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'quiz' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                  <HelpCircle className="w-4.5 h-4.5" /> MCQ Quiz Engine
               </button>

               <button 
                 onClick={() => setActiveTab("flashcards")}
                 className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'flashcards' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                  <BookMarked className="w-4.5 h-4.5" /> Revision Flashcards
               </button>

               <button 
                 onClick={() => setActiveTab("rag")}
                 className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${activeTab === 'rag' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}
               >
                  <FileText className="w-4.5 h-4.5" /> Academic RAG
               </button>
            </div>
         </div>

         {/* Content Pane */}
         <div className="lg:col-span-3 flex flex-col gap-6">
            
            {/* AI Tutor Page */}
            {activeTab === "tutor" && (
               <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4 animate-fade-in">
                  <div>
                     <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <Brain className="w-6 h-6 text-indigo-600" /> AI Medical Tutor Classroom
                     </h3>
                     <p className="text-slate-500 text-xs mt-1">Select your desired explanation complexity and inquire about anatomy, pathology, or physiology pathways.</p>
                  </div>

                  <form onSubmit={handleTutorSearch} className="flex flex-col sm:flex-row gap-3">
                     <div className="flex-1 flex gap-2">
                        <input 
                          type="text" 
                          value={tutorQuery}
                          onChange={(e) => setTutorQuery(e.target.value)}
                          className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none focus:border-indigo-500"
                          placeholder="e.g. Physiology of Cardiac action potential..."
                          required
                        />
                     </div>
                     <div className="flex gap-2 shrink-0">
                        <select 
                          value={tutorComplexity}
                          onChange={(e) => setTutorComplexity(e.target.value)}
                          className="px-3.5 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
                        >
                           <option value="Beginner">Beginner Mode</option>
                           <option value="Intermediate">Intermediate Mode</option>
                           <option value="Advanced">Advanced Mode</option>
                        </select>
                        <button 
                          type="submit" 
                          disabled={loadingTutor}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm px-6 py-3 rounded-xl transition-all disabled:opacity-50"
                        >
                           {loadingTutor ? "Teaching..." : "Search Tutor"}
                        </button>
                     </div>
                  </form>

                  {tutorResponse && (
                     <div className="bg-indigo-50/40 border border-indigo-100 rounded-2xl p-5 text-sm text-slate-700 animate-fade-in">
                        <div className="flex justify-between items-center border-b border-indigo-100 pb-3 mb-4">
                           <span className="font-bold text-indigo-800 text-base">{tutorResponse.topic}</span>
                           <span className="bg-indigo-100 text-indigo-700 font-bold text-xs px-2.5 py-1 rounded-full uppercase tracking-wider">{tutorResponse.complexity_mode} Mode</span>
                        </div>
                        <div className="prose max-w-none text-slate-600 leading-relaxed mb-4">
                           <p className="whitespace-pre-line">{tutorResponse.educational_content}</p>
                        </div>
                        {tutorResponse.clinical_correlation && (
                           <div className="bg-white border border-indigo-100 p-4 rounded-xl shadow-sm mb-4">
                              <span className="font-bold text-indigo-800 text-xs uppercase tracking-wide block mb-1">Clinical Correlation</span>
                              <p className="italic text-slate-600">{tutorResponse.clinical_correlation}</p>
                           </div>
                        )}
                        <div>
                           <span className="font-bold text-indigo-800 text-xs uppercase tracking-wide block mb-2">Review Questions</span>
                           <ul className="list-disc pl-4 space-y-1 text-slate-600 font-medium">
                              {tutorResponse.review_questions.map((q: string, i: number) => <li key={i}>{q}</li>)}
                           </ul>
                        </div>
                     </div>
                  )}
               </div>
            )}

            {/* Clinical Simulator Page */}
            {activeTab === "simulator" && (
               <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4 animate-fade-in h-[580px] justify-between">
                  <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                     <div>
                        <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                           <Activity className="w-6 h-6 text-indigo-600" /> Patient Interview Simulator
                        </h3>
                        <p className="text-slate-500 text-xs mt-0.5">Diagnose patient Arthur. Enquire about symptoms, drug history, and click evaluate when finished.</p>
                     </div>
                     <div className="flex gap-2">
                        <button 
                          onClick={requestEvaluation}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl flex items-center gap-1 shadow"
                        >
                           Evaluate Performance
                        </button>
                        <button 
                          onClick={resetSimulator}
                          className="border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold px-2 py-1 rounded-xl"
                          title="Reset Simulator"
                        >
                           <RotateCcw className="w-4 h-4" />
                        </button>
                     </div>
                  </div>

                  {/* Chat interface stream */}
                  <div className="flex-1 my-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 overflow-y-auto flex flex-col gap-3 max-h-96">
                     {chatHistory.map((h, i) => (
                        <div key={i} className={`flex flex-col ${h.role === 'user' ? 'items-end' : 'items-start'}`}>
                           <span className="text-[9px] text-slate-400 font-bold mb-0.5 uppercase tracking-wide">{h.role === 'user' ? 'Student Doctor' : 'Patient Arthur'}</span>
                           <div className={`p-3 rounded-2xl max-w-[85%] text-xs font-semibold leading-relaxed ${h.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-none shadow-sm' : 'bg-white text-slate-700 border border-slate-200 rounded-tl-none'}`}>
                              {h.message}
                           </div>
                        </div>
                     ))}
                     {simLoading && <p className="text-xs text-slate-400 italic">Arthur is formulating response...</p>}
                  </div>

                  {/* Simulator supervisor evaluation dashboard */}
                  {evaluation && (
                     <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 shadow-2xl animate-fade-in">
                           <div className="text-center mb-5 border-b border-slate-100 pb-3">
                              <h4 className="font-extrabold text-slate-800 text-lg">Supervisor Assessment Sheet</h4>
                              <p className="text-xs text-slate-400 font-medium">Arthur Clinical Diagnosis Interview Results</p>
                           </div>

                           <div className="flex items-center justify-center gap-3 mb-6 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                              <span className="text-xs font-semibold text-slate-500">Overall Diagnostic Score:</span>
                              <span className={`text-3xl font-extrabold ${evaluation.score >= 80 ? 'text-emerald-600' : 'text-yellow-600'}`}>{evaluation.score} / 100</span>
                           </div>

                           <div className="flex flex-col gap-4 text-xs">
                              <div>
                                 <span className="font-bold text-slate-700 block mb-1">Excellent Procedures Followed:</span>
                                 <ul className="list-disc pl-4 space-y-0.5 text-slate-600 font-medium">
                                    {evaluation.positive_points.map((p: string, idx: number) => <li key={idx}>{p}</li>)}
                                 </ul>
                              </div>
                              <div>
                                 <span className="font-bold text-slate-700 block mb-1">Identified Gaps to Review:</span>
                                 <ul className="list-disc pl-4 space-y-0.5 text-slate-600 font-medium">
                                    {evaluation.gaps_identified.map((p: string, idx: number) => <li key={idx}>{p}</li>)}
                                 </ul>
                              </div>
                              <div className="bg-indigo-50 border border-indigo-100 p-3 rounded-xl text-indigo-900 leading-relaxed italic">
                                 {evaluation.overall_feedback}
                              </div>
                           </div>

                           <button 
                             onClick={() => setEvaluation(null)}
                             className="w-full mt-6 bg-slate-900 text-white font-bold py-3 rounded-xl text-xs hover:bg-slate-800 transition-all"
                           >
                              Return to Ward
                           </button>
                        </div>
                     </div>
                  )}

                  {/* Message Input form */}
                  <form onSubmit={handleSimSubmit} className="flex gap-2">
                     <input 
                       type="text"
                       value={simInput}
                       onChange={(e) => setSimInput(e.target.value)}
                       className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
                       placeholder="Ask Arthur a question (e.g. 'Arthur, does the pain radiate anywhere else?')"
                       disabled={simLoading}
                     />
                     <button 
                       type="submit"
                       disabled={simLoading || !simInput.trim()}
                       className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-3 rounded-xl disabled:opacity-50 shrink-0"
                     >
                        <Send className="w-4 h-4" />
                     </button>
                  </form>
               </div>
            )}

            {/* Quiz Engine Page */}
            {activeTab === "quiz" && (
               <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4 animate-fade-in">
                  <div>
                     <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <HelpCircle className="w-6 h-6 text-indigo-600" /> Case Study & MCQ Quiz Generator
                     </h3>
                     <p className="text-slate-500 text-xs mt-1">Generate high-yield clinical board exam questions for medical students on your chosen pathology topic.</p>
                  </div>

                  <form onSubmit={generateQuizQuestions} className="flex gap-2 mb-4">
                     <input 
                       type="text" 
                       value={quizTopic}
                       onChange={(e) => setQuizTopic(e.target.value)}
                       className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
                       placeholder="e.g. Renal Pathology, Hematology..."
                       required
                     />
                     <button 
                       type="submit"
                       disabled={loadingQuiz}
                       className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-6 py-3 rounded-xl shrink-0"
                     >
                        {loadingQuiz ? "Generating..." : "Generate Quiz"}
                     </button>
                  </form>

                  {quizzesList.length > 0 && (
                     <div className="flex flex-col gap-6 animate-fade-in text-xs text-slate-700">
                        {quizzesList.map((quiz, qIdx) => (
                           <div key={qIdx} className="border border-slate-100 bg-slate-50/50 p-5 rounded-2xl shadow-sm">
                              <span className="bg-indigo-50 text-indigo-600 font-bold uppercase tracking-wider text-[9px] px-2 py-0.5 rounded border border-indigo-100 inline-block mb-2.5">Question {qIdx + 1} &bull; {quiz.type}</span>
                              <p className="font-bold text-slate-800 text-sm mb-4 leading-relaxed">{quiz.question}</p>
                              
                              <div className="grid sm:grid-cols-2 gap-3.5 mb-4">
                                 {quiz.options.map((opt: string, oIdx: number) => {
                                    const answered = selectedAnswers[qIdx] !== undefined;
                                    const isCorrect = oIdx === quiz.correct_option;
                                    const isChosen = selectedAnswers[qIdx] === oIdx;
                                    
                                    let btnStyle = "border-slate-200 bg-white hover:bg-slate-50";
                                    if (answered) {
                                       if (isCorrect) btnStyle = "border-emerald-500 bg-emerald-50 text-emerald-800 shadow-sm";
                                       else if (isChosen) btnStyle = "border-red-500 bg-red-50 text-red-800 shadow-sm";
                                       else btnStyle = "border-slate-200 bg-white opacity-50";
                                    }

                                    return (
                                       <button 
                                         key={oIdx}
                                         type="button"
                                         disabled={answered}
                                         onClick={() => {
                                            setSelectedAnswers({ ...selectedAnswers, [qIdx]: oIdx });
                                            setShowExplanations({ ...showExplanations, [qIdx]: true });
                                         }}
                                         className={`text-left p-3.5 rounded-xl border text-xs font-semibold transition-all flex items-center justify-between ${btnStyle}`}
                                       >
                                          <span>{opt}</span>
                                          {answered && isCorrect && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                                          {answered && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-red-600 shrink-0" />}
                                       </button>
                                    );
                                 })}
                              </div>

                              {showExplanations[qIdx] && (
                                 <div className="bg-white border border-slate-200/80 p-3.5 rounded-xl text-xs mt-3 leading-relaxed">
                                    <span className="font-bold text-indigo-700 block mb-0.5">Clinical Explanation:</span>
                                    <p className="text-slate-600 font-medium">{quiz.explanation}</p>
                                 </div>
                              )}
                           </div>
                        ))}
                     </div>
                  )}
               </div>
            )}

            {/* Flashcards Page */}
            {activeTab === "flashcards" && (
               <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4 animate-fade-in">
                  <div>
                     <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <BookMarked className="w-6 h-6 text-indigo-600" /> Active Revision Flashcard Deck
                     </h3>
                     <p className="text-slate-500 text-xs mt-1">Generate high-yield flip study cards dynamically to audit pathways and structures.</p>
                  </div>

                  <form onSubmit={generateRevisionCards} className="flex gap-2 mb-6">
                     <input 
                       type="text" 
                       value={flashcardTopic}
                       onChange={(e) => setFlashcardTopic(e.target.value)}
                       className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
                       placeholder="e.g. Endocrine Pathology, Glycolysis Enzymes..."
                       required
                     />
                     <button 
                       type="submit"
                       disabled={loadingCards}
                       className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-6 py-3 rounded-xl shrink-0"
                     >
                        {loadingCards ? "Creating..." : "Build Deck"}
                      </button>
                  </form>

                  {flashcards.length > 0 ? (
                     <div className="flex flex-col items-center gap-6 py-4 animate-fade-in">
                        
                        {/* FLIP CARD CONTAINER */}
                        <div 
                          onClick={() => setCardFlipped(!cardFlipped)}
                          className="w-full max-w-md h-60 cursor-pointer relative perspective-1000"
                        >
                           <div className={`w-full h-full duration-500 transform-style-3d relative rounded-3xl shadow-lg border border-slate-200/80 p-8 flex flex-col items-center justify-center text-center transition-all ${cardFlipped ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-800'}`}>
                              <span className="absolute top-4 left-4 text-[9px] uppercase font-bold tracking-widest opacity-60">
                                 {cardFlipped ? "Flip Back - Explanation" : "Front Side - Inquire"}
                              </span>
                              
                              <p className="text-base font-bold leading-relaxed px-4">
                                 {cardFlipped ? flashcards[cardIndex].back : flashcards[cardIndex].front}
                              </p>
                              
                              <span className="absolute bottom-4 text-[9px] font-bold opacity-45">Click card to reveal answer</span>
                           </div>
                        </div>

                        {/* Deck Index controls */}
                        <div className="flex items-center gap-6 text-slate-700 font-semibold text-xs">
                           <button 
                             disabled={cardIndex === 0}
                             onClick={() => {
                                setCardIndex(cardIndex - 1);
                                setCardFlipped(false);
                             }}
                             className="p-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-xl disabled:opacity-50"
                           >
                              <ChevronLeft className="w-5 h-5" />
                           </button>
                           <span>Card {cardIndex + 1} of {flashcards.length}</span>
                           <button 
                             disabled={cardIndex === flashcards.length - 1}
                             onClick={() => {
                                setCardIndex(cardIndex + 1);
                                setCardFlipped(false);
                             }}
                             className="p-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-xl disabled:opacity-50"
                           >
                              <ChevronRight className="w-5 h-5" />
                           </button>
                        </div>
                     </div>
                  ) : (
                     !loadingCards && <p className="text-xs text-slate-400 italic py-12 text-center border border-dashed rounded-2xl">Specify revision topic and generate active decks.</p>
                  )}
               </div>
            )}

            {/* Academic RAG Page */}
            {activeTab === "rag" && (
               <div className="glass-card bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col gap-4 animate-fade-in">
                  <div>
                     <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <FileText className="w-6 h-6 text-indigo-600" /> Academic RAG Paper Assistant
                     </h3>
                     <p className="text-slate-500 text-xs mt-1">Upload research publication PDFs or notes and query context indices with cited references.</p>
                  </div>

                  <form onSubmit={handleRAGSearch} className="flex gap-2 mb-3">
                     <input 
                       type="text"
                       value={ragQuery}
                       onChange={(e) => setRagQuery(e.target.value)}
                       className="flex-1 px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:outline-none focus:border-indigo-500 font-semibold"
                       placeholder="e.g. Find research parameters on cell necrosis..."
                     />
                     <button 
                       type="submit"
                       disabled={loadingRAG}
                       className="bg-indigo-600 text-white text-xs font-bold px-6 py-3 rounded-xl shrink-0"
                     >
                        {loadingRAG ? "..." : "Search"}
                     </button>
                  </form>

                  {ragResult && (
                     <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-700 animate-fade-in mb-3">
                        <p className="leading-relaxed mb-2 font-medium">{ragResult.answer}</p>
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

                  <hr className="border-slate-100 my-4" />
                  <p className="font-bold text-xs uppercase tracking-wide text-slate-400 mb-2">Index Research Publication PDF</p>
                  {uploadSuccess && (
                     <div className="bg-emerald-50 border border-emerald-100 text-emerald-800 text-xs p-2.5 rounded-xl mb-3 text-center">
                        Research paper parsed and indexed in FAISS RAG database!
                     </div>
                  )}
                  <form onSubmit={handleRAGUpload} className="flex flex-col gap-2.5">
                     <input 
                       type="file" 
                       onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                       className="text-xs border border-dashed border-slate-200 p-3 rounded-xl bg-slate-50 cursor-pointer"
                       required
                     />
                     <button 
                       type="submit"
                       disabled={uploading || !uploadFile}
                       className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2.5 rounded-xl flex justify-center items-center gap-1"
                     >
                        <Upload className="w-3.5 h-3.5" /> {uploading ? "Indexing..." : "Index Research Paper"}
                     </button>
                  </form>

                  <div className="flex flex-col gap-2 mt-4">
                     <p className="font-bold text-xs uppercase tracking-wide text-slate-400">Indexed Library Files</p>
                     {ragDocsList.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No textbooks or papers loaded yet.</p>
                     ) : (
                        <div className="flex flex-col gap-2">
                           {ragDocsList.map((doc) => (
                              <div key={doc.id} className="border border-slate-100 bg-slate-50/50 p-3 rounded-xl text-xs flex justify-between items-center shadow-sm">
                                 <div>
                                    <p className="font-bold text-slate-700">{doc.file_name}</p>
                                    <p className="text-[10px] text-slate-400">{doc.document_type} &bull; {new Date(doc.created_at).toLocaleDateString()}</p>
                                 </div>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </div>
            )}
         </div>
      </main>
    </div>
  );
}
