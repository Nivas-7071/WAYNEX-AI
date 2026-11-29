/**
 * WAYNEX AI - Module 4: Skill Gap Analysis
 * ---------------------------------------------------------------------------
 * Uses the combined AI call (generateGapsAndProjects) to compare the student's
 * profile + 5-question assessment against their target career and also curate
 * matching portfolio projects in one JSON response.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { storage, ai } = window.Waynex;

  function clampPct(n) {
    return Math.max(5, Math.min(100, Math.round(Number(n) || 0)));
  }

  async function renderGaps(container, app) {
    const profile = storage.getProfile();
    const career = storage.getSelectedCareer();
    const assessment = storage.getAssessment();

    if (!profile || !career || !assessment?.completed) {
      const missingStep = !profile ? "onboarding" : !career ? "careers" : "assessment";
      const ctaText = !profile
        ? "Complete Onboarding →"
        : !career
        ? "Choose Target Career →"
        : "Take 5-Question Quiz →";

      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Skill Assessment Required First</h2>
          <p class="muted">We combine your profile, target career, and 5-question quiz results to map exact skill gaps and project ideas.</p>
          <button type="button" class="btn btn-primary" id="gaps-prereq-btn">${ctaText}</button>
        </div>
      `;
      container.querySelector("#gaps-prereq-btn")?.addEventListener("click", () => app.navigate(missingStep));
      return;
    }

    let gaps = storage.getGaps();

    async function generateAndRender() {
      container.innerHTML = `
        <div class="glass-card loading-box fade-in">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Analysing Skill Gaps &amp; Matching Projects for ${app.escapeHtml(career.title)}...</h3>
          <p class="muted">Comparing your ${assessment.percentage}% assessment results against industry benchmarks.</p>
        </div>
      `;

      const result = await ai.generateGapsAndProjects(profile, career, assessment);
      gaps = result.gaps;
      app.refreshChrome();
      renderView(gaps);
    }

    function renderView(data) {
      const chartRows = [
        ...(data.existingSkills || []).map((s) => ({
          skill: s.skill,
          current: clampPct(s.level ?? 75),
          target: 80,
          priority: "Verified",
        })),
        ...(data.skillsToDevelop || []).map((s) => ({
          skill: s.skill,
          current: clampPct(s.currentLevel ?? 30),
          target: clampPct(s.targetLevel ?? 80),
          priority: s.priority || "Medium",
        })),
      ];

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Skill Gap Analysis — ${app.escapeHtml(career.title)}</h1>
              <p class="muted">Based on ${app.escapeHtml(profile.name)}'s profile (${app.escapeHtml(profile.year)}) and ${assessment.score}/${assessment.total} assessment score.</p>
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" id="refresh-gaps-btn" class="btn btn-ghost btn-sm">🔄 Re-analyse</button>
              <button type="button" id="goto-projects-btn" class="btn btn-secondary btn-sm">View Projects →</button>
              <button type="button" id="goto-roadmap-btn" class="btn btn-primary">Build Roadmap →</button>
            </div>
          </div>

          <!-- Biggest Gap & Recommended Next Step -->
          <div class="grid-2" style="margin-bottom:1.5rem;">
            <div class="glass-card" style="border-color: rgba(245, 158, 11, 0.45); background: linear-gradient(145deg, rgba(245, 158, 11, 0.08), rgba(18, 18, 43, 0.8));">
              <span class="badge badge-amber" style="margin-bottom:0.6rem;">🎯 Biggest Skill Gap</span>
              <h2 style="font-size:1.3rem;">${app.escapeHtml(data.biggestGap?.skill || "Core Skill")}</h2>
              <p class="muted" style="margin-bottom:0;">${app.escapeHtml(data.biggestGap?.explanation || "")}</p>
            </div>

            <div class="glass-card" style="border-color: rgba(34, 211, 238, 0.45); background: linear-gradient(145deg, rgba(34, 211, 238, 0.08), rgba(18, 18, 43, 0.8));">
              <span class="badge badge-cyan" style="margin-bottom:0.6rem;">⚡ Recommended Next Step</span>
              <p style="font-size:0.98rem; margin-bottom:0.9rem;">${app.escapeHtml(data.recommendedNextStep || "")}</p>
              <button type="button" id="next-step-roadmap-btn" class="btn btn-secondary btn-sm">Generate Week-by-Week Plan →</button>
            </div>
          </div>

          <!-- CSS Bar Chart: Current vs Required -->
          <div class="glass-card" style="margin-bottom:1.5rem;">
            <h2 style="font-size:1.15rem; margin-bottom:0.5rem;">Current vs. Required Skill Levels</h2>
            <div class="chart-legend">
              <span><span class="legend-dot" style="background: var(--gradient-brand);"></span>Your Current Level</span>
              <span><span class="legend-dot" style="background: rgba(59,130,246,0.35); border-right:2px dashed var(--accent);"></span>Required Target</span>
            </div>
            ${chartRows
              .map((row) => {
                const pBadge =
                  row.priority === "High"
                    ? "badge-red"
                    : row.priority === "Medium"
                    ? "badge-amber"
                    : row.priority === "Low"
                    ? "badge-cyan"
                    : "badge-green";
                return `
                  <div class="gap-chart-row">
                    <div class="gap-chart-head">
                      <div style="display:flex; align-items:center; gap:0.5rem;">
                        <strong>${app.escapeHtml(row.skill)}</strong>
                        <span class="badge ${pBadge}">${app.escapeHtml(row.priority)}</span>
                      </div>
                      <span class="muted small">${row.current}% / ${row.target}% required</span>
                    </div>
                    <div class="dual-bar-track" role="img" aria-label="${app.escapeHtml(row.skill)}: current ${row.current}%, required ${row.target}%">
                      <div class="bar-required" style="width:${row.target}%"></div>
                      <div class="bar-current" style="width:${row.current}%"></div>
                    </div>
                  </div>
                `;
              })
              .join("")}
          </div>

          <!-- Existing Skills & Skills to Develop -->
          <div class="grid-2">
            <div class="glass-card">
              <h2 style="font-size:1.12rem; margin-bottom:0.85rem;">✓ Existing Skills</h2>
              ${(data.existingSkills || []).length
                ? (data.existingSkills || [])
                    .map(
                      (s) => `
                    <div style="padding:0.7rem; border-radius:10px; background:rgba(16,185,129,0.08); border:1px solid rgba(16,185,129,0.22); margin-bottom:0.6rem;">
                      <div style="display:flex; justify-content:space-between; align-items:center;">
                        <strong>${app.escapeHtml(s.skill)}</strong>
                        <span class="badge badge-green">${clampPct(s.level ?? 75)}%</span>
                      </div>
                      <div class="muted small" style="margin-top:0.25rem;">${app.escapeHtml(s.status || "Solid foundation")}</div>
                    </div>
                  `
                    )
                    .join("")
                : `<p class="muted small">Starting fresh — your roadmap will build foundations step by step.</p>`}
            </div>

            <div class="glass-card">
              <h2 style="font-size:1.12rem; margin-bottom:0.85rem;">📈 Skills to Develop</h2>
              ${(data.skillsToDevelop || [])
                .map((s) => {
                  const badgeCls = s.priority === "High" ? "badge-red" : s.priority === "Low" ? "badge-cyan" : "badge-amber";
                  return `
                    <div style="padding:0.7rem; border-radius:10px; background:rgba(255,255,255,0.03); border:1px solid var(--border-subtle); margin-bottom:0.6rem;">
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
                        <strong>${app.escapeHtml(s.skill)}</strong>
                        <span class="badge ${badgeCls}">${app.escapeHtml(s.priority)} Priority</span>
                      </div>
                      <div class="muted small" style="margin-top:0.25rem;">${app.escapeHtml(s.reason || "")}</div>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </div>
        </div>
      `;

      container.querySelector("#refresh-gaps-btn")?.addEventListener("click", generateAndRender);
      container.querySelector("#goto-projects-btn")?.addEventListener("click", () => app.navigate("projects"));
      container.querySelector("#goto-roadmap-btn")?.addEventListener("click", () => app.navigate("roadmap"));
      container.querySelector("#next-step-roadmap-btn")?.addEventListener("click", () => app.navigate("roadmap"));
    }

    if (!gaps || gaps.careerTitle !== career.title) {
      await generateAndRender();
    } else {
      renderView(gaps);
    }
  }

  window.Waynex.modules.gaps = renderGaps;
})();
