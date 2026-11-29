/**
 * WAYNEX AI - Module 1: Student Onboarding (Multi-Step Wizard)
 * ---------------------------------------------------------------------------
 * Collects the student's profile across 3 simple steps:
 *   1. Academic Basics (Name, Degree, Branch, Year)
 *   2. Current Skills & Interests (interactive chips + custom add)
 *   3. Career Goal & Weekly Schedule (Goal or "Not sure", hours/week, weeks)
 * Also lets the user pre-fill the Demo Student right in the form.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { config, storage } = window.Waynex;

  const SUGGESTED_SKILLS = [
    "Python", "Basic Maths", "JavaScript", "HTML/CSS", "C/C++", "Java",
    "SQL", "Git", "React", "Node.js", "Data Structures", "Statistics",
    "Linux", "Figma", "Cloud Basics",
  ];

  const SUGGESTED_INTERESTS = [
    "AI", "Problem Solving", "Web Development", "Data & Analytics",
    "UI/UX Design", "Cybersecurity", "Cloud & DevOps", "APIs & Backend",
  ];

  const GOAL_OPTIONS = [
    "Not sure",
    ...config.AVAILABLE_ROLES.map((r) => r.title),
  ];

  function toggleItem(list, item) {
    const idx = list.findIndex((x) => x.toLowerCase() === item.toLowerCase());
    if (idx >= 0) list.splice(idx, 1);
    else list.push(item);
  }

  function renderStep1(state, app) {
    const degrees = ["B.Tech", "B.E.", "BCA", "B.Sc (CS/IT)", "M.Tech", "MCA", "Other / Self-Taught"];
    const years = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Fresh Graduate"];

    return `
      <div class="form-grid">
        <div class="form-group">
          <label for="student-name-input">Full Name</label>
          <input id="student-name-input" class="input" type="text" required placeholder="e.g. Aarav Sharma" value="${app.escapeHtml(state.name)}" />
        </div>
        <div class="form-group">
          <label for="student-degree-input">Degree / Program</label>
          <select id="student-degree-input" class="select">
            ${degrees.map((d) => `<option value="${d}" ${state.degree === d ? "selected" : ""}>${d}</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="student-branch-input">Branch / Major</label>
          <input id="student-branch-input" class="input" type="text" required placeholder="e.g. Computer Science" value="${app.escapeHtml(state.branch)}" />
        </div>
        <div class="form-group">
          <label for="student-year-input">Current Year / Status</label>
          <select id="student-year-input" class="select">
            ${years.map((y) => `<option value="${y}" ${state.year === y ? "selected" : ""}>${y}</option>`).join("")}
          </select>
        </div>
      </div>
    `;
  }

  function renderStep2(state, app) {
    const allSkills = [...new Set([...SUGGESTED_SKILLS, ...state.skills])];
    const allInterests = [...new Set([...SUGGESTED_INTERESTS, ...state.interests])];

    return `
      <div class="form-group" style="margin-bottom:1.5rem;">
        <label>Current Skills (click chips to select)</label>
        <div class="chip-group" style="margin-bottom:0.65rem;">
          ${allSkills
            .map((sk) => {
              const active = state.skills.some((s) => s.toLowerCase() === sk.toLowerCase());
              return `<button type="button" class="chip-btn ${active ? "selected" : ""}" data-skill-chip="${app.escapeHtml(sk)}">${active ? "✓ " : "+ "}${app.escapeHtml(sk)}</button>`;
            })
            .join("")}
        </div>
        <div class="input-with-btn">
          <input id="custom-skill-input" type="text" class="input" placeholder="Add another skill (e.g. Docker, TypeScript)..." />
          <button type="button" id="add-custom-skill-btn" class="btn btn-secondary btn-sm">Add Skill</button>
        </div>
      </div>

      <div class="form-group">
        <label>Your Tech Interests</label>
        <div class="chip-group" style="margin-bottom:0.65rem;">
          ${allInterests
            .map((item) => {
              const active = state.interests.some((i) => i.toLowerCase() === item.toLowerCase());
              return `<button type="button" class="chip-btn ${active ? "selected" : ""}" data-interest-chip="${app.escapeHtml(item)}">${active ? "✓ " : "+ "}${app.escapeHtml(item)}</button>`;
            })
            .join("")}
        </div>
        <div class="input-with-btn">
          <input id="custom-interest-input" type="text" class="input" placeholder="Add another interest (e.g. Robotics, FinTech)..." />
          <button type="button" id="add-custom-interest-btn" class="btn btn-secondary btn-sm">Add Interest</button>
        </div>
      </div>
    `;
  }

  function renderStep3(state, app) {
    return `
      <div class="form-grid">
        <div class="form-group" style="grid-column: 1 / -1;">
          <label for="career-goal-select">Current Career Goal</label>
          <select id="career-goal-select" class="select">
            ${GOAL_OPTIONS.map((g) => `<option value="${app.escapeHtml(g)}" ${state.careerGoal === g ? "selected" : ""}>${app.escapeHtml(g)}</option>`).join("")}
          </select>
          <span class="help-text">Choose "Not sure" if you want WAYNEX AI to figure out your best fit.</span>
        </div>

        <div class="form-group">
          <label for="weekly-hours-input">Weekly Learning Hours: <strong id="weekly-hours-val" class="text-cyan">${state.weeklyHours} hrs/week</strong></label>
          <input id="weekly-hours-input" type="range" min="3" max="35" step="1" value="${state.weeklyHours}" />
          <span class="help-text">How many hours per week can you consistently dedicate?</span>
        </div>

        <div class="form-group">
          <label for="target-weeks-input">Target Timeline: <strong id="target-weeks-val" class="text-cyan">${state.targetWeeks} weeks</strong></label>
          <input id="target-weeks-input" type="range" min="4" max="24" step="2" value="${state.targetWeeks}" />
          <span class="help-text">Your roadmap will be structured strictly inside this timeline.</span>
        </div>
      </div>
    `;
  }

  function renderOnboarding(container, app) {
    const existing = storage.getProfile();
    let step = 1;

    const state = {
      name: existing?.name || "",
      degree: existing?.degree || "B.Tech",
      branch: existing?.branch || "Computer Science",
      year: existing?.year || "2nd Year",
      skills: existing?.skills ? [...existing.skills] : [],
      interests: existing?.interests ? [...existing.interests] : [],
      careerGoal: existing?.careerGoal || "Not sure",
      weeklyHours: existing?.weeklyHours || 10,
      targetWeeks: existing?.targetWeeks || 12,
    };

    function syncInputs() {
      if (step === 1) {
        state.name = container.querySelector("#student-name-input")?.value.trim() || "";
        state.degree = container.querySelector("#student-degree-input")?.value || state.degree;
        state.branch = container.querySelector("#student-branch-input")?.value.trim() || state.branch;
        state.year = container.querySelector("#student-year-input")?.value || state.year;
      } else if (step === 3) {
        state.careerGoal = container.querySelector("#career-goal-select")?.value || state.careerGoal;
        state.weeklyHours = Number(container.querySelector("#weekly-hours-input")?.value || state.weeklyHours);
        state.targetWeeks = Number(container.querySelector("#target-weeks-input")?.value || state.targetWeeks);
      }
    }

    function draw() {
      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>${existing ? "Your Student Profile" : "Welcome to WAYNEX AI"}</h1>
              <p class="muted">Tell us about your background so AI builds recommendations around you.</p>
            </div>
            <button type="button" id="onboard-demo-btn" class="btn btn-secondary btn-sm">
              ✨ Pre-fill demo student
            </button>
          </div>

          <div class="glass-card">
            <div class="wizard-steps" role="tablist" aria-label="Onboarding steps">
              <div class="wizard-pill ${step === 1 ? "active" : step > 1 ? "done" : ""}">1. Academic Basics</div>
              <div class="wizard-pill ${step === 2 ? "active" : step > 2 ? "done" : ""}">2. Skills &amp; Interests</div>
              <div class="wizard-pill ${step === 3 ? "active" : ""}">3. Goal &amp; Schedule</div>
            </div>

            <form id="onboarding-form">
              ${step === 1 ? renderStep1(state, app) : ""}
              ${step === 2 ? renderStep2(state, app) : ""}
              ${step === 3 ? renderStep3(state, app) : ""}

              <div style="display:flex; justify-content:space-between; margin-top:1.5rem; gap:0.75rem; flex-wrap:wrap;">
                ${step > 1
                  ? `<button type="button" id="wizard-prev" class="btn btn-ghost">← Back</button>`
                  : `<span></span>`}
                ${step < 3
                  ? `<button type="submit" class="btn btn-primary">Continue →</button>`
                  : `<button type="submit" class="btn btn-primary">Save Profile &amp; Explore Careers →</button>`}
              </div>
            </form>
          </div>
        </div>
      `;

      // Pre-fill demo student directly into the form so the user can review or submit
      container.querySelector("#onboard-demo-btn")?.addEventListener("click", () => {
        const d = config.DEMO_STUDENT_PROFILE;
        state.name = d.name;
        state.degree = d.degree;
        state.branch = d.branch;
        state.year = d.year;
        state.skills = [...d.skills];
        state.interests = [...d.interests];
        state.careerGoal = d.careerGoal;
        state.weeklyHours = d.weeklyHours;
        state.targetWeeks = d.targetWeeks;
        draw();
        app.showToast("Pre-filled demo student (B.Tech CS, 2nd Year, 10 hrs/wk, 12 weeks).", "info");
      });

      container.querySelector("#wizard-prev")?.addEventListener("click", () => {
        syncInputs();
        step = Math.max(1, step - 1);
        draw();
      });

      if (step === 2) {
        container.querySelectorAll("[data-skill-chip]").forEach((btn) => {
          btn.addEventListener("click", () => {
            toggleItem(state.skills, btn.dataset.skillChip);
            draw();
          });
        });

        const skillInput = container.querySelector("#custom-skill-input");
        const addSkill = () => {
          const val = (skillInput?.value || "").trim();
          if (val && !state.skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
            state.skills.push(val);
          }
          if (skillInput) skillInput.value = "";
          draw();
        };
        container.querySelector("#add-custom-skill-btn")?.addEventListener("click", addSkill);
        skillInput?.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addSkill();
          }
        });

        container.querySelectorAll("[data-interest-chip]").forEach((btn) => {
          btn.addEventListener("click", () => {
            toggleItem(state.interests, btn.dataset.interestChip);
            draw();
          });
        });

        const intInput = container.querySelector("#custom-interest-input");
        const addInterest = () => {
          const val = (intInput?.value || "").trim();
          if (val && !state.interests.some((i) => i.toLowerCase() === val.toLowerCase())) {
            state.interests.push(val);
          }
          if (intInput) intInput.value = "";
          draw();
        };
        container.querySelector("#add-custom-interest-btn")?.addEventListener("click", addInterest);
        intInput?.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            addInterest();
          }
        });
      }

      if (step === 3) {
        const hrsSlider = container.querySelector("#weekly-hours-input");
        const hrsLabel = container.querySelector("#weekly-hours-val");
        hrsSlider?.addEventListener("input", () => {
          state.weeklyHours = Number(hrsSlider.value);
          if (hrsLabel) hrsLabel.textContent = `${state.weeklyHours} hrs/week`;
        });

        const wksSlider = container.querySelector("#target-weeks-input");
        const wksLabel = container.querySelector("#target-weeks-val");
        wksSlider?.addEventListener("input", () => {
          state.targetWeeks = Number(wksSlider.value);
          if (wksLabel) wksLabel.textContent = `${state.targetWeeks} weeks`;
        });
      }

      container.querySelector("#onboarding-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        syncInputs();

        if (step === 1 && !state.name.trim()) {
          app.showToast("Please enter your name to continue.", "warning");
          return;
        }
        if (step === 2 && state.skills.length === 0 && state.interests.length === 0) {
          app.showToast("Select at least one skill or interest so AI can match your profile.", "warning");
          return;
        }

        if (step < 3) {
          step += 1;
          draw();
          return;
        }

        // Clear stale career recommendations when profile changes so AI re-analyses
        storage.saveProfile(state);
        storage.saveCareerRecs(null);
        app.refreshChrome();
        app.showToast(`Profile saved for ${state.name}! Analysing career matches...`, "success");
        app.navigate("careers");
      });
    }

    draw();
  }

  window.Waynex.modules.onboarding = renderOnboarding;
})();
