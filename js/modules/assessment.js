/**
 * WAYNEX AI - Module 3: 5-Question Skill Assessment
 * ---------------------------------------------------------------------------
 * Generates a 5-question multiple-choice quiz for the selected career,
 * presents one question at a time with a progress bar, and displays the
 * final score, per-skill breakdown, strengths, and weaknesses.
 */

window.Waynex = window.Waynex || {};
window.Waynex.modules = window.Waynex.modules || {};

(function () {
  const { storage, ai, fallback } = window.Waynex;

  function buildQuizPrompt(profile, career) {
    return `You are a technical interviewer creating a quick 5-question diagnostic skill quiz.

Student Profile:
- Name: ${profile.name}
- Education: ${profile.degree} in ${profile.branch} (${profile.year})
- Stated Skills: ${(profile.skills || []).join(", ") || "Beginner"}
- Target Career: ${career.title}
- Role Core Skills: ${(career.coreSkills || []).join(", ")}

Create exactly 5 multiple-choice questions (2 easy, 2 medium, 1 hard) testing different core skills for ${career.title}.
Use exact skillTag names from this list where possible: ${(career.coreSkills || []).join(", ")}.

Return STRICT JSON ONLY matching this exact schema:
{
  "careerTitle": "${career.title}",
  "questions": [
    {
      "id": "q-1",
      "difficulty": "easy",
      "skillTag": "Core Skill Name",
      "question": "Clear technical question?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "1-sentence explanation of why the correct option is right."
    }
  ]
}`;
  }

  async function renderAssessment(container, app) {
    const profile = storage.getProfile();
    const career = storage.getSelectedCareer();

    if (!profile || !career) {
      container.innerHTML = `
        <div class="glass-card empty-state fade-in">
          <h2>Select a Target Career First</h2>
          <p class="muted">${!profile ? "Complete your student profile and pick a career path" : "Choose a target career"} so we can generate your 5-question skill quiz.</p>
          <button type="button" class="btn btn-primary" id="go-careers-btn">${!profile ? "Go to Onboarding →" : "Explore Careers →"}</button>
        </div>
      `;
      container.querySelector("#go-careers-btn")?.addEventListener("click", () => {
        app.navigate(!profile ? "onboarding" : "careers");
      });
      return;
    }

    let assessment = storage.getAssessment();

    async function startNewQuiz() {
      container.innerHTML = `
        <div class="glass-card loading-box fade-in">
          <div class="spinner" aria-hidden="true"></div>
          <h3>Generating Your 5-Question ${app.escapeHtml(career.title)} Quiz...</h3>
          <p class="muted">Calibrating questions to your profile (${app.escapeHtml((profile.skills || []).join(", ") || "Fundamentals")}).</p>
        </div>
      `;

      const prompt = buildQuizPrompt(profile, career);
      const res = await ai.callGemini(
        prompt,
        (d) => Array.isArray(d?.questions) && d.questions.length >= 5
      );

      const quizData = res.ok ? res.data : fallback.getQuiz(profile, career);
      const questions = (quizData.questions || []).slice(0, 5).map((q, idx) => ({
        id: q.id || `q-${idx + 1}`,
        difficulty: q.difficulty || "medium",
        skillTag: q.skillTag || career.coreSkills?.[idx % (career.coreSkills?.length || 1)] || "Core Skill",
        question: q.question,
        options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["Option A", "Option B", "Option C", "Option D"],
        correctIndex: Number.isFinite(Number(q.correctIndex)) ? Number(q.correctIndex) : 0,
        explanation: q.explanation || "",
      }));

      assessment = {
        careerTitle: career.title,
        careerId: career.id,
        questions,
        answers: new Array(questions.length).fill(null),
        currentIndex: 0,
        completed: false,
      };

      storage.saveAssessment(assessment);
      app.refreshChrome();
      renderQuestionRunner(assessment);
    }

    function renderQuestionRunner(state) {
      const idx = state.currentIndex || 0;
      const total = state.questions.length;
      const q = state.questions[idx];
      const selectedOpt = state.answers[idx];
      const pct = Math.round(((idx + 1) / total) * 100);

      const diffBadge =
        q.difficulty === "easy" ? "badge-green" : q.difficulty === "hard" ? "badge-red" : "badge-amber";

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Skill Assessment: ${app.escapeHtml(career.title)}</h1>
              <p class="muted">Question ${idx + 1} of ${total} • Results tailor your gap analysis and skip known basics.</p>
            </div>
            <span class="badge badge-purple">${pct}% Progress</span>
          </div>

          <div class="progress-track" style="margin-bottom:1.4rem;">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>

          <div class="glass-card">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:1rem; flex-wrap:wrap;">
              <span class="badge badge-cyan">Skill: ${app.escapeHtml(q.skillTag)}</span>
              <span class="badge ${diffBadge}" style="text-transform:capitalize;">${app.escapeHtml(q.difficulty)}</span>
            </div>

            <h2 style="font-size:1.22rem; margin-bottom:1.25rem;">${app.escapeHtml(q.question)}</h2>

            <div role="radiogroup" aria-label="Answer options">
              ${q.options
                .map((opt, oIdx) => {
                  const letter = String.fromCharCode(65 + oIdx);
                  const isSel = selectedOpt === oIdx;
                  return `
                    <button type="button" class="quiz-option ${isSel ? "selected" : ""}" data-opt-index="${oIdx}">
                      <span class="option-letter">${letter}</span>
                      <span>${app.escapeHtml(opt)}</span>
                    </button>
                  `;
                })
                .join("")}
            </div>

            <div style="display:flex; justify-content:space-between; margin-top:1.35rem; gap:0.75rem;">
              <button type="button" id="quiz-prev-btn" class="btn btn-ghost" ${idx === 0 ? "disabled" : ""}>← Previous</button>
              <button type="button" id="quiz-next-btn" class="btn btn-primary" ${selectedOpt === null ? "disabled" : ""}>
                ${idx === total - 1 ? "Submit Quiz ✓" : "Next Question →"}
              </button>
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll(".quiz-option").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.answers[idx] = Number(btn.dataset.optIndex);
          storage.saveAssessment(state);
          renderQuestionRunner(state);
        });
      });

      container.querySelector("#quiz-prev-btn")?.addEventListener("click", () => {
        if (idx > 0) {
          state.currentIndex = idx - 1;
          storage.saveAssessment(state);
          renderQuestionRunner(state);
        }
      });

      container.querySelector("#quiz-next-btn")?.addEventListener("click", () => {
        if (idx < total - 1) {
          state.currentIndex = idx + 1;
          storage.saveAssessment(state);
          renderQuestionRunner(state);
        } else {
          finalizeQuiz(state);
        }
      });
    }

    function finalizeQuiz(state) {
      let score = 0;
      const skillStats = {};

      state.questions.forEach((q, i) => {
        const tag = q.skillTag || "General";
        if (!skillStats[tag]) skillStats[tag] = { correct: 0, total: 0 };
        skillStats[tag].total += 1;

        if (state.answers[i] === q.correctIndex) {
          score += 1;
          skillStats[tag].correct += 1;
        }
      });

      const skillBreakdown = {};
      const strengths = [];
      const weaknesses = [];

      Object.entries(skillStats).forEach(([skill, st]) => {
        const pct = Math.round((st.correct / st.total) * 100);
        skillBreakdown[skill] = { correct: st.correct, total: st.total, percentage: pct };
        if (pct >= 70) strengths.push(skill);
        else weaknesses.push(skill);
      });

      state.score = score;
      state.total = state.questions.length;
      state.percentage = Math.round((score / state.questions.length) * 100);
      state.skillBreakdown = skillBreakdown;
      state.strengths = strengths;
      state.weaknesses = weaknesses;
      state.completed = true;
      state.completedAt = new Date().toISOString();

      // Clear stale gaps/projects/roadmap so they reflect fresh assessment results
      storage.saveGaps(null);
      storage.saveProjects(null);
      storage.saveAssessment(state);
      app.refreshChrome();
      app.showToast(`Quiz complete! Score: ${score}/${state.total} (${state.percentage}%)`, "success");
      renderResults(state);
    }

    function renderResults(state) {
      const entries = Object.entries(state.skillBreakdown || {});

      container.innerHTML = `
        <div class="fade-in">
          <div class="view-header">
            <div>
              <h1>Assessment Results — ${app.escapeHtml(career.title)}</h1>
              <p class="muted">5-question skill check completed for ${app.escapeHtml(profile.name)}.</p>
            </div>
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
              <button type="button" id="retake-quiz-btn" class="btn btn-ghost btn-sm">🔄 Retake Quiz</button>
              <button type="button" id="goto-gaps-btn" class="btn btn-primary">Analyse Skill Gaps →</button>
            </div>
          </div>

          <div class="grid-3" style="margin-bottom:1.5rem;">
            <div class="glass-card stat-card">
              <span class="muted small">Overall Score</span>
              <div class="stat-value gradient-text">${state.score} / ${state.total}</div>
              <span class="badge badge-purple">${state.percentage}% Readiness</span>
            </div>
            <div class="glass-card stat-card">
              <span class="muted small">Strengths</span>
              <div style="font-weight:600; font-size:1rem;">${state.strengths.length ? app.escapeHtml(state.strengths.join(", ")) : "Building baseline"}</div>
              <span class="badge badge-green">Strong Topics</span>
            </div>
            <div class="glass-card stat-card">
              <span class="muted small">Weaknesses</span>
              <div style="font-weight:600; font-size:1rem;">${state.weaknesses.length ? app.escapeHtml(state.weaknesses.join(", ")) : "None — Strong foundation!"}</div>
              <span class="badge badge-amber">Needs Focus</span>
            </div>
          </div>

          <div class="glass-card" style="margin-bottom:1.5rem;">
            <h2 style="font-size:1.15rem; margin-bottom:1rem;">Per-Skill Score Breakdown</h2>
            ${entries
              .map(([skill, st]) => `
                <div style="margin-bottom:0.9rem;">
                  <div style="display:flex; justify-content:space-between; font-size:0.88rem; margin-bottom:0.35rem;">
                    <span>${app.escapeHtml(skill)}</span>
                    <span class="${st.percentage >= 70 ? "text-cyan" : "muted"}">${st.correct}/${st.total} (${st.percentage}%)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${Math.max(6, st.percentage)}%"></div>
                  </div>
                </div>
              `)
              .join("")}
          </div>

          <div class="glass-card">
            <h2 style="font-size:1.15rem; margin-bottom:0.9rem;">Question Review</h2>
            ${state.questions
              .map((q, i) => {
                const userAns = state.answers[i];
                const isCorrect = userAns === q.correctIndex;
                return `
                  <details class="faq-item">
                    <summary>
                      <span>${isCorrect ? "✅" : "❌"} Q${i + 1}: ${app.escapeHtml(q.question)}</span>
                      <span class="badge ${isCorrect ? "badge-green" : "badge-red"}">${app.escapeHtml(q.skillTag)}</span>
                    </summary>
                    <p>
                      <strong>Your answer:</strong> ${app.escapeHtml(q.options[userAns] ?? "None")}<br/>
                      <strong>Correct answer:</strong> ${app.escapeHtml(q.options[q.correctIndex])}<br/>
                      ${q.explanation ? `<span class="text-cyan">${app.escapeHtml(q.explanation)}</span>` : ""}
                    </p>
                  </details>
                `;
              })
              .join("")}
          </div>
        </div>
      `;

      container.querySelector("#retake-quiz-btn")?.addEventListener("click", startNewQuiz);
      container.querySelector("#goto-gaps-btn")?.addEventListener("click", () => app.navigate("gaps"));
    }

    if (!assessment || assessment.careerTitle !== career.title || !assessment.questions?.length) {
      await startNewQuiz();
    } else if (assessment.completed) {
      renderResults(assessment);
    } else {
      renderQuestionRunner(assessment);
    }
  }

  window.Waynex.modules.assessment = renderAssessment;
})();
