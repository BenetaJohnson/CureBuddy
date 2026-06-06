const API_BASE_URL = "http://127.0.0.1:8080/api";

// Helper to check if backend is online
async function isBackendOnline() {
    try {
        const res = await fetch("http://127.0.0.1:8080/", { method: "GET", signal: AbortSignal.timeout(1000) });
        return res.ok;
    } catch {
        return false;
    }
}

// Mock database store in localStorage for standalone frontend operation
const initMockDB = () => {
    if (typeof window === "undefined") return;
    
    if (!localStorage.getItem("cb_tenants")) {
        localStorage.setItem("cb_tenants", JSON.stringify([
            { id: 1, name: "City Medical Center", domain: "citymed.org", tenant_type: "hospital", subscription: "professional", status: "active", created_at: new Date().toISOString() },
            { id: 2, name: "Downtown Family Clinic", domain: "downtownclinic.com", tenant_type: "clinic", subscription: "free", status: "active", created_at: new Date().toISOString() },
            { id: 3, name: "St. Jude Medical College", domain: "stjude.edu", tenant_type: "college", subscription: "enterprise", status: "active", created_at: new Date().toISOString() }
        ]));
    }
    
    if (!localStorage.getItem("cb_users")) {
        localStorage.setItem("cb_users", JSON.stringify([
            // Super Admin
            { id: 1, email: "super@curebuddy.com", name: "Dr. Amanda Ross", role: "super_admin", tenant_id: null, tenant_name: "Platform Admin", is_active: true },
            // Org Admins
            { id: 2, email: "admin@citymed.org", name: "Arthur Dent", role: "org_admin", tenant_id: 1, tenant_name: "City Medical Center", is_active: true },
            // Doctors
            { id: 3, email: "doctor@citymed.org", name: "Dr. Sarah Jenkins", role: "doctor", tenant_id: 1, tenant_name: "City Medical Center", specialty: "Cardiology", license_number: "LIC-10023", bio: "Interventional Cardiologist with 12+ years experience.", fee: 120.0, location: "OPD Building, Block A", is_active: true, availability: { slots: ["09:00", "10:00", "11:00", "14:00", "15:00"] } },
            { id: 4, email: "doctor2@citymed.org", name: "Dr. James Carter", role: "doctor", tenant_id: 1, tenant_name: "City Medical Center", specialty: "General Medicine", license_number: "LIC-10099", bio: "General Medicine specialist focusing on chronic condition management.", fee: 60.0, location: "Room 102, Ground Floor", is_active: true, availability: { slots: ["09:30", "10:30", "11:30", "15:00", "16:00"] } },
            // Students
            { id: 5, email: "student@stjude.edu", name: "Emily Watson", role: "student", tenant_id: 3, tenant_name: "St. Jude Medical College", is_active: true },
            // Patients
            { id: 6, email: "patient@gmail.com", name: "John Miller", role: "patient", tenant_id: 1, tenant_name: "City Medical Center", is_active: true }
        ]));
    }
    
    if (!localStorage.getItem("cb_appointments")) {
        localStorage.setItem("cb_appointments", JSON.stringify([
            { id: 1, patient_id: 6, patient_name: "John Miller", doctor_id: 3, doctor_name: "Dr. Sarah Jenkins", doctor_specialty: "Cardiology", appointment_time: new Date(Date.now() + 86400000 * 2).toISOString().replace("T", " ").substring(0, 16), status: "scheduled", symptoms: "Occasional chest tightness and palpitations", notes: "Please bring recent ECG report." },
            { id: 2, patient_id: 6, patient_name: "John Miller", doctor_id: 4, doctor_name: "Dr. James Carter", doctor_specialty: "General Medicine", appointment_time: new Date(Date.now() - 86400000).toISOString().replace("T", " ").substring(0, 16), status: "completed", symptoms: "Seasonal dry cough and throat irritation", notes: "Advised warm saline gargles." }
        ]));
    }

    if (!localStorage.getItem("cb_records")) {
        localStorage.setItem("cb_records", JSON.stringify([
            { id: 1, patient_id: 6, file_name: "blood_test_report_may.pdf", record_type: "report", summary: "Complete blood count shows normal WBC (6,200) and platelets. Fasting glucose is slightly elevated at 104 mg/dL. Lipids indicate borderline high LDL at 131 mg/dL.", created_at: new Date(Date.now() - 86400000 * 10).toISOString(), uploaded_by_name: "John Miller" }
        ]));
    }

    if (!localStorage.getItem("cb_documents")) {
        localStorage.setItem("cb_documents", JSON.stringify([
            { id: 1, file_name: "ACC_AHA_Hypertension_Guidelines.pdf", document_type: "guideline", summary: "2017 clinical protocol for high blood pressure management. Recommends Stage 1 thresholds starting at 130/80 mmHg.", created_at: new Date(Date.now() - 86400000 * 5).toISOString() },
            { id: 2, file_name: "Inpatient_SOP_General_Ward.txt", document_type: "sop", summary: "SOP guidelines outlining nursing handovers, vital check frequencies, and emergency code triggers.", created_at: new Date(Date.now() - 86400000 * 15).toISOString() }
        ]));
    }

    if (!localStorage.getItem("cb_sessions")) {
        localStorage.setItem("cb_sessions", JSON.stringify({}));
    }
};

if (typeof window !== "undefined") {
    initMockDB();
}

// Global active session state
const getSessionUser = () => {
    if (typeof window === "undefined") return null;
    const userStr = sessionStorage.getItem("cb_session_user");
    return userStr ? JSON.parse(userStr) : null;
};

const setSessionUser = (user: any, token: string = "mock-token-123") => {
    if (typeof window === "undefined") return;
    sessionStorage.setItem("cb_session_user", JSON.stringify(user));
    sessionStorage.setItem("cb_session_token", token);
};

const clearSession = () => {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem("cb_session_user");
    sessionStorage.removeItem("cb_session_token");
};

// Generic Fetch Wrapper
const fetchAPI = async (endpoint: string, options: RequestInit = {}) => {
    const token = typeof window !== "undefined" ? sessionStorage.getItem("cb_session_token") : null;
    const headers = {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        ...(options.headers || {})
    };

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers
        });
        
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.detail || "API Request Failed");
        }
        return await response.json();
    } catch (e: any) {
        throw new Error(e.message || "Network error");
    }
};

export const apiClient = {
    // Auth & Tenants
    login: async (email: string, password: str) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            try {
                const res = await fetchAPI("/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                });
                setSessionUser(res.user, res.access_token);
                return res;
            } catch (e: any) {
                throw new Error(e.message);
            }
        } else {
            // Mock Fallback
            const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
            const user = users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
            if (!user) throw new Error("Invalid username or password (Mock Mode)");
            
            setSessionUser(user, `mock-token-${user.id}`);
            return {
                access_token: `mock-token-${user.id}`,
                token_type: "bearer",
                user
            };
        }
    },
    
    registerTenant: async (name: string, domain: string, tenant_type: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/auth/register-tenant", {
                method: "POST",
                body: JSON.stringify({ name, domain, tenant_type })
            });
        } else {
            const tenants = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
            const newTenant = {
                id: tenants.length + 1,
                name,
                domain,
                tenant_type,
                subscription: "free",
                status: "active",
                created_at: new Date().toISOString()
            };
            tenants.push(newTenant);
            localStorage.setItem("cb_tenants", JSON.stringify(tenants));
            return newTenant;
        }
    },

    registerUser: async (email: string, password: str, name: string, role: string, tenant_id: number | null) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/auth/register-user", {
                method: "POST",
                body: JSON.stringify({ email, password, name, role, tenant_id })
            });
        } else {
            const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
            if (users.some((u: any) => u.email === email)) throw new Error("Email already registered");
            
            const tenants = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
            const t = tenants.find((x: any) => x.id === tenant_id);
            const tenant_name = t ? t.name : "Platform Admin";

            const newUser = {
                id: users.length + 1,
                email,
                name,
                role,
                tenant_id,
                tenant_name,
                is_active: true
            };
            users.push(newUser);
            localStorage.setItem("cb_users", JSON.stringify(users));
            return newUser;
        }
    },

    getMe: async () => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            try {
                return await fetchAPI("/auth/me");
            } catch {
                return getSessionUser();
            }
        }
        return getSessionUser();
    },

    logout: () => {
        clearSession();
    },

    // Appointments & Doctor listings
    getDoctors: async (specialty?: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            const url = specialty ? `/appointments/doctors?specialty=${encodeURIComponent(specialty)}` : "/appointments/doctors";
            return await fetchAPI(url);
        } else {
            const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
            const me = getSessionUser();
            const docs = users.filter((u: any) => u.role === "doctor" && (!me || u.tenant_id === me.tenant_id));
            if (specialty) {
                return docs.filter((d: any) => d.specialty.toLowerCase().includes(specialty.toLowerCase()));
            }
            return docs;
        }
    },

    getMyAppointments: async () => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/appointments/my-appointments");
        } else {
            const allApps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
            const me = getSessionUser();
            if (!me) return [];
            
            if (me.role === "patient") {
                return allApps.filter((a: any) => a.patient_id === me.id);
            } else if (me.role === "doctor") {
                return allApps.filter((a: any) => a.doctor_id === me.id);
            } else {
                return allApps.filter((a: any) => a.tenant_id === me.tenant_id);
            }
        }
    },

    bookAppointment: async (doctorId: number, timeStr: string, symptoms?: string, notes?: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/appointments/book", {
                method: "POST",
                body: JSON.stringify({ doctor_id: doctorId, appointment_time: timeStr, symptoms, notes })
            });
        } else {
            const me = getSessionUser();
            if (!me || me.role !== "patient") throw new Error("Only patients can book");

            const allApps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
            const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
            const doc = users.find((u: any) => u.id === doctorId);
            if (!doc) throw new Error("Doctor not found");

            const newApp = {
                id: allApps.length + 1,
                patient_id: me.id,
                patient_name: me.name,
                doctor_id: doctorId,
                doctor_name: doc.name,
                doctor_specialty: doc.specialty || "General Practitioner",
                appointment_time: timeStr,
                status: "scheduled",
                symptoms: symptoms || "",
                notes: notes || ""
            };
            allApps.push(newApp);
            localStorage.setItem("cb_appointments", JSON.stringify(allApps));
            return newApp;
        }
    },

    cancelAppointment: async (id: number) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/cancel/${id}`, { method: "PUT" });
        } else {
            const allApps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
            const appIndex = allApps.findIndex((a: any) => a.id === id);
            if (appIndex !== -1) {
                allApps[appIndex].status = "cancelled";
                localStorage.setItem("cb_appointments", JSON.stringify(allApps));
                return allApps[appIndex];
            }
            throw new Error("Appointment not found");
        }
    },

    rescheduleAppointment: async (id: number, timeStr: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/reschedule/${id}`, {
                method: "PUT",
                body: JSON.stringify({ new_time: timeStr })
            });
        } else {
            const allApps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
            const appIndex = allApps.findIndex((a: any) => a.id === id);
            if (appIndex !== -1) {
                allApps[appIndex].appointment_time = timeStr;
                allApps[appIndex].status = "scheduled";
                localStorage.setItem("cb_appointments", JSON.stringify(allApps));
                return allApps[appIndex];
            }
            throw new Error("Appointment not found");
        }
    },

    matchDoctors: async (symptoms: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/appointments/match-doctors", {
                method: "POST",
                body: JSON.stringify({ symptoms })
            });
        } else {
            // Mock Doctor matching logic based on symptoms keywords
            const docs = await apiClient.getDoctors();
            const lower = symptoms.toLowerCase();
            let matchedSpecialty = "General Medicine";
            if (lower.includes("chest") || lower.includes("heart") || lower.includes("pulse")) {
                 matchedSpecialty = "Cardiology";
            }
            
            return docs.map((doc: any) => {
                const isMatch = doc.specialty.toLowerCase() === matchedSpecialty.toLowerCase();
                return {
                    doctor: doc,
                    match_score: isMatch ? 10 : 5,
                    reason: isMatch ? `Highly matched with symptoms of: '${matchedSpecialty}'` : "General recommendation"
                };
            }).sort((a: any, b: any) => b.match_score - a.match_score);
        }
    },

    // RAG and Guidelines indexing
    getDocuments: async () => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/rag/documents");
        } else {
            return JSON.parse(localStorage.getItem("cb_documents") || "[]");
        }
    },

    uploadGuideline: async (docType: string, file: File) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            const formData = new FormData();
            formData.append("document_type", docType);
            formData.append("file", file);
            
            const token = sessionStorage.getItem("cb_session_token");
            const headers = token ? { "Authorization": `Bearer ${token}` } : {};
            const res = await fetch(`${API_BASE_URL}/rag/upload`, {
                method: "POST",
                headers,
                body: formData
            });
            if (!res.ok) throw new Error("RAG Upload failed");
            return await res.json();
        } else {
            const docs = JSON.parse(localStorage.getItem("cb_documents") || "[]");
            const newDoc = {
                id: docs.length + 1,
                file_name: file.name,
                document_type: docType,
                summary: `Simulated guidelines index of ${file.name}. Covered clinical parameters.`,
                created_at: new Date().toISOString()
            };
            docs.push(newDoc);
            localStorage.setItem("cb_documents", JSON.stringify(docs));
            return newDoc;
        }
    },

    queryGuidelines: async (query: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/rag/query", {
                method: "POST",
                body: JSON.stringify({ query })
            });
        } else {
            // Mock RAG responses
            const docs = JSON.parse(localStorage.getItem("cb_documents") || "[]");
            if (docs.length === 0) {
                return {
                    answer: "No guideline documents have been indexed yet in the organizational RAG vault. Please upload an SOP or textbook PDF first.",
                    citations: []
                };
            }
            return {
                answer: `According to clinical protocols outlined in [1] '${docs[0].file_name}', standard interventions for resolving these situations dictate starting with targeted lifestyle audits. If indicators worsen, review active options as described in [2] '${docs[1]?.file_name || docs[0].file_name}'.`,
                citations: docs.slice(0, 2).map((d: any, idx: number) => ({
                    id: idx + 1,
                    file_name: d.file_name,
                    document_type: d.document_type,
                    snippet: d.summary
                }))
            };
        }
    },

    // Medical Records uploads and details
    getPatientRecords: async (patientId: number) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/records/patient/${patientId}`);
        } else {
            const allRecs = JSON.parse(localStorage.getItem("cb_records") || "[]");
            return allRecs.filter((r: any) => r.patient_id === patientId);
        }
    },

    uploadRecord: async (patientId: number, recordType: string, file: File) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            const formData = new FormData();
            formData.append("patient_id", String(patientId));
            formData.append("record_type", recordType);
            formData.append("file", file);
            
            const token = sessionStorage.getItem("cb_session_token");
            const headers = token ? { "Authorization": `Bearer ${token}` } : {};
            const res = await fetch(`${API_BASE_URL}/records/upload`, {
                method: "POST",
                headers,
                body: formData
            });
            if (!res.ok) throw new Error("Record upload failed");
            return await res.json();
        } else {
            const recs = JSON.parse(localStorage.getItem("cb_records") || "[]");
            const me = getSessionUser();
            const newRec = {
                id: recs.length + 1,
                patient_id: patientId,
                file_name: file.name,
                record_type: recordType,
                summary: `Patient medical file analysis of '${file.name}'. All normal laboratory indicators matching typical diagnostic parameters. Borderline ranges logged.`,
                created_at: new Date().toISOString(),
                uploaded_by_name: me ? me.name : "Patient Uploader"
            };
            recs.push(newRec);
            localStorage.setItem("cb_records", JSON.stringify(recs));
            return newRec;
        }
    },

    // AI Assist methods
    checkSymptoms: async (symptoms: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/ai/symptoms", { method: "POST", body: JSON.stringify({ symptoms }) });
        } else {
            const lower = symptoms.toLowerCase();
            const disclaimer = "AI-generated information is educational and should not replace professional medical advice.";
            if (lower.includes("chest") || lower.includes("breath")) {
                return {
                    conditions: ["Angina", "Myocardial Infarction", "Acid Reflux"],
                    severity: "High",
                    urgency: "Emergency",
                    specialist: "Cardiologist",
                    home_care: "Sit upright, stay calm, and avoid exertion. Seek immediate transport.",
                    emergency_indicators: "Crushing chest pain radiating to arm, heavy breathing, sudden heavy sweats.",
                    disclaimer
                };
            }
            return {
                conditions: ["Pharyngitis", "Common Cold", "Influenza"],
                severity: "Low to Moderate",
                urgency: "Routine Call",
                specialist: "General Practitioner / ENT",
                home_care: "Rest, drink warm fluids, gargle warm saline solution.",
                emergency_indicators: "Severe breathing issues, inability to swallow clear fluids, high fever exceeding 103F.",
                disclaimer
            };
        }
    },

    getHealthKnowledge: async (query: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/knowledge", { method: "POST", body: JSON.stringify({ query }) });
        } else {
            return {
                explanation: `Detailed medical information regarding '${query}'.`,
                symptoms: ["Tissue inflammation", "Varying secondary markers", "Fever/fatigue spikes"],
                causes: ["Biological vectors", "Environmental triggers", "Predisposition genetic elements"],
                risk_factors: ["Sedentary lifestyle", "Age thresholds", "Underlying conditions"],
                prevention: ["Hygienic checks", "Proper vaccination", "Dietary balances"],
                treatments: ["Symptomatic cures", "Active prescription therapeutics", "Clinical surveillance"]
            };
        }
    },

    explainMedication: async (name: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/ai/medication", { method: "POST", body: JSON.stringify({ name }) });
        } else {
            return {
                purpose: `Primary pharmacological treatment usage for '${name}'.`,
                dosage: "Consult target dosage schedules based on age, mass, and severity.",
                side_effects: ["Mild headache", "Temporary nausea", "Drowsiness"],
                warnings: ["Do not consume alongside alcohol.", "Consult doctor if nursing or pregnant."],
                precautions: "Store in a cool dry space. Keep away from direct sunlight."
            };
        }
    },

    clinicalAssistant: async (query: string, historyContext: string[] = []) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/clinical-assist", { method: "POST", body: JSON.stringify({ query, history_context: historyContext }) });
        } else {
            return {
                differential_diagnoses: ["Primary Essential Hypertension", "Secondary Renal Stenosis", "Hyperaldosteronism"],
                guideline_lookups: "2017 AHA/ACC guidelines classify Stage 2 hypertension starting at 140/90 mmHg.",
                clinical_references: ["JNC 8 Guidelines for Hypertension Care", "AHA Clinical Journal, Vol 24"],
                decision_support_advice: "Verify measurement accuracy across consecutive visits. Recommend lifestyle audits prior to starting medication."
            };
        }
    },

    studentTutor: async (query: string, mode: string = "Intermediate") => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/tutor", { method: "POST", body: JSON.stringify({ query, mode }) });
        } else {
            return {
                topic: query,
                complexity_mode: mode,
                educational_content: `[TUTOR: ${mode} mode] Explains physiological processes, pathways, and cellular elements for: '${query}'.`,
                clinical_correlation: "Tied to organic system failures and clinical signs in ward presentations.",
                review_questions: ["What is the primary rate-limiting step?", "List typical symptoms of pathway blocks."]
            };
        }
    },

    simulatePatient: async (chatHistory: any[], message: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/simulate-patient", { method: "POST", body: JSON.stringify({ chat_history: chatHistory, message }) });
        } else {
            const isEvaluation = message.toLowerCase().includes("evaluate") || message.toLowerCase().includes("grade") || message.toLowerCase().includes("done") || message.toLowerCase().includes("feedback");
            if (isEvaluation) {
                return {
                    is_patient_reply: false,
                    patient_message: "",
                    evaluation: {
                        score: 88,
                        positive_points: ["Introduced yourself politely", "Asked detailed question on chest discomfort", "Checked radiation of pain"],
                        gaps_identified: ["Omitted checking past medical history of chest issue", "Missed drug allergy checklist"],
                        overall_feedback: "Well done! Structured conversational flow. Solid bedside manner."
                    }
                };
            }
            return {
                is_patient_reply: true,
                patient_message: "Yes doctor, the pain started suddenly. It feels like a heavy squeezing right behind my chest bone. It also goes into my left shoulder.",
                evaluation: null
            };
        }
    },

    generateQuiz: async (topic: string, count: number = 3) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/quiz", { method: "POST", body: JSON.stringify({ topic, count }) });
        } else {
            return [
                {
                    type: "MCQ",
                    question: `What is the primary biological indicator of cell ischemia in ${topic}?`,
                    options: ["Anaerobic glycolysis surge", "Intracellular pH increase", "Sodium channel closing", "Increased calcium pump action"],
                    correct_option: 0,
                    explanation: "Oxygen starvation forces immediate reliance on anaerobic glycolysis, causing lactic acid generation."
                },
                {
                    type: "Case Study",
                    question: `A 62-year-old patient presents with symptoms related to ${topic}. The patient has a histories of diabetes. What is the standard diagnostic baseline?`,
                    options: ["Serum Troponin levels", "Echocardiogram within 24 hours", "Immediate stress testing", "Lipids panel check"],
                    correct_option: 0,
                    explanation: "Serum Troponin acts as the highly sensitive benchmark for checking ongoing cellular necrosis."
                }
            ];
        }
    },

    generateFlashcards: async (topic: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/flashcards", { method: "POST", body: JSON.stringify({ topic }) });
        } else {
            return [
                { front: `Primary clinical indicator of ${topic}`, back: "Characteristic markers and elevated serum enzyme counts." },
                { front: `Standard medical dosage target for ${topic}`, back: "Initial conservative threshold, titrated up per response." },
                { front: `Contraindications in ${topic} therapies`, back: "Active internal bleeding, severe renal blocks, or documented allergies." }
            ];
        }
    },

    prescriptionDraft: async (symptoms: string, notes: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI("/ai/prescription-draft", { method: "POST", body: JSON.stringify({ symptoms, notes }) });
        } else {
            return {
                medications: [
                    { name: "Aspirin 81mg EC", dosage: "1 tablet daily", duration: "Chronic use" },
                    { name: "Atorvastatin 40mg", dosage: "1 tablet nightly", duration: "Ongoing" }
                ],
                instructions: "Take statin in the evening. Report muscle pain immediately.",
                follow_up: "Check lipid profiles and liver panel in 6 weeks."
            };
        }
    },

    // Telemedicine chat state helper
    getTelemedicineSession: async (appointmentId: number) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
             return await fetchAPI(`/appointments/session/${appointmentId}`);
        } else {
            const sessions = JSON.parse(localStorage.getItem("cb_sessions") || "{}");
            if (!sessions[appointmentId]) {
                sessions[appointmentId] = {
                    id: appointmentId * 100,
                    appointment_id: appointmentId,
                    chat_transcript: [],
                    video_duration: 0,
                    status: "active",
                    clinical_notes: "",
                    prescription_draft: "",
                    prescription_approved: false
                };
                localStorage.setItem("cb_sessions", JSON.stringify(sessions));
            }
            return sessions[appointmentId];
        }
    },

    sendChatMessage: async (appointmentId: number, sender: string, message: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/session/${appointmentId}/chat`, {
                method: "POST",
                body: JSON.stringify({ sender, message })
            });
        } else {
            const sessions = JSON.parse(localStorage.getItem("cb_sessions") || "{}");
            if (!sessions[appointmentId]) return [];
            
            sessions[appointmentId].chat_transcript.push({
                sender,
                message,
                timestamp: new Date().toISOString()
            });
            localStorage.setItem("cb_sessions", JSON.stringify(sessions));
            return sessions[appointmentId].chat_transcript;
        }
    },

    updateClinicalNotes: async (appointmentId: number, notes: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/session/${appointmentId}/notes`, {
                method: "PUT",
                body: JSON.stringify({ notes })
            });
        } else {
            const sessions = JSON.parse(localStorage.getItem("cb_sessions") || "{}");
            if (sessions[appointmentId]) {
                sessions[appointmentId].clinical_notes = notes;
                localStorage.setItem("cb_sessions", JSON.stringify(sessions));
                return { status: "success", clinical_notes: notes };
            }
            throw new Error("Session not found");
        }
    },

    updatePrescriptionDraft: async (appointmentId: number, draft: string) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/session/${appointmentId}/prescription`, {
                method: "PUT",
                body: JSON.stringify({ draft })
            });
        } else {
            const sessions = JSON.parse(localStorage.getItem("cb_sessions") || "{}");
            if (sessions[appointmentId]) {
                sessions[appointmentId].prescription_draft = draft;
                sessions[appointmentId].prescription_approved = false;
                localStorage.setItem("cb_sessions", JSON.stringify(sessions));
                return { status: "success", prescription_draft: draft };
            }
            throw new Error("Session not found");
        }
    },

    approvePrescription: async (appointmentId: number) => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI(`/appointments/session/${appointmentId}/approve-prescription`, { method: "PUT" });
        } else {
            const sessions = JSON.parse(localStorage.getItem("cb_sessions") || "{}");
            if (sessions[appointmentId]) {
                sessions[appointmentId].prescription_approved = true;
                sessions[appointmentId].status = "completed";
                localStorage.setItem("cb_sessions", JSON.stringify(sessions));
                
                // Complete actual appointment status
                const allApps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
                const appIndex = allApps.findIndex((a: any) => a.id === appointmentId);
                if (appIndex !== -1) {
                    allApps[appIndex].status = "completed";
                    localStorage.setItem("cb_appointments", JSON.stringify(allApps));
                }
                
                return { status: "completed", prescription_approved: true };
            }
            throw new Error("Session not found");
        }
    },

    // Analytics
    getHospitalAnalytics: async () => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/analytics/hospital");
        } else {
            const apps = JSON.parse(localStorage.getItem("cb_appointments") || "[]");
            const docs = await apiClient.getDoctors();
            const recs = JSON.parse(localStorage.getItem("cb_records") || "[]");
            const guides = JSON.parse(localStorage.getItem("cb_documents") || "[]");
            
            const scheduled = apps.filter((a: any) => a.status === "scheduled").length;
            const completed = apps.filter((a: any) => a.status === "completed").length;
            const cancelled = apps.filter((a: any) => a.status === "cancelled").length;

            return {
                appointments: { total: apps.length, scheduled, completed, cancelled },
                staff: { active_doctors: docs.length, active_patients: 12 },
                revenue: { total: completed * 120.0, pending: scheduled * 120.0 },
                knowledge_base: { uploaded_guidelines: guides.length, patient_medical_records: recs.length },
                telemedicine: { total_sessions: completed, video_minutes: completed * 15, chat_messages: completed * 18 }
            };
        }
    },

    getPlatformAnalytics: async () => {
        const isOnline = await isBackendOnline();
        if (isOnline) {
            return await fetchAPI("/analytics/platform");
        } else {
            const tenants = JSON.parse(localStorage.getItem("cb_tenants") || "[]");
            const users = JSON.parse(localStorage.getItem("cb_users") || "[]");
            
            const subCounts = tenants.reduce((acc: any, t: any) => {
                acc[t.subscription] = (acc[t.subscription] || 0) + 1;
                return acc;
            }, {});
            
            const typeCounts = tenants.reduce((acc: any, t: any) => {
                acc[t.tenant_type] = (acc[t.tenant_type] || 0) + 1;
                return acc;
            }, {});

            const proCount = subCounts["professional"] || 0;
            const entCount = subCounts["enterprise"] || 0;
            const mrr = (proCount * 150.0) + (entCount * 800.0);

            return {
                platform: { total_users: users.length, total_tenants: tenants.length, active_tenants: tenants.length },
                subscription_breakdown: subCounts,
                tenant_type_breakdown: typeCounts,
                financials: { mrr, arr: mrr * 12 },
                ai_cost_analytics: {
                    total_queries: 284,
                    estimated_tokens: 384000,
                    total_cost_usd: 0.0288,
                    tenant_breakdown: tenants.map((t: any) => ({
                         tenant_id: t.id,
                         tenant_name: t.name,
                         subscription: t.subscription,
                         queries: t.id * 35 + 10,
                         cost: round((t.id * 35 + 10) * 1200 * 0.000000075, 4)
                    }))
                }
            };
        }
    }
};

const round = (num: number, dec: number) => {
    return Math.round(num * Math.pow(10, dec)) / Math.pow(10, dec);
};
