"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  Heart, 
  Activity, 
  Brain, 
  BookOpen, 
  Users, 
  Building, 
  ArrowRight, 
  CheckCircle, 
  MessageSquare, 
  Video, 
  Shield, 
  Sparkles 
} from "lucide-react";

export default function LandingPage() {
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">("monthly");
  const [demoSubmitted, setDemoSubmitted] = useState(false);
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [demoForm, setDemoForm] = useState({ name: "", email: "", org: "", role: "" });
  const [contactForm, setContactForm] = useState({ name: "", email: "", msg: "" });

  const handleDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (demoForm.name && demoForm.email) {
      setDemoSubmitted(true);
      setTimeout(() => {
        setDemoSubmitted(false);
        setDemoForm({ name: "", email: "", org: "", role: "" });
      }, 4000);
    }
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contactForm.name && contactForm.email && contactForm.msg) {
      setContactSubmitted(true);
      setTimeout(() => {
        setContactSubmitted(false);
        setContactForm({ name: "", email: "", msg: "" });
      }, 4000);
    }
  };

  const pricing = {
    free: { monthly: 0, yearly: 0 },
    pro: { monthly: 150, yearly: 120 },
    enterprise: { monthly: 800, yearly: 680 }
  };

  const currentPrice = (tier: "free" | "pro" | "enterprise") => {
    return billingPeriod === "monthly" ? pricing[tier].monthly : pricing[tier].yearly;
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-slate-50 text-slate-900 font-sans">
      {/* Decorative Glow Spots */}
      <div className="glow-spot glow-blue top-20 left-10" />
      <div className="glow-spot glow-teal top-80 right-10" />
      <div className="glow-spot glow-blue bottom-40 left-1/3" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 glass-panel border-b border-slate-200/80 px-6 py-4 flex justify-between items-center max-w-7xl mx-auto rounded-b-2xl mt-0">
        <Link href="/" className="flex items-center gap-2">
          <div className="bg-gradient-to-tr from-sky-500 to-teal-500 p-2 rounded-xl text-white shadow-md shadow-sky-200">
            <Heart className="w-6 h-6 fill-white/10" />
          </div>
          <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
            CureBuddy
          </span>
        </Link>

        {/* Desktop Menu */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#features" className="hover:text-sky-600 transition-colors">Features</a>
          <a href="#solutions" className="hover:text-sky-600 transition-colors">Solutions</a>
          <a href="#pricing" className="hover:text-sky-600 transition-colors">Pricing</a>
          <a href="#contact" className="hover:text-sky-600 transition-colors">Contact</a>
        </nav>

        <div className="hidden md:flex items-center gap-4">
          <Link 
            href="/auth/login" 
            className="text-sm font-semibold text-slate-700 hover:text-sky-600 px-4 py-2 transition-all"
          >
            Sign In
          </Link>
          <Link 
            href="/auth/register" 
            className="bg-gradient-to-r from-sky-600 to-teal-600 text-white text-sm font-semibold px-5 py-2.5 rounded-xl hover:shadow-lg hover:shadow-sky-100 hover:brightness-105 transition-all"
          >
            Get Started
          </Link>
        </div>

        {/* Mobile Menu Button */}
        <button 
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 text-slate-600 hover:text-sky-600 focus:outline-none"
        >
          <Activity className="w-6 h-6" />
        </button>
      </header>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden glass-panel border-b border-slate-200 px-6 py-4 flex flex-col gap-4 absolute top-20 left-0 w-full z-40 animate-fade-in">
          <a href="#features" onClick={() => setMobileMenuOpen(false)} className="font-medium">Features</a>
          <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="font-medium">Solutions</a>
          <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="font-medium">Pricing</a>
          <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="font-medium">Contact</a>
          <hr className="border-slate-200" />
          <Link href="/auth/login" className="text-center font-medium py-2">Sign In</Link>
          <Link href="/auth/register" className="bg-gradient-to-r from-sky-600 to-teal-600 text-white text-center font-medium py-2.5 rounded-xl">Get Started</Link>
        </div>
      )}

      {/* HERO SECTION */}
      <section className="relative py-20 px-6 max-w-7xl mx-auto flex flex-col lg:flex-row gap-12 items-center z-10">
        <div className="flex-1 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 bg-sky-50 border border-sky-100 px-3.5 py-1.5 rounded-full text-sky-700 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 text-sky-500 fill-sky-200" />
            Empowering Modern Multi-Tenant Care Ecosystems
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight mb-6">
            AI-Powered Intelligence for{" "}
            <span className="bg-gradient-to-r from-sky-600 to-teal-600 bg-clip-text text-transparent">
              Healthcare Excellence
            </span>
          </h1>
          <p className="text-lg text-slate-600 mb-8 max-w-2xl mx-auto lg:mx-0">
            A unified clinical SaaS platform merging Medical RAG, diagnostic symptom checkers, tutor simulators for medical students, scheduling, and telemedicine operations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
            <Link 
              href="/auth/register" 
              className="bg-gradient-to-r from-sky-600 to-teal-600 text-white font-semibold px-8 py-4 rounded-xl flex items-center justify-center gap-2 hover:shadow-xl hover:shadow-sky-100 hover:brightness-105 transition-all text-base"
            >
              Get Started Free <ArrowRight className="w-5 h-5" />
            </Link>
            <a 
              href="#demo" 
              className="glass-card bg-white hover:bg-slate-100 font-semibold px-8 py-4 rounded-xl flex items-center justify-center gap-2 transition-all border border-slate-200 text-slate-700 text-base"
            >
              Request Live Demo
            </a>
          </div>
        </div>

        {/* Hero Interactive Widget Card */}
        <div className="flex-1 w-full max-w-xl animate-float">
          <div className="glass-panel border border-slate-200 p-6 rounded-3xl shadow-xl shadow-slate-100 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                <div className="w-3 h-3 bg-green-500 rounded-full" />
              </div>
              <span className="text-xs font-semibold text-slate-400">CureBuddy AI Navigator</span>
            </div>

            <div className="bg-slate-100/60 rounded-2xl p-4 mb-4 text-sm text-slate-700">
              <p className="font-semibold text-sky-600 mb-1">Patient Query:</p>
              <p className="italic">"I have a fever, severe dry cough, and mild shortness of breath."</p>
            </div>

            <div className="bg-sky-50/70 border border-sky-100/50 rounded-2xl p-4 text-sm text-slate-700">
              <p className="font-semibold text-teal-600 mb-1 flex items-center gap-1.5">
                <Brain className="w-4 h-4" /> AI Diagnostics Triage:
              </p>
              <ul className="space-y-1.5 mt-2">
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>Severity Check: <strong>Moderate</strong></span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>Urgency Recommendation: <strong>Urgent Care</strong></span>
                </li>
                <li className="flex gap-2">
                  <CheckCircle className="w-4 h-4 text-sky-500 shrink-0" />
                  <span>Specialist Match: <strong>Pulmonologist</strong></span>
                </li>
              </ul>
              <div className="mt-3 text-xs text-slate-400 bg-white/60 p-2 rounded-lg border border-slate-100">
                AI information is educational. Please consult a doctor immediately.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PORTALS / FEATURES */}
      <section id="features" className="py-20 px-6 bg-white border-y border-slate-200/50 relative">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">
              One Integrated Workspace. Four Role Portals.
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Custom-built interfaces engineered with strict security filters, ensuring optimized workspaces for every healthcare provider and patient.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* Patient Portal Card */}
            <div className="glass-card bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="bg-sky-100 text-sky-600 w-12 h-12 rounded-xl flex items-center justify-center mb-5">
                  <Activity className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Patient Portal</h3>
                <p className="text-slate-600 text-sm mb-4">
                  Symptom navigators, medication side-effects assistants, digital lab reports tracker, and WebRTC telemedicine consults.
                </p>
              </div>
              <Link href="/auth/register" className="text-sky-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all mt-4">
                Explore Portal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Doctor Portal Card */}
            <div className="glass-card bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="bg-teal-100 text-teal-600 w-12 h-12 rounded-xl flex items-center justify-center mb-5">
                  <Brain className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Doctor Portal</h3>
                <p className="text-slate-600 text-sm mb-4">
                  AI clinical differential support, draft prescription helpers, patient roster management, and private FAISS medical RAG.
                </p>
              </div>
              <Link href="/auth/register" className="text-teal-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all mt-4">
                Explore Portal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Student Portal Card */}
            <div className="glass-card bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="bg-indigo-100 text-indigo-600 w-12 h-12 rounded-xl flex items-center justify-center mb-5">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Academic Portal</h3>
                <p className="text-slate-600 text-sm mb-4">
                  AI Medical Tutor, interactive diagnostic patient simulator, MCQs/viva cards quiz engines, and study notes creators.
                </p>
              </div>
              <Link href="/auth/register" className="text-indigo-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all mt-4">
                Explore Portal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Admin Portal Card */}
            <div className="glass-card bg-slate-50 border border-slate-200 p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <div className="bg-emerald-100 text-emerald-600 w-12 h-12 rounded-xl flex items-center justify-center mb-5">
                  <Building className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Hospital Admin</h3>
                <p className="text-slate-600 text-sm mb-4">
                  Staff rostern management, appointment analytics, revenue charting, and global organizational guidelines uploads.
                </p>
              </div>
              <Link href="/auth/register" className="text-emerald-600 font-semibold text-sm flex items-center gap-1 hover:gap-2 transition-all mt-4">
                Explore Portal <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SOLUTIONS AND WORKFLOW */}
      <section id="solutions" className="py-20 px-6 max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row gap-16 items-center">
          <div className="flex-1">
            <h2 className="text-3xl sm:text-4xl font-bold mb-6 tracking-tight">
              Medical RAG with Isolated FAISS Indexing
            </h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Every clinic, hospital, and medical college registered on CureBuddy receives a sandboxed digital vault. Upload clinical guidelines, PDFs, textbooks, or SOPs.
            </p>
            <ul className="space-y-4">
              <li className="flex items-start gap-3 text-slate-700">
                <CheckCircle className="w-5 h-5 text-teal-500 shrink-0 mt-0.5" />
                <span><strong>Physical Separation</strong>: FAISS indexes are saved separately per Tenant ID on the backend directory.</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700">
                <CheckCircle className="w-5 h-5 text-teal-500 shrink-0 mt-0.5" />
                <span><strong>Cited Context</strong>: The RAG engine returns answers referencing exact filename coordinates (e.g. <em>[1] cardiology_sop.pdf</em>).</span>
              </li>
              <li className="flex items-start gap-3 text-slate-700">
                <CheckCircle className="w-5 h-5 text-teal-500 shrink-0 mt-0.5" />
                <span><strong>Fast Processing</strong>: Automated page parsing split using overlaps and dense vector retrieval models.</span>
              </li>
            </ul>
          </div>
          <div className="flex-1 w-full bg-slate-800 rounded-3xl p-6 shadow-2xl text-slate-200 font-mono text-sm border border-slate-700">
            <div className="flex items-center justify-between border-b border-slate-700 pb-3 mb-4">
              <span className="text-slate-400 font-bold">RAG Retrieval Log</span>
              <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
            </div>
            <p className="text-teal-400">INFO: Loading tenant_1.index...</p>
            <p className="text-slate-300">INFO: Searching index for 'hypertension threshold guidelines'</p>
            <p className="text-slate-300">INFO: Found 2 matches in ACC_AHA_Hypertension_Guidelines.pdf (Score: 0.142)</p>
            <p className="text-emerald-400 mt-2">&gt;&gt; Context parsed. Invoking Gemini reasoning model...</p>
            <div className="bg-slate-900 border border-slate-700 rounded-xl p-3.5 mt-3 text-slate-300 text-xs leading-relaxed">
               "For Stage 1 hypertension, ACC/AHA guidelines [1] dictate thresholds between 130-139 mmHg systolic and 80-89 mmHg diastolic."
            </div>
          </div>
        </div>
      </section>

      {/* PRICING PLANS */}
      <section id="pricing" className="py-20 px-6 bg-slate-100 border-t border-slate-200">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Pricing Tailored for Any Organization</h2>
            <p className="text-slate-600 mb-8 max-w-xl mx-auto">
              Get full access to clinical models and portals. Scale as your patient and staff counts grow.
            </p>

            {/* Toggle Switch */}
            <div className="inline-flex items-center gap-3 bg-white p-1.5 rounded-full border border-slate-200 shadow-sm">
              <button 
                onClick={() => setBillingPeriod("monthly")}
                className={`px-4 py-1.5 rounded-full font-semibold text-sm transition-all ${billingPeriod === "monthly" ? "bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingPeriod("yearly")}
                className={`px-4 py-1.5 rounded-full font-semibold text-sm transition-all ${billingPeriod === "yearly" ? "bg-gradient-to-r from-sky-600 to-teal-600 text-white shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
              >
                Yearly (20% Off)
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Free Tier */}
            <div className="glass-card bg-white border border-slate-200 p-8 rounded-3xl flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-500 mb-2 uppercase tracking-wider">Free MVP</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-extrabold">${currentPrice("free")}</span>
                  <span className="text-slate-400 text-sm">/ {billingPeriod === "monthly" ? "month" : "year"}</span>
                </div>
                <p className="text-slate-600 text-sm mb-6">Perfect for individual practitioners starting clinical trials.</p>
                <ul className="space-y-3.5 mb-8 text-sm">
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Limited uploads (5 PDF files)</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> 50 AI Queries / Month</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Basic Appointment Bookings</li>
                  <li className="flex gap-2 text-slate-400 line-through"><CheckCircle className="w-4.5 h-4.5 shrink-0" /> Telemedicine Chat & Video</li>
                </ul>
              </div>
              <Link href="/auth/register" className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 text-center rounded-xl transition-all">
                Sign Up Free
              </Link>
            </div>

            {/* Professional Tier */}
            <div className="glass-card bg-white border-2 border-sky-500 p-8 rounded-3xl flex flex-col justify-between shadow-lg relative transform lg:scale-105">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-sky-500 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Recommended
              </div>
              <div>
                <h3 className="text-lg font-bold text-sky-600 mb-2 uppercase tracking-wider">Professional</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-extrabold">${currentPrice("pro")}</span>
                  <span className="text-slate-400 text-sm">/ {billingPeriod === "monthly" ? "month" : "year"}</span>
                </div>
                <p className="text-slate-600 text-sm mb-6">Designed for clinics, medical startups, and active practitioner pools.</p>
                <ul className="space-y-3.5 mb-8 text-sm">
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Unlimited Guidelines uploads</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Unlimited AI symptoms & Tutor chat</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Full Telemedicine Suite (WebRTC/Chat)</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Core Analytics dashboard</li>
                </ul>
              </div>
              <Link href="/auth/register" className="bg-gradient-to-r from-sky-600 to-teal-600 text-white font-bold py-3 text-center rounded-xl hover:shadow-lg hover:shadow-sky-100 transition-all">
                Subscribe Pro
              </Link>
            </div>

            {/* Enterprise Tier */}
            <div className="glass-card bg-white border border-slate-200 p-8 rounded-3xl flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-500 mb-2 uppercase tracking-wider">Enterprise</h3>
                <div className="flex items-baseline gap-1 mb-6">
                  <span className="text-4xl font-extrabold">${currentPrice("enterprise")}</span>
                  <span className="text-slate-400 text-sm">/ {billingPeriod === "monthly" ? "month" : "year"}</span>
                </div>
                <p className="text-slate-600 text-sm mb-6">For multi-site hospital networks, colleges, and enterprise ecosystems.</p>
                <ul className="space-y-3.5 mb-8 text-sm">
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Advanced Cost Analytics per-tenant</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Multi-site database deployments</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> Custom white-label branding options</li>
                  <li className="flex gap-2"><CheckCircle className="w-4.5 h-4.5 text-teal-500 shrink-0" /> 24/7 dedicated developer support</li>
                </ul>
              </div>
              <Link href="/auth/register" className="border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 text-center rounded-xl transition-all">
                Contact Enterprise
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* DEMO REQUEST SECTION */}
      <section id="demo" className="py-20 px-6 max-w-4xl mx-auto relative z-10">
        <div className="glass-panel border border-slate-200 p-8 sm:p-12 rounded-3xl shadow-xl shadow-slate-100">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-3 tracking-tight">Request a Live Consultation Demo</h2>
            <p className="text-slate-600">See how CureBuddy streamlines diagnostics and RAG indexes in real-time.</p>
          </div>

          {demoSubmitted ? (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6 text-center text-emerald-800 animate-fade-in">
              <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
              <h3 className="text-lg font-bold">Demo Request Registered!</h3>
              <p className="text-sm mt-1">Our Solutions Architects will reach out within 1 business day.</p>
            </div>
          ) : (
            <form onSubmit={handleDemoSubmit} className="grid sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Your Name</label>
                <input 
                  type="text" 
                  value={demoForm.name}
                  onChange={(e) => setDemoForm({...demoForm, name: e.target.value})}
                  className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                  placeholder="Jane Doe" 
                  required 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Work Email</label>
                <input 
                  type="email" 
                  value={demoForm.email}
                  onChange={(e) => setDemoForm({...demoForm, email: e.target.value})}
                  className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                  placeholder="jane@hospital.org" 
                  required 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Organization Name</label>
                <input 
                  type="text" 
                  value={demoForm.org}
                  onChange={(e) => setDemoForm({...demoForm, org: e.target.value})}
                  className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                  placeholder="Mercy Hospital Group" 
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-500">Your Role</label>
                <select 
                  value={demoForm.role}
                  onChange={(e) => setDemoForm({...demoForm, role: e.target.value})}
                  className="px-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500 bg-white"
                >
                  <option value="">Select Option</option>
                  <option value="Hospital Administrator">Hospital Administrator</option>
                  <option value="Chief Medical Officer">Chief Medical Officer</option>
                  <option value="Clinical Practitioner">Clinical Practitioner</option>
                  <option value="Academic Dean">Academic Dean</option>
                </select>
              </div>
              <button 
                type="submit" 
                className="sm:col-span-2 mt-4 bg-gradient-to-r from-sky-600 to-teal-600 text-white font-bold py-3.5 rounded-xl hover:brightness-105 hover:shadow-lg transition-all"
              >
                Submit Demo Application
              </button>
            </form>
          )}
        </div>
      </section>

      {/* GENERAL CONTACT & FOOTER */}
      <section id="contact" className="py-16 px-6 max-w-5xl mx-auto border-t border-slate-200">
        <div className="grid md:grid-cols-2 gap-12">
          <div>
            <h2 className="text-2xl font-bold mb-4">Get In Touch</h2>
            <p className="text-slate-600 mb-6 leading-relaxed">
              Have technical questions regarding our HIPAA compliance protocols or tenant storage isolation? Fill out the contact form, and our engineering team will get back to you shortly.
            </p>
            <div className="flex items-center gap-3 text-slate-600 mb-3">
              <Shield className="w-5 h-5 text-sky-500" />
              <span className="text-sm font-semibold">100% HIPAA and GDPR Compliant Stack</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600">
              <Users className="w-5 h-5 text-sky-500" />
              <span className="text-sm font-semibold">Dedicated 1-on-1 Migration support</span>
            </div>
          </div>

          <div className="glass-panel border border-slate-200 p-6 rounded-2xl bg-white">
            {contactSubmitted ? (
              <div className="bg-sky-50 border border-sky-100 rounded-xl p-6 text-center text-sky-800 animate-fade-in">
                <CheckCircle className="w-8 h-8 text-sky-500 mx-auto mb-2" />
                <h4 className="font-bold">Message Delivered!</h4>
                <p className="text-xs mt-1">We will reply to your inbox within a few hours.</p>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="flex flex-col gap-4">
                <input 
                  type="text" 
                  value={contactForm.name}
                  onChange={(e) => setContactForm({...contactForm, name: e.target.value})}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500"
                  placeholder="Your Name" 
                  required 
                />
                <input 
                  type="email" 
                  value={contactForm.email}
                  onChange={(e) => setContactForm({...contactForm, email: e.target.value})}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500"
                  placeholder="Your Email" 
                  required 
                />
                <textarea 
                  rows={4}
                  value={contactForm.msg}
                  onChange={(e) => setContactForm({...contactForm, msg: e.target.value})}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-sky-500"
                  placeholder="Your Inquiry Details..."
                  required 
                />
                <button 
                  type="submit" 
                  className="bg-slate-900 text-white font-bold py-2.5 rounded-xl hover:bg-slate-800 transition-all text-sm"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer Branding */}
      <footer className="bg-slate-950 text-slate-400 py-12 px-6 border-t border-slate-900 mt-20">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="bg-sky-500 p-1.5 rounded-lg text-white">
              <Heart className="w-4 h-4 fill-white/10" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">CureBuddy</span>
          </div>
          <span className="text-xs">&copy; {new Date().getFullYear()} CureBuddy Inc. All rights reserved.</span>
          <div className="flex gap-4 text-xs">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Use</a>
            <a href="#" className="hover:text-white transition-colors">HIPAA Disclosures</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
