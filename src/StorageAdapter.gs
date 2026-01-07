/**
 * StorageAdapter.gs
 * 
 * Provides an interface for different storage backends.
 * Solves the "ScriptProperties 9KB Limit" problem by allowing DriveApp fallback.
 */

var StorageAdapter = (function () {
  
  /**
   * Factory function to get the active adapter based on config.
   */
  function getAdapter(email) {
    const mode = Config.getOptional("STORAGE_MODE", "drive"); // Default to Drive for robustness
    
    if (mode === "drive") {
      return new DriveAdapter_(email);
    } else if (mode === "properties") {
      return new PropertiesAdapter_(email);
    } else {
      throw new Error(`Unknown STORAGE_MODE: ${mode}`);
    }
  }

  return {
    getAdapter: getAdapter
  };
})();


/**
 * =========================================================================
 * DRIVE ADAPTER (Robust, Slower, Unlimited Size)
 * =========================================================================
 */
class DriveAdapter_ {
  constructor(email) {
    this.email = email;
    this.rootFolderName = Config.getOptional("DRIVE_FOLDER_NAME", "gas-llm-data");
  }

  _getFolder() {
    // Check if we have the folder ID cached in UserProperties to save calls
    const props = PropertiesService.getUserProperties();
    let folderId = props.getProperty("DRIVE_FOLDER_ID");
    
    if (folderId) {
      try {
        return DriveApp.getFolderById(folderId);
      } catch (e) {
        // Folder might be deleted, clear cache and continue
        props.deleteProperty("DRIVE_FOLDER_ID");
      }
    }

    // Find or create folder in root
    const folders = DriveApp.getFoldersByName(this.rootFolderName);
    let folder;
    if (folders.hasNext()) {
      folder = folders.next();
    } else {
      folder = DriveApp.createFolder(this.rootFolderName);
    }
    
    props.setProperty("DRIVE_FOLDER_ID", folder.getId());
    return folder;
  }

  /**
   * Reads a file content by filename (conversation ID).
   */
  load(id) {
    const folder = this._getFolder();
    const files = folder.getFilesByName(id + ".json");
    if (files.hasNext()) {
      const file = files.next();
      return JSON.parse(file.getBlob().getDataAsString());
    }
    return null;
  }

  /**
   * Saves content to a file.
   */
  save(id, data) {
    const folder = this._getFolder();
    const fileName = id + ".json";
    const content = JSON.stringify(data);
    
    const files = folder.getFilesByName(fileName);
    if (files.hasNext()) {
      files.next().setContent(content);
    } else {
      folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
    }
  }

  /**
   * Deletes a file.
   */
  remove(id) {
    const folder = this._getFolder();
    const files = folder.getFilesByName(id + ".json");
    if (files.hasNext()) {
      files.next().setTrashed(true);
    }
  }
}


/**
 * =========================================================================
 * PROPERTIES ADAPTER (Fast, Limited to 9KB, Good for demos)
 * =========================================================================
 */
class PropertiesAdapter_ {
  constructor(email) {
    this.email = email;
    this.store = PropertiesService.getScriptProperties();
  }

  _key(id) {
    return `user:${this.email}:conversation:${id}`;
  }

  load(id) {
    const json = this.store.getProperty(this._key(id));
    return json ? JSON.parse(json) : null;
  }

  save(id, data) {
    const content = JSON.stringify(data);
    if (content.length > 9000) {
      throw new Error("Conversation too large for Properties storage. Switch STORAGE_MODE to 'drive'.");
    }
    this.store.setProperty(this._key(id), content);
  }

  remove(id) {
    this.store.deleteProperty(this._key(id));
  }
}
