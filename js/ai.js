/**
 * WAYNEX AI - Google Gemini API Client
 * Calls Gemini via fetch() using the model configured in js/config.js.
 * Always parses strict JSON safely and falls back to FallbackData if no key or on error.
 */

const AI = {
  /**
   * Returns true if a Gemini API key is saved in LocalStorage.
   */
  hasKey() {
    return Storage.getString(CONFIG.STORAGE_KEYS.API_KEY).trim().length > 10;
  },

  /**
   * Low-level Gemini fetch wrapper expecting JSON output.
   */
  async callGeminiJSON(prompt) {
    const apiKey = Storage.getString(CONFIG.STORAGE_KEYS.API_KEY).trim();
    if (!apiKey) {
      throw new Error("NO_API_KEY");
    }

    const url = `${CONFIG.GEMINI_API_BASE}/${CONFIG.GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.4,
          responseMimeType: "application/json"
        }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errText}`);
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error("Empty response from Gemini");
    }

    // Safely strip markdown code fences if present
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();

    return JSON.parse(cleaned);
  },

  /**
   * 1. Career Exploration
   */
  async recommendCareers(profile) {
    const prompt = `You are a career advisor for tech students.
Student Profile:
- Name: ${profile.name}
- Degree: ${profile.degree}, Branch: ${profile.branch}, Year: ${profile.year}
- Current Skills: ${(profile.skills || []).join(", ")}
- Interests: ${(profile.interests || []).join(", ")}
- Career Goal: ${profile.goal}
- Weekly Hours: ${profile.weeklyHours}, Target Weeks: ${profile.targetWeeks}

Return STRICT JSON with this exact schema:
{
  "recommended": [
    {
      "title": "Career Title",
      "matchPercent": 92,
      "whyItFits": "1-2 sentence explanation tailored to student",
      "requiredSkills": ["Skill 1", "Skill 2", "Skill 3", "Skill 4"]
    }
  ],
  "suggestedNextStep": "1 sentence next step",
  "suggestedAction": "1 concrete beginner action or project",
  "otherRoles": [
    { "title": "Role Name", "tag": "Short Category" }
  ]
}
Provide exactly 3 items in "recommended" and 5 items in "otherRoles".`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (Array.isArray(result.recommended) && result.recommended.length > 0) {
        return { data: result, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for careers:", err.message);
    }
    return { data: FallbackData.getCareers(profile), offline: true };
  },

  /**
   * 2. Skill Assessment (5-question quiz)
   */
  async generateQuiz(profile, careerTitle) {
    const prompt = `Generate a 5-question multiple-choice skill assessment quiz for a student targeting "${careerTitle}".
Student current skills: ${(profile.skills || []).join(", ")}.
Return STRICT JSON:
{
  "questions": [
    {
      "question": "Question text",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "topic": "Short Topic Name"
    }
  ]
}
Exactly 5 questions, 4 options each, correctIndex 0-3.`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (Array.isArray(result.questions) && result.questions.length === 5) {
        return { data: result.questions, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for quiz:", err.message);
    }
    return { data: FallbackData.getQuiz(careerTitle), offline: true };
  },

  /**
   * 3. Combined Skill Gap Analysis + Project Recommendations (single AI call)
   */
  async analyzeGapsAndProjects(profile, careerTitle, assessmentResult) {
    const scoreInfo = assessmentResult
      ? `Quiz Score: ${assessmentResult.score}/5. Strengths: ${(assessmentResult.strengths || []).join(", ")}. Weaknesses: ${(assessmentResult.weaknesses || []).join(", ")}.`
      : "No quiz taken yet.";

    const prompt = `Perform a Skill Gap Analysis AND recommend 4 to 6 portfolio projects in one JSON response.
Student: ${profile.degree} ${profile.branch} (${profile.year}), Skills: ${(profile.skills || []).join(", ")}, Interests: ${(profile.interests || []).join(", ")}.
Target Career: ${careerTitle}.
${scoreInfo}

Return STRICT JSON:
{
  "existingSkills": ["Skill 1", "Skill 2"],
  "skillsToDevelop": [
    { "skill": "Skill Name", "priority": "High" }
  ],
  "biggestGap": "1 sentence describing the biggest gap",
  "nextStep": "1 sentence immediate next step",
  "skillChart": [
    { "skill": "Skill Name", "current": 50, "required": 85 }
  ],
  "projects": [
    {
      "title": "Project Title",
      "description": "1-2 sentence description",
      "difficulty": "Beginner",
      "skills": ["Skill 1", "Skill 2"],
      "hours": 10
    }
  ]
}
Include 4-5 items in skillChart (current and required 0-100) and 4-6 items in projects.`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (Array.isArray(result.skillsToDevelop) && Array.isArray(result.projects)) {
        return { data: result, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for gaps & projects:", err.message);
    }
    return { data: FallbackData.getGapsAndProjects(profile, careerTitle), offline: true };
  },

  /**
   * 4. Personalised Roadmap
   */
  async generateRoadmap(profile, careerTitle, assessmentResult) {
    const weeksCount = Math.max(4, Math.min(Number(profile.targetWeeks) || 12, 12));
    const weaknesses = assessmentResult?.weaknesses?.join(", ") || "None noted";

    const prompt = `Create a personalised ${weeksCount}-week learning roadmap for a student targeting "${careerTitle}".
Student: ${profile.degree} ${profile.branch} (${profile.year}), Skills: ${(profile.skills || []).join(", ")}.
Available time: ${profile.weeklyHours} hours/week.
Assessment weaknesses to prioritize: ${weaknesses}.
IMPORTANT: For resources, list topic names only — do NOT invent URLs.

Return STRICT JSON:
{
  "summaryTable": [
    { "timeline": "Weeks 1-3", "focus": "Phase Focus", "activity": "Suggested Activity" }
  ],
  "weeks": [
    {
      "week": 1,
      "phase": "Phase Name",
      "title": "Week 1: Topic (${profile.weeklyHours}h)",
      "milestone": "Concrete milestone",
      "resources": ["Topic 1", "Topic 2"],
      "tasks": [
        { "id": "w1-t1", "text": "Actionable task", "done": false }
      ]
    }
  ]
}
Include 4 rows in summaryTable and ${weeksCount} week objects in weeks, each with 2-3 tasks.`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (Array.isArray(result.weeks) && result.weeks.length > 0) {
        return { data: result, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for roadmap:", err.message);
    }
    return { data: FallbackData.getRoadmap(profile, careerTitle), offline: true };
  },

  /**
   * 5. Interview Prep (8 questions + 5 resume tips)
   */
  async generateInterviewPrep(profile, careerTitle) {
    const prompt = `Generate interview preparation for a student targeting "${careerTitle}".
Student skills: ${(profile.skills || []).join(", ")}.
Return STRICT JSON:
{
  "questions": [
    { "q": "Interview question?", "tip": "How to answer concisely" }
  ],
  "tips": ["Resume/career tip 1"]
}
Provide exactly 8 questions and 5 tips.`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (Array.isArray(result.questions) && Array.isArray(result.tips)) {
        return { data: result, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for interview prep:", err.message);
    }
    return { data: FallbackData.getInterviewPrep(careerTitle), offline: true };
  },

  /**
   * 6. AI Progress Insight
   */
  async generateProgressInsight(profile, careerTitle, stats) {
    const prompt = `Give a short, encouraging 2-3 sentence personalised progress analysis for ${profile.name} targeting ${careerTitle}.
Progress: ${stats.doneTasks}/${stats.totalTasks} tasks completed (${stats.percent}%), ${stats.startedProjects} projects started.
Return STRICT JSON: { "insight": "Your 2-3 sentence insight here." }`;

    try {
      const result = await this.callGeminiJSON(prompt);
      if (result.insight) {
        return { data: result.insight, offline: false };
      }
    } catch (err) {
      console.warn("Using fallback for progress insight:", err.message);
    }
    return { data: FallbackData.getProgressInsight(stats, careerTitle), offline: true };
  }
};
