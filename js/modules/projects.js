/**
 * WAYNEX AI - Module 6: Project Recommendations
 * ---------------------------------------------------------------------------
 * Displays 4–6 practical portfolio projects matched to the student's skill
 * level and target career. Uses the same combined AI call as Skill Gap
 * Analysis (`Waynex.ai.generateGapsAndProjects`) so both stay in sync.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { storage, ai } = window.Waynex;

  async function renderProjects(container, app) {
    const profile = storage.getProfile();
    const career = storage.getSelectedCareer();
    const assessment = storage.getAssessment();

    if (!profile || !career) {
      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Choose a Career Path First</h2>
          <p class="muted">Select your target role so we can recommend hands-on projects matched to your current level.</p>
          <button type="button" class="btn btn-primary" id="proj-prereq-btn">${!profile ? "Go to Onboarding →" : "Choose Career →"}</button>
        </div>
      `;
      container.querySelector("#proj-prereq-btn")?.addEventListener("click", () => {
        app.navigate(!profile ? "onboarding" : "careers");
      });
      return;
    }

    let projectsData = storage.getProjects();

    async function generateAndRender() {
      container.innerHTML = `
        <div class="glass-card loading-box fade-in">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Curating ${app.escapeHtml(career.title)} Projects &amp; Skill Gaps...</h3>
          <p class="muted">Matching practical builds to your ${assessment?.percentage ?? 50}% baseline.</p>
        </div>
      `;

      const result = await ai.generateGapsAndProjects(profile, career, assessment);
      projectsData = result.projects;
      app.refreshChrome();
      renderView();
    }

    function renderView() {
      const items = projectsData?.projects || [];
      const activeCount = items.filter((p) => p.status === "in_progress").length;
      const doneCount = items.filter((p) => p.status === "completed").length;

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Project Recommendations — ${app.escapeHtml(career.title)}</h1>
              <p class="muted">${activeCount} in progress • ${doneCount} completed • Matched to your ${profile.weeklyHours} hrs/week schedule.</p>
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" id="refresh-projects-btn" class="btn btn-ghost btn-sm">🔄 Refresh Projects</button>
              <button type="button" id="goto-dash-btn" class="btn btn-primary btn-sm">View Dashboard →</button>
            </div>
          </div>

          <div class="grid-2">
            ${items
              .map((proj) => {
                const diffCls =
                  proj.difficulty === "Beginner"
                    ? "badge-green"
                    : proj.difficulty === "Advanced"
                    ? "badge-red"
                    : "badge-amber";

                const statusBadge =
                  proj.status === "completed"
                    ? `<span class="badge badge-green">✓ Completed</span>`
                    : proj.status === "in_progress"
                    ? `<span class="badge badge-cyan">● In Progress</span>`
                    : `<span class="badge">Not Started</span>`;

                return `
                  <article class="glass-card hoverable" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.9rem; ${proj.status === "in_progress" ? "border-color: var(--accent);" : proj.status === "completed" ? "border-color: rgba(16,185,129,0.5);" : ""}">
                    <div>
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.6rem;">
                        <div style="display:flex; gap:0.4rem; align-items:center;">
                          <span class="badge ${diffCls}">${app.escapeHtml(proj.difficulty)}</span>
                          <span class="badge badge-purple">~${proj.estimatedHours} hrs</span>
                        </div>
                        ${statusBadge}
                      </div>
                      <h3 style="font-size:1.12rem;">${app.escapeHtml(proj.title)}</h3>
                      <p class="muted small" style="margin-bottom:0.75rem;">${app.escapeHtml(proj.description)}</p>
                      <div class="chip-group">
                        ${(proj.skillsPractised || [])
                          .map((s) => `<span class="badge">${app.escapeHtml(s)}</span>`)
                          .join("")}
                      </div>
                    </div>

                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                      ${proj.status === "not_started"
                        ? `<button type="button" class="btn btn-primary btn-sm btn-full proj-action-btn" data-id="${app.escapeHtml(proj.id)}" data-next="in_progress">Start project</button>`
                        : proj.status === "in_progress"
                        ? `
                          <button type="button" class="btn btn-primary btn-sm proj-action-btn" style="flex:1;" data-id="${app.escapeHtml(proj.id)}" data-next="completed">Mark Complete ✓</button>
                          <button type="button" class="btn btn-ghost btn-sm proj-action-btn" data-id="${app.escapeHtml(proj.id)}" data-next="not_started">Pause</button>
                        `
                        : `
                          <button type="button" class="btn btn-secondary btn-sm proj-action-btn" style="flex:1;" data-id="${app.escapeHtml(proj.id)}" data-next="in_progress">Reopen Project</button>
                        `}
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </div>
      `;

      container.querySelector("#refresh-projects-btn")?.addEventListener("click", generateAndRender);
      container.querySelector("#goto-dash-btn")?.addEventListener("click", () => app.navigate("dashboard"));

      container.querySelectorAll(".proj-action-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.id;
          const nextStatus = btn.dataset.next;
          const proj = projectsData.projects.find((p) => p.id === id);
          if (!proj) return;

          proj.status = nextStatus;
          storage.saveProjects(projectsData);

          if (nextStatus === "in_progress") {
            storage.logActivity("Started project", proj.title);
            app.showToast(`Started "${proj.title}" — tracked on your Dashboard!`, "success");
          } else if (nextStatus === "completed") {
            storage.logActivity("Completed project", proj.title);
            app.showToast(`Awesome! Completed "${proj.title}".`, "success");
          }

          app.refreshChrome();
          renderView();
        });
      });
    }

    if (!projectsData || projectsData.careerTitle !== career.title) {
      await generateAndRender();
    } else {
      renderView();
    }
  }

  window.Waynex.modules.projects = renderProjects;
})();
