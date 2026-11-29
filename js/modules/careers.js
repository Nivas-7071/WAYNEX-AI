/**
 * WAYNEX AI - Module 2: Career Exploration
 * ---------------------------------------------------------------------------
 * Uses Gemini AI (with offline fallback) to recommend 3 best-fit tech careers
 * from the student's actual profile, and allows browsing all 9 core roles.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { config, storage, ai, fallback } = window.Waynex;

  function buildCareerPrompt(profile) {
    const roleNames = config.AVAILABLE_ROLES.map((r) => r.title).join(", ");
    return `You are an expert technology career advisor for university students and fresh graduates.
Analyse this student's profile and recommend the top 3 best-fitting careers chosen from: ${roleNames}.

Student Profile:
- Name: ${profile.name}
- Education: ${profile.degree} in ${profile.branch} (${profile.year})
- Current Skills: ${(profile.skills || []).join(", ") || "None listed"}
- Interests: ${(profile.interests || []).join(", ") || "General technology"}
- Career Goal: ${profile.careerGoal || "Not sure"}
- Schedule: ${profile.weeklyHours} hours/week for ${profile.targetWeeks} weeks

Return STRICT JSON ONLY matching this exact schema:
{
  "recommendations": [
    {
      "id": "kebab-case-role-id",
      "title": "Exact Role Title",
      "matchPercent": 92,
      "whyItFits": "2-sentence personalised explanation referencing the student's actual degree, skills, and interests.",
      "requiredSkills": ["Skill 1", "Skill 2", "Skill 3", "Skill 4", "Skill 5"],
      "shortDesc": "One-sentence summary of this role."
    }
  ]
}`;
  }

  async function renderCareers(container, app) {
    const profile = storage.getProfile();
    if (!profile) {
      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Complete Your Profile First</h2>
          <p class="muted">We need your degree, current skills, and interests before AI can recommend personalised careers.</p>
          <button type="button" class="btn btn-primary" id="go-onboard-btn">Start Onboarding →</button>
        </div>
      `;
      container.querySelector("#go-onboard-btn")?.addEventListener("click", () => app.navigate("onboarding"));
      return;
    }

    let recs = storage.getCareerRecs();

    async function generateAndRender() {
      container.innerHTML = `
        <div class="glass-card loading-box fade-in">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Analysing your profile...</h3>
          <p class="muted">Matching ${app.escapeHtml(profile.name)}'s skills (${app.escapeHtml((profile.skills || []).join(", ") || "starter")}) and interests against tech roles.</p>
        </div>
      `;

      const prompt = buildCareerPrompt(profile);
      const res = await ai.callGemini(
        prompt,
        (d) => Array.isArray(d?.recommendations) && d.recommendations.length >= 3
      );

      recs = res.ok ? res.data : fallback.getCareers(profile);
      storage.saveCareerRecs(recs);
      app.refreshChrome();
      renderView();
    }

    function renderView() {
      const top3 = (recs?.recommendations || []).slice(0, 3);
      const activeCareer = storage.getSelectedCareer();
      const studentSkillsLower = (profile.skills || []).map((s) => s.toLowerCase());

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Career Exploration for ${app.escapeHtml(profile.name)}</h1>
              <p class="muted">Top 3 AI-matched paths for your ${app.escapeHtml(profile.degree)} (${app.escapeHtml(profile.year)}) profile, plus all 9 roles below.</p>
            </div>
            <button type="button" id="refresh-careers-btn" class="btn btn-secondary btn-sm">
              🔄 Re-analyse Profile
            </button>
          </div>

          <h2 style="font-size:1.15rem; margin-bottom:0.85rem;">Top 3 Recommended Careers</h2>
          <div class="grid-3" style="margin-bottom:2rem;">
            ${top3
              .map((rec, idx) => {
                const isSelected = activeCareer?.title === rec.title;
                return `
                  <article class="glass-card hoverable" style="display:flex; flex-direction:column; justify-content:space-between; ${isSelected ? "border-color: var(--accent);" : ""}">
                    <div>
                      <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.65rem;">
                        <span class="badge badge-purple">#${idx + 1} AI Pick</span>
                        <span class="badge badge-green">${Number(rec.matchPercent) || 85}% Match</span>
                      </div>
                      <h3>${app.escapeHtml(rec.title)}</h3>
                      <p class="muted small" style="margin-bottom:0.75rem;">${app.escapeHtml(rec.whyItFits)}</p>
                      <div class="small" style="font-weight:600; margin-bottom:0.4rem;">Required Skills:</div>
                      <div class="chip-group" style="margin-bottom:1rem;">
                        ${(rec.requiredSkills || [])
                          .map((sk) => {
                            const hasIt = studentSkillsLower.some(
                              (s) => sk.toLowerCase().includes(s) || s.includes(sk.toLowerCase())
                            );
                            return `<span class="badge ${hasIt ? "badge-cyan" : ""}">${hasIt ? "✓ " : ""}${app.escapeHtml(sk)}</span>`;
                          })
                          .join("")}
                      </div>
                    </div>
                    <button type="button" class="btn ${isSelected ? "btn-secondary" : "btn-primary"} btn-full select-career-btn" data-career-title="${app.escapeHtml(rec.title)}" data-career-id="${app.escapeHtml(rec.id || "")}">
                      ${isSelected ? "✓ Selected (Take Quiz →)" : "Select this career"}
                    </button>
                  </article>
                `;
              })
              .join("")}
          </div>

          <h2 style="font-size:1.15rem; margin-bottom:0.85rem;">Browse Other Technology Roles</h2>
          <div class="grid-3">
            ${config.AVAILABLE_ROLES.map((role) => {
              const isSelected = activeCareer?.id === role.id || activeCareer?.title === role.title;
              return `
                <article class="glass-card hoverable" style="display:flex; flex-direction:column; justify-content:space-between; gap:0.75rem; ${isSelected ? "border-color: var(--accent);" : ""}">
                  <div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.35rem;">
                      <span class="badge badge-cyan">${app.escapeHtml(role.category)}</span>
                      ${isSelected ? `<span class="badge badge-green">Selected</span>` : ""}
                    </div>
                    <h3 style="font-size:1.05rem;">${app.escapeHtml(role.title)}</h3>
                    <p class="muted small">${app.escapeHtml(role.shortDesc)}</p>
                    <div class="chip-group">
                      ${role.coreSkills.slice(0, 4).map((sk) => `<span class="badge">${app.escapeHtml(sk)}</span>`).join("")}
                    </div>
                  </div>
                  <button type="button" class="btn ${isSelected ? "btn-secondary" : "btn-ghost"} btn-sm select-career-btn" data-career-id="${role.id}" data-career-title="${app.escapeHtml(role.title)}">
                    ${isSelected ? "✓ Selected — Continue" : "Select this career"}
                  </button>
                </article>
              `;
            }).join("")}
          </div>
        </div>
      `;

      container.querySelector("#refresh-careers-btn")?.addEventListener("click", generateAndRender);

      container.querySelectorAll(".select-career-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.careerId;
          const title = btn.dataset.careerTitle;
          const catalogRole = config.AVAILABLE_ROLES.find(
            (r) => r.id === id || r.title.toLowerCase() === title.toLowerCase()
          );
          const recRole = top3.find((r) => r.title.toLowerCase() === title.toLowerCase());

          const chosen = {
            id: catalogRole?.id || recRole?.id || title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
            title: catalogRole?.title || recRole?.title || title,
            category: catalogRole?.category || "Technology",
            shortDesc: catalogRole?.shortDesc || recRole?.shortDesc || "",
            coreSkills: catalogRole?.coreSkills || recRole?.requiredSkills || [],
          };

          const prev = storage.getSelectedCareer();
          if (prev && prev.title !== chosen.title) {
            // Reset role-specific downstream artifacts when switching target role
            storage.saveAssessment(null);
            storage.saveGaps(null);
            storage.saveProjects(null);
            storage.saveRoadmap(null);
          }

          storage.saveSelectedCareer(chosen);
          app.refreshChrome();
          app.showToast(`Target career set to ${chosen.title}! Next: 5-question skill assessment.`, "success");
          app.navigate("assessment");
        });
      });
    }

    if (!recs) {
      await generateAndRender();
    } else {
      renderView();
    }
  }

  window.Waynex.modules.careers = renderCareers;
})();
