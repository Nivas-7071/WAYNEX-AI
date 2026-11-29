/**
 * WAYNEX AI - Configuration
 * Central place for AI model settings and app constants.
 * Change GEMINI_MODEL here if you want to use a different Gemini model.
 */

const CONFIG = {
  APP_NAME: "WAYNEX AI",
  TAGLINE: "Discover. Develop. Become.",
  // Single place to configure the Gemini model name
  GEMINI_MODEL: "gemini-2.5-flash",
  GEMINI_API_BASE: "https://generativelanguage.googleapis.com/v1beta/models",
  STORAGE_KEYS: {
    API_KEY: "waynex_gemini_api_key",
    PROFILE: "waynex_student_profile",
    CAREERS: "waynex_career_recommendations",
    SELECTED_CAREER: "waynex_selected_career",
    ASSESSMENT: "waynex_assessment_result",
    GAPS_AND_PROJECTS: "waynex_gaps_and_projects",
    ROADMAP: "waynex_roadmap",
    STARTED_PROJECTS: "waynex_started_projects",
    INTERVIEW_PREP: "waynex_interview_prep",
    AI_INSIGHT: "waynex_ai_insight"
  }
};
