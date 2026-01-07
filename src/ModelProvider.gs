/**
 * ModelProvider.gs
 * 
 * Abstraction for LLM providers.
 * Supports "vertex" (Google Vertex AI) and "http-llm" (Generic HTTP).
 * Enhanced to support file attachments.
 */

function getModelProvider_() {
  const type = Config.getOptional("MODEL_PROVIDER", "vertex");
  
  if (type === "vertex") {
    return new VertexProvider_();
  } else if (type === "gemini") {
    return new GeminiApiProvider_();
  } else if (type === "http-llm") {
    return new HttpLlmProvider_();
  } else if (type === "openai") {
    return new OpenAIProvider_();
  } else {
    throw new Error(`Unknown MODEL_PROVIDER: ${type}`);
  }
}

/**
 * Gemini API Provider (Google AI Studio)
 * Uses API Key instead of Google Cloud OAuth.
 */
class GeminiApiProvider_ {
  constructor() {
    this.apiKey = Config.getRequired("GEMINI_API_KEY");
    this.modelId = Config.getOptional("GEMINI_MODEL_ID", "gemini-1.5-flash");
  }

  generateReply({ conversation, userText, attachments }) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelId}:generateContent?key=${this.apiKey}`;
    
    // Build context (Similar structure to Vertex, but "role" is strictly "user" or "model")
    const contents = conversation.messages.map(m => {
      return {
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }]
      };
    });
    
    // Add current user message
    const currentParts = [{ text: userText }];
    
    // Handle Attachments (Gemini API supports inline data)
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        if (att.mimeType && att.base64) {
          currentParts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.base64
            }
          });
        }
      });
    }
    
    contents.push({
      role: "user",
      parts: currentParts
    });

    const payload = {
      contents: contents,
      generationConfig: {
        temperature: 0.7
      }
    };

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`Gemini API Error ${response.getResponseCode()}: ${response.getContentText()}`);
    }

    const data = JSON.parse(response.getContentText());
    
    if (!data.candidates || data.candidates.length === 0) {
      return { assistantText: "(No response)" };
    }

    const candidate = data.candidates[0];
    const textPart = candidate.content.parts.find(p => p.text);
    return { 
      assistantText: textPart ? textPart.text : "",
      citations: [] 
    };
  }
}

/**
 * OpenAI Provider
 * Connects directly to OpenAI API (no intermediate proxy).
 */
class OpenAIProvider_ {
  constructor() {
    this.apiKey = Config.getRequired("OPENAI_API_KEY");
    this.modelId = Config.getOptional("OPENAI_MODEL_ID", "gpt-4o");
  }

  generateReply({ conversation, userText, attachments }) {
    const url = "https://api.openai.com/v1/chat/completions";
    
    // Convert history
    const messages = conversation.messages.map(m => {
      // Basic text mapping
      return { 
        role: m.role, 
        content: m.text 
      };
    });
    
    // Add current message
    // Handle attachments (Vision) if present
    const currentContent = [{ type: "text", text: userText }];
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        if (att.mimeType && att.base64 && att.mimeType.startsWith('image/')) {
          currentContent.push({
            type: "image_url",
            image_url: {
              url: `data:${att.mimeType};base64,${att.base64}`
            }
          });
        }
      });
    }

    messages.push({
      role: "user",
      content: currentContent
    });

    const payload = {
      model: this.modelId,
      messages: messages,
      temperature: 0.7
    };

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      headers: { "Authorization": `Bearer ${this.apiKey}` },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`OpenAI Error ${response.getResponseCode()}: ${response.getContentText()}`);
    }

    const data = JSON.parse(response.getContentText());
    const assistantText = data.choices[0].message.content;
    
    return { 
      assistantText: assistantText, 
      citations: [] // OpenAI doesn't strictly provide Grounding citations in the same way
    };
  }
}

/**
 * Vertex AI Provider
 */
class VertexProvider_ {
  constructor() {
    this.projectId = Config.getRequired("VERTEX_PROJECT_ID");
    this.location = Config.getRequired("VERTEX_LOCATION");
    this.modelId = Config.getRequired("VERTEX_MODEL_ID");
    this.ragCorpus = Config.getOptional("VERTEX_RAG_CORPUS", null);
  }

  generateReply({ conversation, userText, attachments }) {
    const url = `https://${this.location}-aiplatform.googleapis.com/v1/projects/${this.projectId}/locations/${this.location}/publishers/google/models/${this.modelId}:generateContent`;
    
    // Build context from history
    const contents = conversation.messages.map(m => {
      const part = { text: m.text };
      // Note: We are not re-playing history attachments yet to save token cost/complexity
      // But a full implementation would iterate `m.attachments` here too.
      return {
        role: m.role === "assistant" ? "model" : "user",
        parts: [part]
      };
    });
    
    // Add current user message with attachments
    const currentParts = [{ text: userText }];
    
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        // Vertex expects inlineData for images/PDFs
        if (att.mimeType && att.base64) {
          currentParts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.base64
            }
          });
        }
      });
    }
    
    // Push current message
    contents.push({
      role: "user",
      parts: currentParts
    });

    const token = getAuthToken_();
    
    const payload = {
      contents: contents,
      generationConfig: {
        temperature: 0.7
      }
    };

    if (this.ragCorpus) {
      payload.tools = [{
        retrieval: {
          vertexAiSearch: {
            datastore: this.ragCorpus
          }
        }
      }];
    }

    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: `Bearer ${token}` },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`Vertex AI Error ${response.getResponseCode()}: ${response.getContentText()}`);
    }

    const data = JSON.parse(response.getContentText());
    
    if (!data.candidates || data.candidates.length === 0) {
      return { assistantText: "(No response)" };
    }

    const candidate = data.candidates[0];
    const textPart = candidate.content.parts.find(p => p.text);
    const assistantText = textPart ? textPart.text : "";
    
    const citations = [];
    const grounding = candidate.groundingMetadata;
    if (grounding && grounding.groundingChunks) {
        grounding.groundingChunks.forEach(c => {
            if (c.web) {
                citations.push({ title: c.web.title, uri: c.web.uri });
            }
        });
    }

    return { assistantText, citations };
  }
}

/**
 * Generic HTTP LLM Provider
 * Pass-through with support for attachments in payload.
 */
class HttpLlmProvider_ {
  constructor() {
    this.endpoint = Config.getRequired("HTTP_LLM_ENDPOINT");
    this.apiKey = Config.getOptional("HTTP_LLM_API_KEY", null);
    this.authHeader = Config.getOptional("HTTP_LLM_AUTH_HEADER", "Authorization");
  }

  generateReply({ conversation, userText, attachments }) {
    const token = getAuthToken_();
    
    const headers = {
      "Content-Type": "application/json",
      [this.authHeader]: `Bearer ${token}`
    };

    if (this.apiKey) {
      headers["x-api-key"] = this.apiKey;
    }

    const payload = {
      conversation: conversation,
      userText: userText,
      attachments: attachments // Pass through for custom backend handling
    };

    const response = UrlFetchApp.fetch(this.endpoint, {
      method: "post",
      contentType: "application/json",
      headers: headers,
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    if (response.getResponseCode() !== 200) {
      throw new Error(`HTTP LLM Error ${response.getResponseCode()}: ${response.getContentText()}`);
    }

    const data = JSON.parse(response.getContentText());
    
    return {
      assistantText: data.assistantText || "",
      citations: data.citations || []
    };
  }
}
