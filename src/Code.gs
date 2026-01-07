/**
 * Code.gs
 * 
 * Main server-side logic for gas-llm-chat-template.
 * Exposes functions to the client via google.script.run.
 */

// =============================================================================
// PUBLIC SERVER API
// =============================================================================

function serverListConversations() {
  return runSafe_(function () {
    const email = requireUser_();
    return Storage.listConversations(email);
  });
}

function serverCreateConversation() {
  return runSafe_(function () {
    const email = requireUser_();
    const conversation = Storage.createNewConversation();
    Storage.saveConversation(email, conversation);
    return conversation;
  });
}

function serverGetConversation(id) {
  return runSafe_(function () {
    const email = requireUser_();
    const conversation = Storage.getConversation(email, id);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    return conversation;
  });
}

function serverRenameConversation(id, title) {
  return runSafe_(function () {
    const email = requireUser_();
    const conversation = Storage.getConversation(email, id);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    conversation.title = title;
    Storage.saveConversation(email, conversation);
    return conversation;
  });
}

function serverDeleteConversation(id) {
  return runSafe_(function () {
    const email = requireUser_();
    Storage.deleteConversation(email, id);
    return true;
  });
}

/**
 * Main chat handler.
 */
/**
 * Main chat handler.
 * @param {string} conversationId
 * @param {string} userText
 * @param {Array<{mimeType: string, base64: string}>} [attachments] Optional file attachments
 */
function serverSendMessage(conversationId, userText, attachments) {
  return runSafe_(function () {
    const email = requireUser_();
    
    // Validate
    if (!userText || userText.trim().length === 0) {
      throw new Error("Message cannot be empty");
    }
    if (userText.length > 50000) {
       throw new Error("Message too long");
    }

    // Load conversation
    let conversation = Storage.getConversation(email, conversationId);
    if (!conversation) {
      // Auto-create if not found (optional, but safer to error if ID explicitly sent)
      // But user flow usually creates ID first. 
      // If client sends temporary ID or requests new one, we might handle here.
      // For now, assume it exists or throw.
      throw new Error("Conversation not found");
    }

    // Append user message
    conversation.messages.push({
      role: "user",
      text: userText,
      createdAt: Date.now()
    });

    // Generate Title if this is the first message
    if (conversation.messages.length === 1) {
      // Simple heuristic: first few words
      conversation.title = userText.slice(0, 30) + (userText.length > 30 ? "..." : "");
    }

    // Call Provider
    const provider = getModelProvider_();
    const result = provider.generateReply({ 
      conversation: conversation, 
      userText: userText,
      attachments: attachments 
    });
    
    // Append Assistant Message
    conversation.messages.push({
      role: "assistant",
      text: result.assistantText,
      citations: result.citations,
      createdAt: Date.now()
    });

    // Save
    Storage.saveConversation(email, conversation);

    // Return only the new messages to save bandwidth and UI re-render cost
    // The client adds them to its view.
    return {
      newMessages: [
        conversation.messages[conversation.messages.length - 2], // User
        conversation.messages[conversation.messages.length - 1]  // Assistant
      ],
      conversationId: conversation.id,
      title: conversation.title
    };
  });
}

// =============================================================================
// HELPERS
// =============================================================================

function runSafe_(callback) {
  try {
    const data = callback();
    return { ok: true, data: data };
  } catch (e) {
    console.error("Server error:", e);
    return { 
      ok: false, 
      error: { 
        message: e.message || String(e),
        code: e.code || "UNKNOWN"
      } 
    };
  }
}

function requireUser_() {
  const email = Session.getEffectiveUser().getEmail();
  if (!email) {
    // Should generally not happen in GAS unless running anonymously (not allowed by manifesto settings usually)
    throw new Error("User email not found");
  }
  return email;
}

/**
 * AUTH HELPER
 * Supports: app-owner, user, service-account
 */
function getAuthToken_() {
  const mode = Config.getOptional("AUTH_MODE", "app-owner");

  if (mode === "app-owner" || mode === "user") {
    // For 'app-owner', deploy as "Me". ScriptApp.getOAuthToken() returns owner's token.
    // For 'user', deploy as "User accessing". ScriptApp.getOAuthToken() returns their token.
    return ScriptApp.getOAuthToken();
  } 
  
  if (mode === "service-account") {
    const endpoint = Config.getRequired("SERVICE_ACCOUNT_TOKEN_ENDPOINT");
    const apiKey = Config.getOptional("SERVICE_ACCOUNT_API_KEY", null);
    
    const params = {
      method: "get",
      muteHttpExceptions: true
    };
    
    // If an API key is needed to call the token endpoint (e.g. a protected Cloud Function)
    if (apiKey) {
      if (endpoint.includes("?")) {
        // Just append if needed, or put in header. 
        // Prompt says "optional SERVICE_ACCOUNT_API_KEY ... Call endpoint". 
        // Doesn't specify how. Header is safer.
        params.headers = { "x-api-key": apiKey };
      } else {
        params.headers = { "x-api-key": apiKey };
      }
    }

    const response = UrlFetchApp.fetch(endpoint, params);
    if (response.getResponseCode() !== 200) {
      throw new Error(`Failed to get service account token: ${response.getContentText()}`);
    }
    
    const json = JSON.parse(response.getContentText());
    // Expecting { access_token: "..." }
    if (!json.access_token) {
      throw new Error("Token endpoint response missing access_token");
    }
    
    return json.access_token;
  }
  
  throw new Error(`Invalid AUTH_MODE: ${mode}`);
}
