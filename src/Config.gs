/**
 * Config.gs
 * 
 * Provides a centralized helper for reading Script Properties.
 * Throws consistent errors if required configuration is missing.
 */
var Config = (function () {
  
  function getRequired(key) {
    const val = PropertiesService.getScriptProperties().getProperty(key);
    if (!val || val.trim() === "") {
      const error = new Error(`Missing required script property: ${key}`);
      error.code = "CONFIG";
      throw error;
    }
    return val;
  }

  function getOptional(key, defaultValue) {
    const val = PropertiesService.getScriptProperties().getProperty(key);
    if (!val || val.trim() === "") {
      return defaultValue;
    }
    return val;
  }

  // Exposed Constants for easy ref
  return {
    getRequired: getRequired,
    getOptional: getOptional,
    // Key Constants
    Keys: {
      MODEL_PROVIDER: "MODEL_PROVIDER",
      STORAGE_MODE: "STORAGE_MODE",
      AUTH_MODE: "AUTH_MODE",
      OPENAI_API_KEY: "OPENAI_API_KEY",
      GEMINI_API_KEY: "GEMINI_API_KEY"
    }
  };
})();
