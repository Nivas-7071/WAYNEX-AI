/**
 * WAYNEX AI - Module 5: Personalised Roadmap
 * ---------------------------------------------------------------------------
 * Generates a week-by-week phased learning plan sized to the student's
 * weeklyHours and targetWeeks, skipping introductory basics already passed
 * in the skill assessment. Ticking tasks updates progress immediately.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { storage, ai, fallback } = window.Waynex;

  function buildRoadmapPrompt(profile, career, assessment, gaps, customNote) {
    const passedSkills = (assessment?.strengths || []).join(", ") || "None verified yet";
    const topGaps =
      (gaps?.skillsToDevelop || []).map((g) => `${g.skill} (${g.priority})`).join(", ") ||
      (career.coreSkills || []).join(", ");

    return `You are a senior tech mentor building a realistic week-by-week learning roadmap.

Student Profile:
- Name: ${profile.name}
- Education: ${profile.degree} in ${profile.branch} (${profile.year})
- Stated Skills: ${(profile.skills || []).join(", ") || "Beginner"}
- Weekly Hours: ${profile.weeklyHours} hours/week
- Target Timeline: ${profile.targetWeeks} weeks
- Target Career: ${career.title}
- Skills Already Known from Assessment (SKIP intro basics for these): ${passedSkills}
- Priority Skill Gaps: ${topGaps}
- Biggest Gap: ${gaps?.biggestGap?.skill || "Core applied skills"}
${customNote ? `- Student Focus Note: ${customNote}` : ""}

Rules:
1. Divide the ${profile.targetWeeks} weeks into 3 or 4 logical phases (e.g. "Weeks 1–3").
2. Keep weekly tasks realistic for ${profile.weeklyHours} hours/week.
3. Skip introductory basics for skills the student already passed (${passedSkills}).
4. For resources, describe ONLY the resource type and topic (e.g. "Documentation: PyTorch Tensors", "Interactive Course: freeCodeCamp SQL") — NEVER invent URLs.

Return STRICT JSON ONLY matching this exact schema:
{
  "careerTitle": "${career.title}",
  "weeklyHours": ${profile.weeklyHours},
  "totalWeeks": ${profile.targetWeeks},
  "skippedBasics": ["Skill Name"],
  "adaptationNote": "1-sentence summary of how this roadmap adapts to their assessment and weekly hours.",
  "phases": [
    {
      "id": "phase-1",
      "weeks": "Weeks 1–3",
      "focus": "Phase Learning Focus",
      "estimatedHours": 30,
      "tasks": [
        { "id": "p1-t1", "text": "Actionable task description", "skillTag": "Skill Name" }
      ],
      "suggestedActivity": "Hands-on mini activity for this phase.",
      "milestone": "Concrete milestone reached at end of phase.",
      "resources": [
        { "type": "Documentation", "topic": "Exact topic to search" }
      ]
    }
  ]
}`;
  }

  async function renderRoadmap(container, app) {
    const profile = storage.getProfile();
    const career = storage.getSelectedCareer();
    const assessment = storage.getAssessment();
    const gaps = storage.getGaps();

    if (!profile || !career) {
      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Choose a Career Path First</h2>
          <p class="muted">Complete your profile and select a target career so we can generate a personalised week-by-week roadmap.</p>
          <button type="button" class="btn btn-primary" id="roadmap-prereq-btn">${!profile ? "Go to Onboarding →" : "Choose Career →"}</button>
        </div>
      `;
      container.querySelector("#roadmap-prereq-btn")?.addEventListener("click", () => {
        app.navigate(!profile ? "onboarding" : "careers");
      });
      return;
    }

    let roadmap = storage.getRoadmap();
    let showAdjustPanel = false;

    async function generateAndRender(customNote) {
      const activeProfile = storage.getProfile() || profile;
      container.innerHTML = `
        <div class="glass-card loading-box fade-in">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Building ${app.escapeHtml(activeProfile.name)}'s ${activeProfile.targetWeeks}-Week Roadmap...</h3>
          <p class="muted">Fitting phases into ${activeProfile.weeklyHours} hrs/week and skipping basics you already know.</p>
        </div>
      `;

      const prompt = buildRoadmapPrompt(activeProfile, career, assessment, gaps, customNote || "");
      const res = await ai.callGemini(
        prompt,
        (d) => Array.isArray(d?.phases) && d.phases.length >= 2
      );

      const generated = res.ok
        ? res.data
        : fallback.getRoadmap(activeProfile, career, assessment, gaps);

      generated.phases = (generated.phases || []).map((phase, pIdx) => ({
        id: phase.id || `phase-${pIdx + 1}`,
        weeks: phase.weeks || `Phase ${pIdx + 1}`,
        focus: phase.focus || "Skill Development",
        estimatedHours: Number(phase.estimatedHours) || activeProfile.weeklyHours * 3,
        tasks: (phase.tasks || []).map((t, tIdx) => ({
          id: t.id || `p${pIdx}-t${tIdx}-${Date.now()}`,
          text: typeof t === "string" ? t : t.text,
          skillTag: t.skillTag || career.coreSkills?.[0] || "Core",
          completed: false,
        })),
        suggestedActivity: phase.suggestedActivity || "Complete a hands-on mini exercise.",
        milestone: phase.milestone || "Phase milestone achieved.",
        resources: Array.isArray(phase.resources) ? phase.resources : [],
      }));

      generated.careerTitle = career.title;
      roadmap = generated;
      storage.saveRoadmap(roadmap);
      storage.logActivity(
        "Generated personalised roadmap",
        `${activeProfile.targetWeeks} weeks • ${activeProfile.weeklyHours} hrs/wk`
      );
      app.refreshChrome();
      renderView();
    }

    function renderView() {
      const activeProfile = storage.getProfile() || profile;
      const allTasks = roadmap.phases.flatMap((p) => p.tasks || []);
      const doneCount = allTasks.filter((t) => t.completed).length;
      const pct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Personalised Roadmap — ${app.escapeHtml(career.title)}</h1>
              <p class="muted">${roadmap.totalWeeks || activeProfile.targetWeeks} weeks • ${roadmap.weeklyHours || activeProfile.weeklyHours} hrs/week • ${doneCount}/${allTasks.length} tasks done (${pct}%)</p>
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" id="toggle-adjust-btn" class="btn btn-secondary btn-sm">⚙️ Adjust Pace</button>
              <button type="button" id="regenerate-roadmap-btn" class="btn btn-ghost btn-sm">🔄 Regenerate roadmap</button>
              <button type="button" id="goto-projects-btn" class="btn btn-primary btn-sm">View Projects →</button>
            </div>
          </div>

          <!-- Inline Pace Adjustment Form -->
          <div id="adjust-panel" class="glass-card ${showAdjustPanel ? "" : "hidden"}" style="margin-bottom:1.25rem; border-color: var(--primary);">
            <h3 style="font-size:1.05rem; margin-bottom:0.75rem;">Adjust Schedule &amp; Regenerate</h3>
            <form id="adjust-roadmap-form" class="form-grid">
              <div class="form-group">
                <label for="adj-hours">Weekly Hours</label>
                <input id="adj-hours" type="number" min="2" max="40" class="input" value="${activeProfile.weeklyHours}" />
              </div>
              <div class="form-group">
                <label for="adj-weeks">Target Weeks</label>
                <input id="adj-weeks" type="number" min="4" max="24" class="input" value="${activeProfile.targetWeeks}" />
              </div>
              <div class="form-group" style="grid-column: 1 / -1;">
                <label for="adj-note">Optional Focus Request</label>
                <input id="adj-note" type="text" class="input" placeholder="e.g. Focus more on practical projects or prepare for internship interviews" />
              </div>
              <div style="grid-column: 1 / -1; display:flex; justify-content:flex-end; gap:0.6rem;">
                <button type="button" id="cancel-adjust-btn" class="btn btn-ghost btn-sm">Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Regenerate roadmap</button>
              </div>
            </form>
          </div>

          <!-- Adaptive Summary Bar -->
          <div class="glass-card" style="margin-bottom:1.4rem; border-color: rgba(34, 211, 238, 0.35);">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.65rem;">
              <div>
                <span class="badge badge-cyan">⚡ Adaptive Plan</span>
                <span class="small" style="margin-left:0.5rem;">${app.escapeHtml(roadmap.adaptationNote || "Tailored to your diagnostic results and weekly schedule.")}</span>
              </div>
              <span class="badge badge-purple">${pct}% Complete</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>

          <!-- Phases -->
          ${roadmap.phases
            .map((phase, pIdx) => {
              const pTasks = phase.tasks || [];
              const pDone = pTasks.filter((t) => t.completed).length;
              const milestoneDone = pTasks.length > 0 && pDone === pTasks.length;

              return `
                <section class="glass-card phase-card" style="${milestoneDone ? "border-color: rgba(16, 185, 129, 0.5);" : ""}">
                  <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.9rem;">
                    <div>
                      <span class="badge badge-purple">${app.escapeHtml(phase.weeks)}</span>
                      ${phase.estimatedHours ? `<span class="badge" style="margin-left:0.35rem;">~${phase.estimatedHours} hrs</span>` : ""}
                      <h2 style="font-size:1.22rem; margin-top:0.5rem;">${app.escapeHtml(phase.focus)}</h2>
                    </div>
                    <span class="badge ${milestoneDone ? "badge-green" : "badge-amber"}">
                      ${milestoneDone ? "✓ Milestone Reached" : `${pDone}/${pTasks.length} Tasks`}
                    </span>
                  </div>

                  <div style="margin-bottom:1rem;">
                    ${pTasks
                      .map(
                        (task) => `
                      <label class="task-item ${task.completed ? "completed" : ""}">
                        <input type="checkbox" class="roadmap-task-cb" data-phase="${pIdx}" data-task-id="${app.escapeHtml(task.id)}" ${task.completed ? "checked" : ""} />
                        <div style="flex:1;">
                          <div class="task-text">${app.escapeHtml(task.text)}</div>
                          ${task.skillTag ? `<span class="badge" style="margin-top:0.25rem; font-size:0.7rem;">${app.escapeHtml(task.skillTag)}</span>` : ""}
                        </div>
                      </label>
                    `
                      )
                      .join("")}
                  </div>

                  <div class="grid-2" style="gap:0.85rem;">
                    <div class="info-box">
                      <strong class="text-cyan">🛠️ Suggested Activity</strong>
                      <span class="small">${app.escapeHtml(phase.suggestedActivity)}</span>
                    </div>
                    <div class="info-box">
                      <strong style="color:#6EE7B7;">🏁 Milestone</strong>
                      <span class="small">${app.escapeHtml(phase.milestone)}</span>
                    </div>
                  </div>

                  ${(phase.resources || []).length
                    ? `
                    <div style="margin-top:0.9rem; padding-top:0.85rem; border-top:1px solid var(--border-subtle);">
                      <div class="small" style="font-weight:600; margin-bottom:0.45rem;">Free Resource Suggestions (topics to search):</div>
                      <div class="chip-group">
                        ${phase.resources
                          .map((r) => `<span class="badge badge-cyan">${app.escapeHtml(r.type)}: ${app.escapeHtml(r.topic)}</span>`)
                          .join("")}
                      </div>
                    </div>
                  `
                    : ""}
                </section>
              `;
            })
            .join("")}
        </div>
      `;

      container.querySelector("#toggle-adjust-btn")?.addEventListener("click", () => {
        showAdjustPanel = !showAdjustPanel;
        renderView();
      });

      container.querySelector("#cancel-adjust-btn")?.addEventListener("click", () => {
        showAdjustPanel = false;
        renderView();
      });

      container.querySelector("#regenerate-roadmap-btn")?.addEventListener("click", () => generateAndRender(""));
      container.querySelector("#goto-projects-btn")?.addEventListener("click", () => app.navigate("projects"));

      container.querySelector("#adjust-roadmap-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const newHrs = Number(container.querySelector("#adj-hours")?.value) || activeProfile.weeklyHours;
        const newWks = Number(container.querySelector("#adj-weeks")?.value) || activeProfile.targetWeeks;
        const note = container.querySelector("#adj-note")?.value.trim() || "";
        storage.saveProfile({ ...activeProfile, weeklyHours: newHrs, targetWeeks: newWks });
        showAdjustPanel = false;
        await generateAndRender(note);
      });

      container.querySelectorAll(".roadmap-task-cb").forEach((cb) => {
        cb.addEventListener("change", () => {
          const pIdx = Number(cb.dataset.phase);
          const taskId = cb.dataset.taskId;
          const task = roadmap.phases[pIdx]?.tasks?.find((t) => t.id === taskId);
          if (!task) return;

          task.completed = cb.checked;
          storage.saveRoadmap(roadmap);

          if (cb.checked) {
            storage.logActivity("Completed roadmap task", task.text);
            const allDone = roadmap.phases[pIdx].tasks.every((t) => t.completed);
            if (allDone) {
              storage.logActivity("Reached roadmap milestone", roadmap.phases[pIdx].milestone);
              app.showToast(`Milestone reached: ${roadmap.phases[pIdx].focus}!`, "success");
            }
          }

          app.refreshChrome();
          renderView();
        });
      });
    }

    if (!roadmap || roadmap.careerTitle !== career.title) {
      await generateAndRender("");
    } else {
      renderView();
    }
  }

  window.Waynex.modules.roadmap = renderRoadmap;
})();
