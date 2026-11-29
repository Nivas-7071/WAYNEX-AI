/**
 * WAYNEX AI - Module 7: Progress Tracking Dashboard
 * ---------------------------------------------------------------------------
 * Displays overall % complete, tasks done, milestones reached, live skill
 * progress bars, interactive Up-Next roadmap tasks (ticking updates
 * everything instantly), tracked projects, and the "AI Insight" button.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { storage, ai, fallback } = window.Waynex;

  function collectUpNextTasks(roadmap) {
    if (!roadmap?.phases?.length) return [];
    const items = [];
    roadmap.phases.forEach((phase, pIdx) => {
      (phase.tasks || []).forEach((task) => {
        items.push({ phaseIdx: pIdx, phaseWeeks: phase.weeks, task });
      });
    });
    const unchecked = items.filter((i) => !i.task.completed);
    return (unchecked.length ? unchecked : items).slice(0, 5);
  }

  function computeSkillProgress(profile, career, assessment, gaps, roadmap, projectsData) {
    const skillsList = (career?.coreSkills || profile?.skills || []).slice(0, 6);
    const doneTasks = (roadmap?.phases || []).flatMap((p) => p.tasks || []).filter((t) => t.completed);
    const activeProjects = (projectsData?.projects || []).filter((p) => p.status !== "not_started");

    return skillsList.map((skill) => {
      const lower = skill.toLowerCase();
      let level = 20;

      const hasStated = (profile?.skills || []).some(
        (s) => lower.includes(s.toLowerCase()) || s.toLowerCase().includes(lower)
      );
      if (hasStated) level = 50;

      const quizStat = assessment?.skillBreakdown?.[skill];
      if (quizStat) level = Math.max(level, Math.round(quizStat.percentage * 0.75));

      const gapRow = (gaps?.skillsToDevelop || []).find((g) => g.skill.toLowerCase() === lower);
      if (gapRow) level = Math.max(level, Number(gapRow.currentLevel) || 25);

      // Boost skill bar instantaneously as matching roadmap tasks and projects are completed
      const taskBoost =
        doneTasks.filter((t) => (t.skillTag || "").toLowerCase().includes(lower.split(" ")[0])).length * 10;
      const projBoost = activeProjects.reduce((acc, p) => {
        const hit = (p.skillsPractised || []).some((ps) => ps.toLowerCase().includes(lower.split(" ")[0]));
        return acc + (hit ? (p.status === "completed" ? 15 : 8) : 0);
      }, 0);

      return { skill, level: Math.min(100, Math.round(level + taskBoost + projBoost)) };
    });
  }

  function formatRelativeTime(iso) {
    if (!iso) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 60) return "just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  function buildInsightPrompt(profile, career, metrics, gaps, roadmap) {
    const doneTasks = (roadmap?.phases || [])
      .flatMap((p) => p.tasks || [])
      .filter((t) => t.completed)
      .map((t) => t.text);

    return `You are an encouraging AI career coach giving a short, personalised progress check-in.

Student: ${profile.name} (${profile.degree}, ${profile.year})
Target Career: ${career ? career.title : "Not selected yet"}
Weekly Hours: ${profile.weeklyHours} hrs/week
Progress Metrics:
- Overall Completion: ${metrics.overallPct}%
- Roadmap Tasks Completed: ${metrics.tasksDone}/${metrics.totalTasks}
- Milestones Reached: ${metrics.milestonesReached}/${metrics.totalMilestones}
- Projects Started: ${metrics.projectsStarted}, Completed: ${metrics.projectsDone}
- Biggest Skill Gap: ${gaps?.biggestGap?.skill || "Unknown"}
- Recently Completed Tasks: ${doneTasks.slice(-4).join("; ") || "None yet"}

Return STRICT JSON ONLY:
{
  "headline": "Short 4-6 word motivational headline",
  "analysis": "2 sentences referencing the student's actual progress numbers and target role.",
  "nextBestStep": "1 concrete, high-impact action to do next."
}`;
  }

  function renderDashboard(container, app) {
    const profile = storage.getProfile();

    if (!profile) {
      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Welcome to WAYNEX AI</h2>
          <p class="muted">Complete the quick onboarding wizard or load the demo student to unlock your personalised career dashboard.</p>
          <div style="display:flex; gap:0.75rem; flex-wrap:wrap; justify-content:center;">
            <button type="button" class="btn btn-primary" id="dash-onboard-btn">Start Onboarding →</button>
            <button type="button" class="btn btn-secondary" id="dash-demo-btn">✨ Load demo student</button>
          </div>
        </div>
      `;
      container.querySelector("#dash-onboard-btn")?.addEventListener("click", () => app.navigate("onboarding"));
      container.querySelector("#dash-demo-btn")?.addEventListener("click", () => app.loadDemoStudent());
      return;
    }

    let insightLoading = false;

    function draw() {
      const career = storage.getSelectedCareer();
      const assessment = storage.getAssessment();
      const gaps = storage.getGaps();
      const roadmap = storage.getRoadmap();
      const projectsData = storage.getProjects();
      const metrics = storage.computeOverallProgress();

      const skillBars = computeSkillProgress(profile, career, assessment, gaps, roadmap, projectsData);
      const nextTasks = collectUpNextTasks(roadmap);
      const activeProjects = (projectsData?.projects || []).filter((p) => p.status !== "not_started");
      const insight = metrics.aiInsight;

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>${app.escapeHtml(profile.name)}'s Progress Dashboard</h1>
              <p class="muted">
                ${career ? `Target: <strong class="text-cyan">${app.escapeHtml(career.title)}</strong>` : "No target career selected yet"}
                • ${profile.weeklyHours} hrs/week • ${profile.targetWeeks}-week plan
              </p>
            </div>
            ${!career
              ? `<button type="button" class="btn btn-primary btn-sm" id="dash-pick-career">Choose Career →</button>`
              : !roadmap
              ? `<button type="button" class="btn btn-primary btn-sm" id="dash-build-roadmap">Generate Roadmap →</button>`
              : `<button type="button" class="btn btn-secondary btn-sm" id="dash-open-roadmap">Open Roadmap →</button>`}
          </div>

          <!-- Top 4 KPI Cards -->
          <div class="grid-4" style="margin-bottom:1.4rem;">
            <div class="glass-card stat-card">
              <span class="muted small">Overall Complete</span>
              <div class="stat-value gradient-text">${metrics.overallPct}%</div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${metrics.overallPct}%"></div>
              </div>
            </div>

            <div class="glass-card stat-card">
              <span class="muted small">Tasks Done</span>
              <div class="stat-value">${metrics.tasksDone} <span class="muted" style="font-size:1rem;">/ ${metrics.totalTasks}</span></div>
              <span class="badge badge-cyan">${metrics.projectsDone} project(s) done</span>
            </div>

            <div class="glass-card stat-card">
              <span class="muted small">Milestones Reached</span>
              <div class="stat-value">${metrics.milestonesReached} <span class="muted" style="font-size:1rem;">/ ${metrics.totalMilestones}</span></div>
              <span class="badge badge-purple">${metrics.projectsStarted} active project(s)</span>
            </div>

            <div class="glass-card stat-card">
              <span class="muted small">Weekly Streak</span>
              <div class="stat-value">🔥 ${metrics.streak} <span class="muted" style="font-size:1rem;">wk${metrics.streak === 1 ? "" : "s"}</span></div>
              <span class="badge badge-green">Active journey</span>
            </div>
          </div>

          <!-- AI Insight Card -->
          <section class="glass-card" style="margin-bottom:1.4rem; border-color: rgba(124, 58, 237, 0.45); background: linear-gradient(135deg, rgba(124, 58, 237, 0.12), rgba(18, 18, 43, 0.85));">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:0.65rem;">
              <div style="display:flex; align-items:center; gap:0.5rem;">
                <span class="badge badge-purple">✨ AI Insight</span>
                <strong style="font-size:1.05rem;">${insight ? app.escapeHtml(insight.headline) : "Personalised Progress Analysis"}</strong>
              </div>
              <button type="button" id="generate-insight-btn" class="btn btn-primary btn-sm" ${insightLoading ? "disabled" : ""}>
                ${insightLoading ? "Analysing your progress..." : insight ? "🔄 Refresh AI Insight" : "AI Insight"}
              </button>
            </div>
            ${insightLoading
              ? `<p class="muted small">Analysing your completed tasks, skill progress, and next milestone...</p>`
              : insight
              ? `
                <p style="margin-bottom:0.5rem;">${app.escapeHtml(insight.analysis)}</p>
                <div class="info-box" style="border-color: rgba(34,211,238,0.3);">
                  <strong class="text-cyan small">What to do next:</strong>
                  <span class="small">${app.escapeHtml(insight.nextBestStep)}</span>
                </div>
              `
              : `<p class="muted small" style="margin-bottom:0;">Click <strong>AI Insight</strong> for a personalised analysis of your progress and what to focus on next.</p>`}
          </section>

          <div class="grid-2" style="margin-bottom:1.4rem;">
            <!-- Skill Progress Bars -->
            <section class="glass-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <h2 style="font-size:1.12rem;">Skill Progress</h2>
                <button type="button" class="btn btn-ghost btn-sm" id="dash-view-gaps">Skill Gap Chart →</button>
              </div>
              ${skillBars.length
                ? skillBars
                    .map(
                      (sb) => `
                    <div style="margin-bottom:0.85rem;">
                      <div style="display:flex; justify-content:space-between; font-size:0.86rem; margin-bottom:0.3rem;">
                        <span>${app.escapeHtml(sb.skill)}</span>
                        <span class="text-cyan">${sb.level}%</span>
                      </div>
                      <div class="progress-track">
                        <div class="progress-fill" style="width:${sb.level}%"></div>
                      </div>
                    </div>
                  `
                    )
                    .join("")
                : `<p class="muted small">Choose a career and complete the 5-question quiz to track your skills.</p>`}
            </section>

            <!-- Instant-Update Roadmap Tasks -->
            <section class="glass-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <h2 style="font-size:1.12rem;">Roadmap Tasks (Tick to Update)</h2>
                <button type="button" class="btn btn-ghost btn-sm" id="dash-view-roadmap">Full Roadmap →</button>
              </div>
              ${nextTasks.length
                ? nextTasks
                    .map(
                      (item) => `
                    <label class="task-item ${item.task.completed ? "completed" : ""}">
                      <input type="checkbox" class="dash-task-cb" data-phase="${item.phaseIdx}" data-task-id="${app.escapeHtml(item.task.id)}" ${item.task.completed ? "checked" : ""} />
                      <div>
                        <div class="task-text small">${app.escapeHtml(item.task.text)}</div>
                        <span class="badge" style="margin-top:0.2rem; font-size:0.7rem;">${app.escapeHtml(item.phaseWeeks)}</span>
                      </div>
                    </label>
                  `
                    )
                    .join("")
                : roadmap
                ? `<p class="muted small">All roadmap tasks completed! Explore new projects or regenerate a next-level roadmap.</p>`
                : `<p class="muted small">Generate your personalised roadmap to start ticking off weekly tasks here.</p>`}
            </section>
          </div>

          <div class="grid-2">
            <!-- Active Projects -->
            <section class="glass-card">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.9rem;">
                <h2 style="font-size:1.12rem;">Active Projects</h2>
                <button type="button" class="btn btn-ghost btn-sm" id="dash-view-projects">Browse Projects →</button>
              </div>
              ${activeProjects.length
                ? activeProjects
                    .map(
                      (p) => `
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; padding:0.6rem 0.75rem; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); margin-bottom:0.5rem;">
                      <div>
                        <div style="font-weight:600; font-size:0.9rem;">${app.escapeHtml(p.title)}</div>
                        <div class="muted small">${app.escapeHtml(p.difficulty)} • ~${p.estimatedHours} hrs</div>
                      </div>
                      <span class="badge ${p.status === "completed" ? "badge-green" : "badge-cyan"}">${p.status === "completed" ? "Completed" : "In Progress"}</span>
                    </div>
                  `
                    )
                    .join("")
                : `<p class="muted small">No projects started yet. Click "Start project" on any project in Projects.</p>`}
            </section>

            <!-- Recent Activity -->
            <section class="glass-card">
              <h2 style="font-size:1.12rem; margin-bottom:0.9rem;">Recent Activity</h2>
              ${metrics.activityLog.length
                ? metrics.activityLog
                    .slice(0, 6)
                    .map(
                      (act) => `
                    <div style="padding:0.55rem 0; border-bottom:1px solid var(--border-subtle); display:flex; justify-content:space-between; gap:0.75rem;">
                      <div>
                        <div style="font-size:0.88rem; font-weight:500;">${app.escapeHtml(act.action)}</div>
                        ${act.detail ? `<div class="muted small">${app.escapeHtml(act.detail)}</div>` : ""}
                      </div>
                      <span class="muted small" style="white-space:nowrap;">${formatRelativeTime(act.timestamp)}</span>
                    </div>
                  `
                    )
                    .join("")
                : `<p class="muted small">Your progress milestones will appear here as you learn.</p>`}
            </section>
          </div>
        </div>
      `;

      container.querySelector("#dash-pick-career")?.addEventListener("click", () => app.navigate("careers"));
      container.querySelector("#dash-build-roadmap")?.addEventListener("click", () => app.navigate("roadmap"));
      container.querySelector("#dash-open-roadmap")?.addEventListener("click", () => app.navigate("roadmap"));
      container.querySelector("#dash-view-gaps")?.addEventListener("click", () => app.navigate("gaps"));
      container.querySelector("#dash-view-roadmap")?.addEventListener("click", () => app.navigate("roadmap"));
      container.querySelector("#dash-view-projects")?.addEventListener("click", () => app.navigate("projects"));

      // Ticking a roadmap task updates everything instantaneously
      container.querySelectorAll(".dash-task-cb").forEach((cb) => {
        cb.addEventListener("change", () => {
          const pIdx = Number(cb.dataset.phase);
          const taskId = cb.dataset.taskId;
          const rm = storage.getRoadmap();
          const task = rm?.phases?.[pIdx]?.tasks?.find((t) => t.id === taskId);
          if (!task) return;

          task.completed = cb.checked;
          storage.saveRoadmap(rm);
          if (cb.checked) {
            storage.logActivity("Completed roadmap task", task.text);
            const allDone = rm.phases[pIdx].tasks.every((t) => t.completed);
            if (allDone) {
              storage.logActivity("Reached roadmap milestone", rm.phases[pIdx].milestone);
              app.showToast(`Milestone reached: ${rm.phases[pIdx].focus}!`, "success");
            }
          }
          app.refreshChrome();
          draw();
        });
      });

      container.querySelector("#generate-insight-btn")?.addEventListener("click", async () => {
        insightLoading = true;
        draw();

        const currentMetrics = storage.computeOverallProgress();
        const prompt = buildInsightPrompt(profile, career, currentMetrics, gaps, roadmap);
        const res = await ai.callGemini(
          prompt,
          (d) => Boolean(d?.analysis && d?.nextBestStep)
        );

        const insightData = res.ok
          ? { ...res.data, generatedAt: new Date().toISOString() }
          : fallback.getDashboardInsight(profile, career, currentMetrics, gaps);

        const prog = storage.getProgress();
        prog.aiInsight = insightData;
        storage.saveProgress(prog);
        storage.logActivity("Generated AI progress insight", insightData.headline);

        insightLoading = false;
        app.refreshChrome();
        draw();
      });
    }

    draw();
  }

  window.Waynex.modules.dashboard = renderDashboard;
})();
