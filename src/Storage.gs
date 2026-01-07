/**
 * Storage.gs
 * 
 * Handles persistence of conversations using the configured StorageAdapter.
 * 
 * - Conversation List (Metadata): Always stored in ScriptProperties for fast listing.
 * - Conversation Body (Messages): Stored via Adapter (Drive or Properties).
 */
var Storage = (function () {
  
  const MAX_MESSAGES = 100;

  /**
   * Helper to get the metadata store (always ScriptProperties).
   */
  function getMetadataStore_() {
    return PropertiesService.getScriptProperties();
  }

  function getUserKey_(email) {
    return `user:${email}:conversations`;
  }

  /**
   * Lists conversations for a user (Metadata only).
   * Fast, no need to touch Drive.
   */
  function listConversations(email) {
    const store = getMetadataStore_();
    const json = store.getProperty(getUserKey_(email));
    if (!json) return [];
    try {
      return JSON.parse(json);
    } catch (e) {
      console.error("Error parsing conversation list", e);
      return [];
    }
  }

  /**
   * Gets a full conversation by ID.
   * Delegates to Adapter.
   */
  function getConversation(email, id) {
    const adapter = StorageAdapter.getAdapter(email);
    const data = adapter.load(id);
    return data; 
  }

  /**
   * Saves or updates a conversation.
   * 1. Saves full body via Adapter.
   * 2. Updates list index in metadata.
   */
  function saveConversation(email, conversation) {
    // Cap messages if needed
    if (conversation.messages.length > MAX_MESSAGES) {
      conversation.messages = conversation.messages.slice(-MAX_MESSAGES);
    }
    conversation.updatedAt = Date.now();

    // 1. Save full object via Adapter
    const adapter = StorageAdapter.getAdapter(email);
    adapter.save(conversation.id, conversation);

    // 2. Update index (metadata)
    const store = getMetadataStore_();
    const list = listConversations(email);
    const index = list.findIndex(c => c.id === conversation.id);
    const summary = {
      id: conversation.id,
      title: conversation.title,
      updatedAt: conversation.updatedAt
    };

    if (index >= 0) {
      list[index] = summary;
    } else {
      list.unshift(summary); // Add to top
    }
    
    store.setProperty(getUserKey_(email), JSON.stringify(list));
  }

  /**
   * Deletes a conversation.
   */
  function deleteConversation(email, id) {
    // 1. Delete body
    const adapter = StorageAdapter.getAdapter(email);
    adapter.remove(id);

    // 2. Remove from index
    const store = getMetadataStore_();
    const list = listConversations(email);
    const newList = list.filter(c => c.id !== id);
    store.setProperty(getUserKey_(email), JSON.stringify(newList));
  }

  function createNewConversation() {
    const now = Date.now();
    return {
      version: 1,
      id: Utilities.getUuid(),
      title: "New Chat",
      createdAt: now,
      updatedAt: now,
      messages: []
    };
  }

  return {
    listConversations: listConversations,
    getConversation: getConversation,
    saveConversation: saveConversation,
    deleteConversation: deleteConversation,
    createNewConversation: createNewConversation
  };
})();
