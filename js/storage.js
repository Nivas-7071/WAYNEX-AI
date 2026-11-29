/**
 * WAYNEX AI - LocalStorage Helper
 * Safely reads, writes, and clears all application state in browser LocalStorage.
 */

const Storage = {
  /**
   * Save any JSON-serializable value to LocalStorage.
   */
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.error("Storage.set error:", err);
    }
  },

  /**
   * Read and parse a JSON value from LocalStorage. Returns fallback if missing/invalid.
   */
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      console.error("Storage.get error:", err);
      return fallback;
    }
  },

  /**
   * Save plain string (e.g. API key).
   */
  setString(key, value) {
    try {
      localStorage.setItem(key, value || "");
    } catch (err) {
      console.error("Storage.setString error:", err);
    }
  },

  /**
   * Read plain string.
   */
  getString(key) {
    try {
      return localStorage.getItem(key) || "";
    } catch (err) {
      return "";
    }
  },

  /**
   * Clear all WAYNEX AI student data (keeps API key unless clearAllKeys is true).
   */
  resetStudentData(clearApiKey = false) {
    Object.entries(CONFIG.STORAGE_KEYS).forEach(([name, storageKey]) => {
      if (!clearApiKey && name === "API_KEY") return;
      localStorage.removeItem(storageKey);
    });
  }
};
