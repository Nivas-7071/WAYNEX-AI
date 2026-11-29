/**
 * WAYNEX AI - Main Application Controller
 * Manages state, views, onboarding multi-step form, AI calls, and live progress updates.
 */

const App = {
  currentView: "profile",
  onboardingStep: 1,
  isOfflineNotice: false,

  // Temporary in-memory state for active quiz
  quizState: {
    questions: [],
    currentIndex: 0,
    answers: []
  },

  // Draft profile while editing onboarding form
  draftProfile: {
    name: "",
    degree: "B.Tech",
    branch: "CSE",
    year: "2nd Year",
    skills: [],
    interests: [],
    goal: "Not sure",
    weeklyHours: 10,
    targetWeeks: 12
  },

  init() {
    this.bindGlobalEvents();

    // Support ?demo=1 from landing page
    const params = new URLSearchParams(window.location.search);
    if (params.get("demo") === "1") {
      this.loadDemoStudent(false);
    } else {
      const savedProfile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
      if (savedProfile) {
        this.draftProfile = { ...this.draftProfile, ...savedProfile };
      }
    }

    this.updateHeaderUI();
    this.render();
  },

  bindGlobalEvents() {
    // Sidebar navigation
    document.querySelectorAll("#sidebarNav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.navigate(btn.dataset.view);
        document.getElementById("sidebar").classList.remove("open");
      });
    });

    // Stepper navigation
    document.querySelectorAll("#journeyStepper .stepper-step").forEach((btn) => {
      btn.addEventListener("click", () => this.navigate(btn.dataset.view));
    });

    // Mobile menu toggle
    document.getElementById("mobileMenuBtn").addEventListener("click", () => {
      document.getElementById("sidebar").classList.toggle("open");
    });

    // Demo & Reset buttons
    document.getElementById("loadDemoBtn").addEventListener("click", () => {
      this.loadDemoStudent(true);
    });

    document.getElementById("resetDataBtn").addEventListener("click", () => {
      Storage.resetStudentData(false);
      this.draftProfile = {
        name: "",
        degree: "B.Tech",
        branch: "CSE",
        year: "2nd Year",
        skills: [],
        interests: [],
        goal: "Not sure",
        weeklyHours: 10,
        targetWeeks: 12
      };
      this.onboardingStep = 1;
      this.quizState = { questions: [], currentIndex: 0, answers: [] };
      this.updateHeaderUI();
      this.navigate("profile");
    });
  },

  loadDemoStudent(goToCareer = true) {
    Storage.resetStudentData(false);
    const demo = JSON.parse(JSON.stringify(FallbackData.demoProfile));
    Storage.set(CONFIG.STORAGE_KEYS.PROFILE, demo);
    this.draftProfile = demo;
    this.onboardingStep = 1;
    this.updateHeaderUI();
    if (goToCareer) {
      this.navigate("career");
    } else {
      this.currentView = "career";
    }
  },

  navigate(view) {
    this.currentView = view;
    this.updateHeaderUI();
    this.render();
  },

  updateHeaderUI() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    const selectedCareer = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);
    const assessment = Storage.get(CONFIG.STORAGE_KEYS.ASSESSMENT);
    const gaps = Storage.get(CONFIG.STORAGE_KEYS.GAPS_AND_PROJECTS);
    const roadmap = Storage.get(CONFIG.STORAGE_KEYS.ROADMAP);

    // Topbar student name & career badge
    document.getElementById("topStudentName").textContent = profile?.name || "New Student";
    const careerBadge = document.getElementById("topCareerBadge");
    if (selectedCareer) {
      careerBadge.textContent = selectedCareer;
      careerBadge.style.display = "inline-flex";
    } else {
      careerBadge.style.display = "none";
    }

    // AI Mode badge
    const modeBadge = document.getElementById("aiModeBadge");
    if (AI.hasKey()) {
      modeBadge.textContent = `Gemini AI (${CONFIG.GEMINI_MODEL})`;
      modeBadge.className = "badge badge-success";
    } else {
      modeBadge.textContent = "Offline Mode (Sample Data)";
      modeBadge.className = "badge badge-warning";
    }

    // Sidebar active state
    document.querySelectorAll("#sidebarNav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === this.currentView);
    });

    // Stepper state
    const completedMap = {
      profile: Boolean(profile),
      career: Boolean(selectedCareer),
      assess: Boolean(assessment),
      gaps: Boolean(gaps),
      roadmap: Boolean(roadmap)
    };

    document.querySelectorAll("#journeyStepper .stepper-step").forEach((btn) => {
      const v = btn.dataset.view;
      btn.classList.toggle("active", v === this.currentView);
      btn.classList.toggle("completed", Boolean(completedMap[v]) && v !== this.currentView);
    });
  },

  escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  },

  offlineBannerHTML(wasOffline) {
    if (!wasOffline && AI.hasKey()) return "";
    return `
      <div class="offline-notice">
        <span>⚠️ <strong>Offline mode:</strong> Showing built-in sample data. Add your Gemini API key in Settings for live AI generation.</span>
        <button class="btn btn-secondary btn-sm" onclick="App.navigate('settings')">Add API Key</button>
      </div>
    `;
  },

  renderLoading(message) {
    document.getElementById("pageContent").innerHTML = `
      <div class="loading-banner">
        <div class="spinner"></div>
        <div>
          <strong>${this.escapeHTML(message)}</strong>
          <div style="font-size: 0.85rem; color: var(--text-muted);">Personalising output for your profile...</div>
        </div>
      </div>
    `;
  },

  render() {
    switch (this.currentView) {
      case "profile":
        this.renderProfile();
        break;
      case "career":
        this.renderCareer();
        break;
      case "assess":
        this.renderAssess();
        break;
      case "gaps":
        this.renderGaps();
        break;
      case "roadmap":
        this.renderRoadmap();
        break;
      case "projects":
        this.renderProjects();
        break;
      case "dashboard":
        this.renderDashboard();
        break;
      case "interview":
        this.renderInterview();
        break;
      case "settings":
        this.renderSettings();
        break;
      default:
        this.renderProfile();
    }
  },

  /* ========================================================================
     1. ONBOARDING PROFILE (Multi-step Form)
     ======================================================================== */
  renderProfile() {
    const p = this.draftProfile;
    const step = this.onboardingStep;
    const skillPresets = ["Python", "Basic Maths", "HTML", "CSS", "JavaScript", "Java", "C++", "SQL", "Git"];
    const interestPresets = ["AI", "Problem Solving", "Web Development", "Data Science", "Cloud", "Cybersecurity"];

    let stepHTML = "";
    if (step === 1) {
      stepHTML = `
        <h3 style="margin-bottom: 1rem;">Step 1 of 3: Academic Background</h3>
        <div class="grid-2">
          <div class="form-group">
            <label for="profName">Full Name</label>
            <input id="profName" type="text" placeholder="e.g. Aarav Sharma" value="${this.escapeHTML(p.name)}" />
          </div>
          <div class="form-group">
            <label for="profDegree">Degree</label>
            <input id="profDegree" type="text" placeholder="e.g. B.Tech, B.Sc, BCA" value="${this.escapeHTML(p.degree)}" />
          </div>
          <div class="form-group">
            <label for="profBranch">Branch / Major</label>
            <input id="profBranch" type="text" placeholder="e.g. CSE, IT, ECE" value="${this.escapeHTML(p.branch)}" />
          </div>
          <div class="form-group">
            <label for="profYear">Current Year / Status</label>
            <select id="profYear">
              ${["1st Year", "2nd Year", "3rd Year", "4th Year", "Fresh Graduate"].map(
                (y) => `<option value="${y}" ${p.year === y ? "selected" : ""}>${y}</option>`
              ).join("")}
            </select>
          </div>
        </div>
        <div style="display:flex; justify-content:flex-end; margin-top:1rem;">
          <button id="step1Next" class="btn btn-primary">Next: Skills &amp; Interests →</button>
        </div>
      `;
    } else if (step === 2) {
      stepHTML = `
        <h3 style="margin-bottom: 1rem;">Step 2 of 3: Skills &amp; Interests</h3>
        <div class="form-group">
          <label>Your Current Skills</label>
          <div class="chip-input-row">
            <input id="skillInput" type="text" placeholder="Type a skill and click Add (e.g. Python)" />
            <button id="addSkillBtn" type="button" class="btn btn-secondary">Add</button>
          </div>
          <div class="chips-wrap" id="skillsChips">
            ${p.skills.map((s, idx) => `
              <span class="chip">${this.escapeHTML(s)} <button type="button" onclick="App.removeChip('skills', ${idx})">×</button></span>
            `).join("")}
          </div>
          <div class="chips-wrap" style="margin-top:0.75rem;">
            ${skillPresets.map((s) => `<button type="button" class="chip-preset" onclick="App.addChip('skills', '${s}')">+ ${s}</button>`).join("")}
          </div>
        </div>

        <div class="form-group" style="margin-top:1.5rem;">
          <label>Your Interests</label>
          <div class="chip-input-row">
            <input id="interestInput" type="text" placeholder="Type an interest and click Add (e.g. AI)" />
            <button id="addInterestBtn" type="button" class="btn btn-secondary">Add</button>
          </div>
          <div class="chips-wrap" id="interestsChips">
            ${p.interests.map((s, idx) => `
              <span class="chip">${this.escapeHTML(s)} <button type="button" onclick="App.removeChip('interests', ${idx})">×</button></span>
            `).join("")}
          </div>
          <div class="chips-wrap" style="margin-top:0.75rem;">
            ${interestPresets.map((s) => `<button type="button" class="chip-preset" onclick="App.addChip('interests', '${s}')">+ ${s}</button>`).join("")}
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:1.25rem;">
          <button id="step2Back" class="btn btn-secondary">← Back</button>
          <button id="step2Next" class="btn btn-primary">Next: Goals &amp; Schedule →</button>
        </div>
      `;
    } else {
      stepHTML = `
        <h3 style="margin-bottom: 1rem;">Step 3 of 3: Goal &amp; Weekly Commitment</h3>
        <div class="grid-3">
          <div class="form-group">
            <label for="profGoal">Career Goal (or "Not sure")</label>
            <input id="profGoal" type="text" placeholder="Not sure" value="${this.escapeHTML(p.goal)}" />
          </div>
          <div class="form-group">
            <label for="profHours">Weekly Study Hours</label>
            <input id="profHours" type="number" min="2" max="50" value="${Number(p.weeklyHours) || 10}" />
          </div>
          <div class="form-group">
            <label for="profWeeks">Target Timeline (Weeks)</label>
            <input id="profWeeks" type="number" min="4" max="24" value="${Number(p.targetWeeks) || 12}" />
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:1.25rem;">
          <button id="step3Back" class="btn btn-secondary">← Back</button>
          <button id="saveProfileBtn" class="btn btn-primary">Save &amp; Explore Careers →</button>
        </div>
      `;
    }

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student Onboarding</h1>
          <p>Tell WAYNEX AI about your background so every recommendation fits you.</p>
        </div>
      </div>
      <div class="glass-card card-pad">
        <div class="progress-track" style="margin-bottom: 1.4rem;">
          <div class="progress-fill" style="width: ${(step / 3) * 100}%;"></div>
        </div>
        ${stepHTML}
      </div>
    `;

    // Bind step events
    if (step === 1) {
      document.getElementById("step1Next").addEventListener("click", () => {
        const name = document.getElementById("profName").value.trim();
        this.draftProfile.name = name || "Student";
        this.draftProfile.degree = document.getElementById("profDegree").value.trim() || "B.Tech";
        this.draftProfile.branch = document.getElementById("profBranch").value.trim() || "CSE";
        this.draftProfile.year = document.getElementById("profYear").value;
        this.onboardingStep = 2;
        this.renderProfile();
      });
    } else if (step === 2) {
      document.getElementById("addSkillBtn").addEventListener("click", () => {
        const val = document.getElementById("skillInput").value.trim();
        if (val) this.addChip("skills", val);
      });
      document.getElementById("addInterestBtn").addEventListener("click", () => {
        const val = document.getElementById("interestInput").value.trim();
        if (val) this.addChip("interests", val);
      });
      document.getElementById("step2Back").addEventListener("click", () => {
        this.onboardingStep = 1;
        this.renderProfile();
      });
      document.getElementById("step2Next").addEventListener("click", () => {
        this.onboardingStep = 3;
        this.renderProfile();
      });
    } else {
      document.getElementById("step3Back").addEventListener("click", () => {
        this.onboardingStep = 2;
        this.renderProfile();
      });
      document.getElementById("saveProfileBtn").addEventListener("click", () => {
        this.draftProfile.goal = document.getElementById("profGoal").value.trim() || "Not sure";
        this.draftProfile.weeklyHours = Number(document.getElementById("profHours").value) || 10;
        this.draftProfile.targetWeeks = Number(document.getElementById("profWeeks").value) || 12;

        Storage.set(CONFIG.STORAGE_KEYS.PROFILE, this.draftProfile);
        // Clear old downstream recommendations so they regenerate for updated profile
        localStorage.removeItem(CONFIG.STORAGE_KEYS.CAREERS);
        this.updateHeaderUI();
        this.navigate("career");
      });
    }
  },

  addChip(field, value) {
    if (!this.draftProfile[field].includes(value)) {
      this.draftProfile[field].push(value);
      this.renderProfile();
    }
  },

  removeChip(field, index) {
    this.draftProfile[field].splice(index, 1);
    this.renderProfile();
  },

  /* ========================================================================
     2. CAREER EXPLORATION
     ======================================================================== */
  async renderCareer() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    if (!profile) {
      document.getElementById("pageContent").innerHTML = `
        <div class="glass-card card-pad">
          <h2>Complete Your Profile First</h2>
          <p style="color:var(--text-muted); margin:0.6rem 0 1.2rem;">Please complete onboarding or click "Load demo student" in the top bar.</p>
          <button class="btn btn-primary" onclick="App.navigate('profile')">Go to Onboarding</button>
        </div>
      `;
      return;
    }

    let careerData = Storage.get(CONFIG.STORAGE_KEYS.CAREERS);
    let wasOffline = !AI.hasKey();

    if (!careerData) {
      this.renderLoading("Analysing your profile for best-fit tech careers...");
      const res = await AI.recommendCareers(profile);
      careerData = res.data;
      wasOffline = res.offline;
      Storage.set(CONFIG.STORAGE_KEYS.CAREERS, careerData);
    }

    const selected = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Career Exploration</h1>
          <p>Top AI-matched paths based on ${this.escapeHTML(profile.name)}'s skills and interests.</p>
        </div>
        <button id="refreshCareersBtn" class="btn btn-secondary btn-sm">↻ Re-analyse</button>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <div class="glass-card card-pad" style="margin-bottom: 1.5rem; border-color: rgba(34, 211, 238, 0.35);">
        <div style="display:flex; flex-wrap:wrap; gap:1.25rem; justify-content:space-between;">
          <div style="flex:1; min-width:240px;">
            <span class="badge badge-cyan">Suggested Next Step</span>
            <p style="margin-top:0.45rem;">${this.escapeHTML(careerData.suggestedNextStep)}</p>
          </div>
          <div style="flex:1; min-width:240px;">
            <span class="badge badge-purple">Suggested Action</span>
            <p style="margin-top:0.45rem;">${this.escapeHTML(careerData.suggestedAction)}</p>
          </div>
        </div>
      </div>

      <h3 style="margin-bottom: 1rem;">Top 3 Recommended Careers</h3>
      <div class="grid-3" style="margin-bottom: 2rem;">
        ${careerData.recommended.map((c) => {
          const isSelected = selected === c.title;
          return `
            <div class="glass-card card-pad" style="display:flex; flex-direction:column; justify-content:space-between; ${isSelected ? "border-color: var(--cyan);" : ""}">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.7rem;">
                  <span class="badge badge-cyan">${c.matchPercent}% Match</span>
                  ${isSelected ? '<span class="badge badge-success">Selected</span>' : ""}
                </div>
                <h3 style="margin-bottom:0.5rem;">${this.escapeHTML(c.title)}</h3>
                <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:1rem;">${this.escapeHTML(c.whyItFits)}</p>
                <div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:0.4rem;">Required Skills:</div>
                <div class="chips-wrap" style="margin-top:0; margin-bottom:1.2rem;">
                  ${(c.requiredSkills || []).map((s) => `<span class="badge badge-purple">${this.escapeHTML(s)}</span>`).join("")}
                </div>
              </div>
              <button class="btn ${isSelected ? "btn-cyan" : "btn-primary"}" onclick="App.selectCareer('${this.escapeHTML(c.title).replace(/'/g, "\\'")}')">
                ${isSelected ? "Continue with Role →" : "Select Career"}
              </button>
            </div>
          `;
        }).join("")}
      </div>

      <h3 style="margin-bottom: 0.9rem;">Browse Other Tech Roles</h3>
      <div class="grid-3">
        ${(careerData.otherRoles || []).map((r) => `
          <div class="glass-card card-pad" style="display:flex; align-items:center; justify-content:space-between; gap:0.8rem;">
            <div>
              <div style="font-weight:600;">${this.escapeHTML(r.title)}</div>
              <span class="badge badge-blue" style="margin-top:0.35rem;">${this.escapeHTML(r.tag)}</span>
            </div>
            <button class="btn btn-secondary btn-sm" onclick="App.selectCareer('${this.escapeHTML(r.title).replace(/'/g, "\\'")}')">Select</button>
          </div>
        `).join("")}
      </div>
    `;

    document.getElementById("refreshCareersBtn").addEventListener("click", () => {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.CAREERS);
      this.renderCareer();
    });
  },

  selectCareer(careerTitle) {
    const prev = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);
    Storage.set(CONFIG.STORAGE_KEYS.SELECTED_CAREER, careerTitle);
    if (prev !== careerTitle) {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.ASSESSMENT);
      localStorage.removeItem(CONFIG.STORAGE_KEYS.GAPS_AND_PROJECTS);
      localStorage.removeItem(CONFIG.STORAGE_KEYS.ROADMAP);
      localStorage.removeItem(CONFIG.STORAGE_KEYS.INTERVIEW_PREP);
      this.quizState = { questions: [], currentIndex: 0, answers: [] };
    }
    this.updateHeaderUI();
    this.navigate("assess");
  },

  /* ========================================================================
     3. SKILL ASSESSMENT (5-question quiz, 1 question at a time)
     ======================================================================== */
  async renderAssess() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    const career = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);

    if (!profile || !career) {
      document.getElementById("pageContent").innerHTML = `
        <div class="glass-card card-pad">
          <h2>Select a Career First</h2>
          <p style="color:var(--text-muted); margin:0.6rem 0 1.2rem;">Choose a target career in Career Exploration before starting the skill quiz.</p>
          <button class="btn btn-primary" onclick="App.navigate('career')">Explore Careers</button>
        </div>
      `;
      return;
    }

    const savedResult = Storage.get(CONFIG.STORAGE_KEYS.ASSESSMENT);
    if (savedResult) {
      this.renderAssessmentResult(savedResult, career);
      return;
    }

    let wasOffline = !AI.hasKey();
    if (this.quizState.questions.length === 0) {
      this.renderLoading(`Generating a 5-question ${career} skill quiz...`);
      const res = await AI.generateQuiz(profile, career);
      this.quizState.questions = res.data;
      this.quizState.currentIndex = 0;
      this.quizState.answers = [];
      wasOffline = res.offline;
    }

    const idx = this.quizState.currentIndex;
    const total = this.quizState.questions.length;
    const qObj = this.quizState.questions[idx];
    const selectedOpt = this.quizState.answers[idx];

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Skill Assessment: ${this.escapeHTML(career)}</h1>
          <p>Question ${idx + 1} of ${total} • Topic: ${this.escapeHTML(qObj.topic || "Core")}</p>
        </div>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <div class="glass-card card-pad">
        <div class="progress-track" style="margin-bottom: 1.5rem;">
          <div class="progress-fill" style="width: ${((idx + 1) / total) * 100}%;"></div>
        </div>

        <h3 style="margin-bottom: 1.25rem; line-height:1.45;">${this.escapeHTML(qObj.question)}</h3>

        <div>
          ${qObj.options.map((opt, optIdx) => `
            <button class="quiz-option ${selectedOpt === optIdx ? "selected" : ""}" onclick="App.pickQuizOption(${optIdx})">
              <strong>${String.fromCharCode(65 + optIdx)}.</strong> ${this.escapeHTML(opt)}
            </button>
          `).join("")}
        </div>

        <div style="display:flex; justify-content:space-between; margin-top:1.25rem;">
          <button class="btn btn-secondary" ${idx === 0 ? "disabled style='opacity:0.45'" : ""} onclick="App.prevQuizQuestion()">← Previous</button>
          <button id="nextQuizBtn" class="btn btn-primary" ${selectedOpt === undefined ? "disabled style='opacity:0.45'" : ""}>
            ${idx === total - 1 ? "Finish &amp; See Score →" : "Next Question →"}
          </button>
        </div>
      </div>
    `;

    document.getElementById("nextQuizBtn").addEventListener("click", () => {
      if (this.quizState.answers[idx] === undefined) return;
      if (idx < total - 1) {
        this.quizState.currentIndex++;
        this.renderAssess();
      } else {
        this.finishQuiz();
      }
    });
  },

  pickQuizOption(optIdx) {
    this.quizState.answers[this.quizState.currentIndex] = optIdx;
    this.renderAssess();
  },

  prevQuizQuestion() {
    if (this.quizState.currentIndex > 0) {
      this.quizState.currentIndex--;
      this.renderAssess();
    }
  },

  finishQuiz() {
    let score = 0;
    const strengths = [];
    const weaknesses = [];

    this.quizState.questions.forEach((q, i) => {
      const topic = q.topic || `Topic ${i + 1}`;
      if (this.quizState.answers[i] === q.correctIndex) {
        score++;
        if (!strengths.includes(topic)) strengths.push(topic);
      } else {
        if (!weaknesses.includes(topic)) weaknesses.push(topic);
      }
    });

    const result = {
      score,
      total: this.quizState.questions.length,
      strengths: strengths.length ? strengths : ["Willingness to learn"],
      weaknesses: weaknesses.length ? weaknesses : ["Advanced applied practice"]
    };

    Storage.set(CONFIG.STORAGE_KEYS.ASSESSMENT, result);
    this.updateHeaderUI();
    this.renderAssessmentResult(result, Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER));
  },

  renderAssessmentResult(result, career) {
    const pct = Math.round((result.score / result.total) * 100);
    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Assessment Complete</h1>
          <p>Results for ${this.escapeHTML(career)}</p>
        </div>
        <button id="retakeQuizBtn" class="btn btn-secondary btn-sm">↻ Retake Quiz</button>
      </div>

      <div class="grid-3" style="margin-bottom: 1.5rem;">
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.85rem;">Quiz Score</div>
          <div style="font-size:2.2rem; font-weight:700;" class="gradient-text">${result.score} / ${result.total} (${pct}%)</div>
        </div>
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.85rem; margin-bottom:0.5rem;">Strengths</div>
          <div class="chips-wrap" style="margin-top:0;">
            ${result.strengths.map((s) => `<span class="badge badge-success">✓ ${this.escapeHTML(s)}</span>`).join("")}
          </div>
        </div>
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.85rem; margin-bottom:0.5rem;">Focus Areas</div>
          <div class="chips-wrap" style="margin-top:0;">
            ${result.weaknesses.map((w) => `<span class="badge badge-warning">• ${this.escapeHTML(w)}</span>`).join("")}
          </div>
        </div>
      </div>

      <button class="btn btn-primary" onclick="App.navigate('gaps')">Analyse Skill Gaps &amp; Projects →</button>
    `;

    document.getElementById("retakeQuizBtn").addEventListener("click", () => {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.ASSESSMENT);
      this.quizState = { questions: [], currentIndex: 0, answers: [] };
      this.renderAssess();
    });
  },

  /* ========================================================================
     4. SKILL GAP ANALYSIS (combined with Projects in 1 AI call)
     ======================================================================== */
  async ensureGapsAndProjects() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    const career = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);
    const assessment = Storage.get(CONFIG.STORAGE_KEYS.ASSESSMENT);
    if (!profile || !career) return null;

    let data = Storage.get(CONFIG.STORAGE_KEYS.GAPS_AND_PROJECTS);
    let wasOffline = !AI.hasKey();
    if (!data) {
      this.renderLoading("Analysing your skill gaps and matching portfolio projects...");
      const res = await AI.analyzeGapsAndProjects(profile, career, assessment);
      data = res.data;
      wasOffline = res.offline;
      Storage.set(CONFIG.STORAGE_KEYS.GAPS_AND_PROJECTS, data);
      this.updateHeaderUI();
    }
    return { data, wasOffline, profile, career };
  },

  async renderGaps() {
    const bundle = await this.ensureGapsAndProjects();
    if (!bundle) {
      document.getElementById("pageContent").innerHTML = `
        <div class="glass-card card-pad">
          <h2>Select a Career First</h2>
          <p style="color:var(--text-muted); margin:0.6rem 0 1.2rem;">Pick a target career to see your personalised skill gap analysis.</p>
          <button class="btn btn-primary" onclick="App.navigate('career')">Go to Career Exploration</button>
        </div>
      `;
      return;
    }

    const { data, wasOffline, career } = bundle;
    const priorityClass = (p) => {
      const low = (p || "").toLowerCase();
      if (low === "high") return "badge-danger";
      if (low === "medium") return "badge-warning";
      return "badge-blue";
    };

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Skill Gap Analysis</h1>
          <p>Comparing your current profile against <strong>${this.escapeHTML(career)}</strong> requirements.</p>
        </div>
        <button class="btn btn-primary" onclick="App.navigate('roadmap')">Build Personalised Roadmap →</button>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <div class="grid-2" style="margin-bottom: 1.5rem;">
        <div class="glass-card card-pad">
          <h3 style="margin-bottom:0.75rem;">Existing Skills</h3>
          <div class="chips-wrap" style="margin-top:0;">
            ${(data.existingSkills || []).map((s) => `<span class="badge badge-success">✓ ${this.escapeHTML(s)}</span>`).join("")}
          </div>

          <h3 style="margin:1.35rem 0 0.75rem;">Skills to Develop</h3>
          <div style="display:flex; flex-direction:column; gap:0.55rem;">
            ${(data.skillsToDevelop || []).map((item) => `
              <div style="display:flex; justify-content:space-between; align-items:center; padding:0.5rem 0.75rem; background:rgba(255,255,255,0.03); border-radius:8px;">
                <span>${this.escapeHTML(item.skill)}</span>
                <span class="badge ${priorityClass(item.priority)}">${this.escapeHTML(item.priority)} Priority</span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="glass-card card-pad">
          <h3 style="margin-bottom:0.4rem;">Current vs Required Skills</h3>
          <p style="font-size:0.83rem; color:var(--text-muted); margin-bottom:1.1rem;">
            <span style="color:var(--purple-light);">■ Current</span> &nbsp;
            <span style="color:var(--blue);">■ Required</span>
          </p>
          ${(data.skillChart || []).map((row) => `
            <div class="chart-row">
              <div class="chart-labels">
                <span>${this.escapeHTML(row.skill)}</span>
                <span style="color:var(--text-muted);">${row.current}% / ${row.required}%</span>
              </div>
              <div class="dual-bar-track">
                <div class="bar-required" style="width:${row.required}%;"></div>
                <div class="bar-current" style="width:${row.current}%;"></div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card card-pad">
          <span class="badge badge-danger">Biggest Gap</span>
          <p style="margin-top:0.6rem;">${this.escapeHTML(data.biggestGap)}</p>
        </div>
        <div class="glass-card card-pad">
          <span class="badge badge-cyan">Recommended Next Step</span>
          <p style="margin-top:0.6rem;">${this.escapeHTML(data.nextStep)}</p>
        </div>
      </div>
    `;
  },

  /* ========================================================================
     5. PERSONALISED ROADMAP
     ======================================================================== */
  async renderRoadmap() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    const career = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER);
    const assessment = Storage.get(CONFIG.STORAGE_KEYS.ASSESSMENT);

    if (!profile || !career) {
      document.getElementById("pageContent").innerHTML = `
        <div class="glass-card card-pad">
          <h2>Select a Career First</h2>
          <p style="color:var(--text-muted); margin:0.6rem 0 1.2rem;">Choose your target career to generate a week-by-week roadmap.</p>
          <button class="btn btn-primary" onclick="App.navigate('career')">Go to Career Exploration</button>
        </div>
      `;
      return;
    }

    let roadmap = Storage.get(CONFIG.STORAGE_KEYS.ROADMAP);
    let wasOffline = !AI.hasKey();

    if (!roadmap) {
      this.renderLoading(`Building your ${profile.targetWeeks}-week ${career} roadmap...`);
      const res = await AI.generateRoadmap(profile, career, assessment);
      roadmap = res.data;
      wasOffline = res.offline;
      Storage.set(CONFIG.STORAGE_KEYS.ROADMAP, roadmap);
      this.updateHeaderUI();
    }

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Personalised Roadmap</h1>
          <p>${this.escapeHTML(career)} • ${profile.weeklyHours} hrs/week • ${profile.targetWeeks} weeks</p>
        </div>
        <div style="display:flex; gap:0.6rem;">
          <button id="regenRoadmapBtn" class="btn btn-secondary btn-sm">↻ Regenerate</button>
          <button class="btn btn-primary btn-sm" onclick="App.navigate('dashboard')">View Dashboard →</button>
        </div>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <!-- Summary Table (matches PDF Example 3) -->
      <div class="glass-card card-pad" style="margin-bottom: 1.5rem;">
        <h3 style="margin-bottom: 0.9rem;">Phase Overview</h3>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Timeline</th>
                <th>Learning Focus</th>
                <th>Suggested Activity</th>
              </tr>
            </thead>
            <tbody>
              ${(roadmap.summaryTable || []).map((row) => `
                <tr>
                  <td><strong>${this.escapeHTML(row.timeline)}</strong></td>
                  <td><span class="badge badge-purple">${this.escapeHTML(row.focus)}</span></td>
                  <td>${this.escapeHTML(row.activity)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- Week-by-Week Action Plan -->
      <h3 style="margin-bottom: 1rem;">Week-by-Week Tasks</h3>
      <div class="grid-2">
        ${(roadmap.weeks || []).map((wk, wIdx) => `
          <div class="glass-card card-pad">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem;">
              <span class="badge badge-cyan">${this.escapeHTML(wk.phase)}</span>
            </div>
            <h4 style="margin-bottom:0.4rem;">${this.escapeHTML(wk.title)}</h4>
            <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:0.85rem;">
              🏁 <strong>Milestone:</strong> ${this.escapeHTML(wk.milestone)}
            </p>

            <div>
              ${(wk.tasks || []).map((t, tIdx) => `
                <label class="task-item ${t.done ? "done" : ""}">
                  <input type="checkbox" ${t.done ? "checked" : ""} onchange="App.toggleTask(${wIdx}, ${tIdx})" />
                  <span>${this.escapeHTML(t.text)}</span>
                </label>
              `).join("")}
            </div>

            <div style="margin-top:0.8rem; font-size:0.8rem; color:var(--text-muted);">
              📚 <strong>Study Topics:</strong> ${(wk.resources || []).map((r) => this.escapeHTML(r)).join(" • ")}
            </div>
          </div>
        `).join("")}
      </div>
    `;

    document.getElementById("regenRoadmapBtn").addEventListener("click", () => {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.ROADMAP);
      this.renderRoadmap();
    });
  },

  toggleTask(weekIndex, taskIndex) {
    const roadmap = Storage.get(CONFIG.STORAGE_KEYS.ROADMAP);
    if (!roadmap || !roadmap.weeks[weekIndex]) return;
    const task = roadmap.weeks[weekIndex].tasks[taskIndex];
    task.done = !task.done;
    Storage.set(CONFIG.STORAGE_KEYS.ROADMAP, roadmap);

    // Re-render current view so Dashboard or Roadmap updates immediately
    if (this.currentView === "roadmap") {
      this.renderRoadmap();
    } else if (this.currentView === "dashboard") {
      this.renderDashboard();
    }
  },

  /* ========================================================================
     6. PROJECT RECOMMENDATIONS
     ======================================================================== */
  async renderProjects() {
    const bundle = await this.ensureGapsAndProjects();
    if (!bundle) {
      document.getElementById("pageContent").innerHTML = `
        <div class="glass-card card-pad">
          <h2>Select a Career First</h2>
          <p style="color:var(--text-muted); margin:0.6rem 0 1.2rem;">Pick a target career to unlock tailored project recommendations.</p>
          <button class="btn btn-primary" onclick="App.navigate('career')">Go to Career Exploration</button>
        </div>
      `;
      return;
    }

    const { data, wasOffline, career } = bundle;
    const started = Storage.get(CONFIG.STORAGE_KEYS.STARTED_PROJECTS, []);

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Recommended Projects</h1>
          <p>4–6 hands-on portfolio projects tailored for <strong>${this.escapeHTML(career)}</strong>.</p>
        </div>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <div class="grid-2">
        ${(data.projects || []).map((proj) => {
          const isStarted = started.includes(proj.title);
          return `
            <div class="glass-card card-pad" style="display:flex; flex-direction:column; justify-content:space-between; ${isStarted ? "border-color: var(--cyan);" : ""}">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="badge badge-purple">${this.escapeHTML(proj.difficulty)}</span>
                  <span class="badge badge-blue">⏱ ~${proj.hours} hrs</span>
                </div>
                <h3 style="margin-bottom:0.5rem;">${this.escapeHTML(proj.title)}</h3>
                <p style="color:var(--text-muted); font-size:0.9rem; margin-bottom:0.9rem;">${this.escapeHTML(proj.description)}</p>
                <div class="chips-wrap" style="margin-top:0; margin-bottom:1.1rem;">
                  ${(proj.skills || []).map((s) => `<span class="badge badge-cyan">${this.escapeHTML(s)}</span>`).join("")}
                </div>
              </div>
              <button class="btn ${isStarted ? "btn-cyan" : "btn-primary"}" onclick="App.toggleProject('${this.escapeHTML(proj.title).replace(/'/g, "\\'")}')">
                ${isStarted ? "✓ Project Started (Click to Pause)" : "Start Project"}
              </button>
            </div>
          `;
        }).join("")}
      </div>
    `;
  },

  toggleProject(title) {
    const started = Storage.get(CONFIG.STORAGE_KEYS.STARTED_PROJECTS, []);
    const idx = started.indexOf(title);
    if (idx >= 0) {
      started.splice(idx, 1);
    } else {
      started.push(title);
    }
    Storage.set(CONFIG.STORAGE_KEYS.STARTED_PROJECTS, started);
    this.renderProjects();
  },

  /* ========================================================================
     7. PROGRESS DASHBOARD
     ======================================================================== */
  getDashboardStats() {
    const roadmap = Storage.get(CONFIG.STORAGE_KEYS.ROADMAP);
    const startedProjects = Storage.get(CONFIG.STORAGE_KEYS.STARTED_PROJECTS, []);
    let totalTasks = 0;
    let doneTasks = 0;
    let completedMilestones = 0;
    const totalMilestones = roadmap?.weeks?.length || 0;

    if (roadmap?.weeks) {
      roadmap.weeks.forEach((wk) => {
        const tasks = wk.tasks || [];
        totalTasks += tasks.length;
        const wkDone = tasks.filter((t) => t.done).length;
        doneTasks += wkDone;
        if (tasks.length > 0 && wkDone === tasks.length) {
          completedMilestones++;
        }
      });
    }

    const percent = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
    return { totalTasks, doneTasks, completedMilestones, totalMilestones, startedProjects: startedProjects.length, percent };
  },

  renderDashboard() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE);
    const career = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER) || "Target Career";
    const roadmap = Storage.get(CONFIG.STORAGE_KEYS.ROADMAP);
    const gaps = Storage.get(CONFIG.STORAGE_KEYS.GAPS_AND_PROJECTS);
    const savedInsight = Storage.get(CONFIG.STORAGE_KEYS.AI_INSIGHT);
    const stats = this.getDashboardStats();

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Progress Dashboard</h1>
          <p>Live tracking for ${this.escapeHTML(profile?.name || "Student")} • ${this.escapeHTML(career)}</p>
        </div>
        <button id="aiInsightBtn" class="btn btn-primary">✨ AI Insight</button>
      </div>

      <div class="grid-4" style="margin-bottom: 1.5rem;">
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.84rem;">Overall Progress</div>
          <div style="font-size:2rem; font-weight:700;" class="gradient-text">${stats.percent}%</div>
          <div class="progress-track" style="margin-top:0.5rem;">
            <div class="progress-fill" style="width:${stats.percent}%;"></div>
          </div>
        </div>
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.84rem;">Tasks Completed</div>
          <div style="font-size:2rem; font-weight:700;">${stats.doneTasks} / ${stats.totalTasks}</div>
        </div>
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.84rem;">Milestones Reached</div>
          <div style="font-size:2rem; font-weight:700;">${stats.completedMilestones} / ${stats.totalMilestones}</div>
        </div>
        <div class="glass-card card-pad">
          <div style="color:var(--text-muted); font-size:0.84rem;">Projects Started</div>
          <div style="font-size:2rem; font-weight:700; color:var(--cyan);">${stats.startedProjects}</div>
        </div>
      </div>

      <div id="insightContainer" class="glass-card card-pad" style="margin-bottom: 1.5rem; border-color: rgba(34, 211, 238, 0.35);">
        <span class="badge badge-cyan">AI Progress Insight</span>
        <p id="insightText" style="margin-top:0.55rem;">
          ${this.escapeHTML(savedInsight || "Click 'AI Insight' above for a personalised analysis of your current progress.")}
        </p>
      </div>

      <div class="grid-2">
        <div class="glass-card card-pad">
          <h3 style="margin-bottom:0.9rem;">Quick Task Checklist</h3>
          ${roadmap?.weeks ? roadmap.weeks.slice(0, 3).map((wk, wIdx) => `
            <div style="margin-bottom:0.9rem;">
              <div style="font-size:0.85rem; font-weight:600; color:var(--cyan); margin-bottom:0.35rem;">${this.escapeHTML(wk.title)}</div>
              ${(wk.tasks || []).map((t, tIdx) => `
                <label class="task-item ${t.done ? "done" : ""}">
                  <input type="checkbox" ${t.done ? "checked" : ""} onchange="App.toggleTask(${wIdx}, ${tIdx})" />
                  <span>${this.escapeHTML(t.text)}</span>
                </label>
              `).join("")}
            </div>
          `).join("") : `<p style="color:var(--text-muted);">Generate your roadmap first to see tasks here.</p>`}
        </div>

        <div class="glass-card card-pad">
          <h3 style="margin-bottom:0.9rem;">Skill Readiness Bars</h3>
          ${gaps?.skillChart ? gaps.skillChart.map((row) => `
            <div class="chart-row">
              <div class="chart-labels">
                <span>${this.escapeHTML(row.skill)}</span>
                <span style="color:var(--text-muted);">${Math.min(100, row.current + Math.round(stats.percent * 0.3))}%</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${Math.min(100, row.current + Math.round(stats.percent * 0.3))}%;"></div>
              </div>
            </div>
          `).join("") : `<p style="color:var(--text-muted);">Run Skill Gap Analysis to view your skill bars.</p>`}
        </div>
      </div>
    `;

    document.getElementById("aiInsightBtn").addEventListener("click", async () => {
      const box = document.getElementById("insightText");
      box.textContent = "Analysing your progress...";
      const res = await AI.generateProgressInsight(profile || FallbackData.demoProfile, career, stats);
      Storage.set(CONFIG.STORAGE_KEYS.AI_INSIGHT, res.data);
      box.textContent = res.data;
    });
  },

  /* ========================================================================
     8. INTERVIEW PREP (8 questions + 5 resume tips)
     ======================================================================== */
  async renderInterview() {
    const profile = Storage.get(CONFIG.STORAGE_KEYS.PROFILE) || FallbackData.demoProfile;
    const career = Storage.get(CONFIG.STORAGE_KEYS.SELECTED_CAREER) || "AI/ML Engineer";

    let prep = Storage.get(CONFIG.STORAGE_KEYS.INTERVIEW_PREP);
    let wasOffline = !AI.hasKey();

    if (!prep) {
      this.renderLoading(`Preparing interview questions and resume tips for ${career}...`);
      const res = await AI.generateInterviewPrep(profile, career);
      prep = res.data;
      wasOffline = res.offline;
      Storage.set(CONFIG.STORAGE_KEYS.INTERVIEW_PREP, prep);
    }

    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Interview Prep</h1>
          <p>8 likely interview questions &amp; 5 resume tips for <strong>${this.escapeHTML(career)}</strong>.</p>
        </div>
        <button id="regenInterviewBtn" class="btn btn-secondary btn-sm">↻ Refresh Questions</button>
      </div>

      ${this.offlineBannerHTML(wasOffline)}

      <div class="grid-2">
        <div class="glass-card card-pad">
          <h3 style="margin-bottom:1rem;">8 Likely Interview Questions</h3>
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            ${(prep.questions || []).map((item, i) => `
              <div style="padding:0.85rem; background:rgba(255,255,255,0.03); border-radius:10px; border:1px solid var(--border-subtle);">
                <div style="font-weight:600; margin-bottom:0.35rem;">Q${i + 1}. ${this.escapeHTML(item.q)}</div>
                <div style="font-size:0.85rem; color:var(--cyan);">💡 Tip: ${this.escapeHTML(item.tip)}</div>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="glass-card card-pad" style="align-self:start;">
          <h3 style="margin-bottom:1rem;">5 Resume &amp; Career Tips</h3>
          <ul style="list-style:none; display:flex; flex-direction:column; gap:0.8rem;">
            ${(prep.tips || []).map((tip, i) => `
              <li style="display:flex; gap:0.7rem; align-items:flex-start; padding:0.75rem; background:rgba(124,58,237,0.1); border-radius:10px;">
                <span class="badge badge-purple">${i + 1}</span>
                <span style="font-size:0.92rem;">${this.escapeHTML(tip)}</span>
              </li>
            `).join("")}
          </ul>
        </div>
      </div>
    `;

    document.getElementById("regenInterviewBtn").addEventListener("click", () => {
      localStorage.removeItem(CONFIG.STORAGE_KEYS.INTERVIEW_PREP);
      this.renderInterview();
    });
  },

  /* ========================================================================
     9. SETTINGS (Gemini API Key)
     ======================================================================== */
  renderSettings() {
    const currentKey = Storage.getString(CONFIG.STORAGE_KEYS.API_KEY);
    document.getElementById("pageContent").innerHTML = `
      <div class="page-header">
        <div>
          <h1>Settings</h1>
          <p>Configure your Google Gemini API key. Saved locally in your browser's LocalStorage.</p>
        </div>
      </div>

      <div class="glass-card card-pad" style="max-width:640px;">
        <div class="form-group">
          <label for="apiKeyInput">Google Gemini API Key</label>
          <input id="apiKeyInput" type="password" placeholder="Paste your AIza... key here" value="${this.escapeHTML(currentKey)}" />
        </div>
        <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1.1rem;">
          Configured Model (in <code>js/config.js</code>): <strong>${this.escapeHTML(CONFIG.GEMINI_MODEL)}</strong><br/>
          If no key is set or an API call fails, WAYNEX AI automatically switches to built-in sample data (Offline mode).
        </p>
        <div style="display:flex; gap:0.75rem;">
          <button id="saveKeyBtn" class="btn btn-primary">Save Key</button>
          <button id="clearKeyBtn" class="btn btn-danger">Clear Key</button>
        </div>
        <div id="keySaveStatus" style="margin-top:0.85rem; font-size:0.9rem; color:var(--cyan);"></div>
      </div>
    `;

    document.getElementById("saveKeyBtn").addEventListener("click", () => {
      const val = document.getElementById("apiKeyInput").value.trim();
      Storage.setString(CONFIG.STORAGE_KEYS.API_KEY, val);
      this.updateHeaderUI();
      document.getElementById("keySaveStatus").textContent = val
        ? "✓ API key saved in LocalStorage. Live Gemini AI is now active!"
        : "API key cleared. Running in Offline mode.";
    });

    document.getElementById("clearKeyBtn").addEventListener("click", () => {
      Storage.setString(CONFIG.STORAGE_KEYS.API_KEY, "");
      document.getElementById("apiKeyInput").value = "";
      this.updateHeaderUI();
      document.getElementById("keySaveStatus").textContent = "API key removed. Running in Offline mode.";
    });
  }
};

// Boot the app once DOM is ready
document.addEventListener("DOMContentLoaded", () => App.init());
