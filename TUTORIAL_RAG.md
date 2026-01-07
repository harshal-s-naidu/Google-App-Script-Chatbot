# Build a "Chat with Your Data" App involves Google Apps Script & Vertex AI

**A step-by-step guide for beginners.**

So, you have uploaded your PDFs/Documents into Google Cloud's **Vertex AI RAG Engine** (Agent Builder), and you have a "Corpus". Now you want a clean, simple interface to chat with it.

You don't need a complex server or a React app. You can do this entirely with **Google Apps Script** for free (within limits) and securely within your Google Workspace.

This guide assumes:
1.  You already have a **Vertex AI RAG Corpus** created.
2.  You have a basic understanding of copy-pasting code.

---

## Part 1: get Your "Secret Coordinates"

Before touching the code, we need to find the "ID card" for your data.

1.  Open the **[Google Cloud Console](https://console.cloud.google.com/)**.
2.  Navigate to **Vertex AI** > **Agent Builder** (or Data Stores).
3.  Click on your **Data Store** (the one with your PDFs).
4.  Look for the **Resource Name** or **ID**.
    *   It looks like a long path: `projects/123.../locations/us-central1/ragCorpora/456...`
    *   **Tip**: If you only see an ID (e.g., `456...`), construct the path yourself:
        `projects/YOUR_PROJECT_ID/locations/us-central1/ragCorpora/YOUR_CORPUS_ID`
5.  **Copy this string**. Save it in a notepad.

---

## Part 2: The Chat App Setup

We are going to use the `gas-llm-chat-template` to build the UI.

1.  Go to **[script.google.com](https://script.google.com/)** and click **"New Project"**.
2.  Name it **"Company Chatbot"**.
3.  Now, we need to add the files. This is the "Manual Setup" phase.

### The Script Files
In the editor sidebar, next to **Files**, click **(+) > Script**. Create these files and copy-paste the code from the repository `src/` folder:

1.  Create `Code.gs` -> Paste contents of `src/Code.gs`
2.  Create `Storage.gs` -> Paste `src/Storage.gs`
3.  Create `StorageAdapter.gs` -> Paste `src/StorageAdapter.gs`
4.  Create `ModelProvider.gs` -> Paste `src/ModelProvider.gs`
5.  Create `Config.gs` -> Paste `src/Config.gs`
6.  Create `Ui.gs` -> Paste `src/Ui.gs`

*Delete the empty `Code.gs` that was there by default.*

### The UI Files
Now, click **(+) > HTML**. (Be careful: The editor adds `.html` automatically, so just type the name).

1.  Create text `src/index` -> Paste `src/index.html`
2.  Create text `src/app.css` -> Paste `src/app.css`
3.  Create text `src/app.js` -> Paste `src/app.js`

---

## Part 3: Connecting the Brain

Now we tell the script where your Vertex AI Brain is.

1.  In the Apps Script editor, click the **Gear Icon** (Project Settings) on the left sidebar.
2.  Scroll to the bottom: **Script Properties**.
3.  Click **Add script property**. We need to add your specific keys.

| Property | Your Value |
| :--- | :--- |
| `MODEL_PROVIDER` | `vertex` |
| `VERTEX_PROJECT_ID` | Your actual GCP Project ID (e.g., `acme-corp-ai`) |
| `VERTEX_LOCATION` | `us-central1` (Match your RAG location) |
| `VERTEX_MODEL_ID` | `gemini-1.5-pro` (The smart model) |
| `VERTEX_RAG_CORPUS` | **Paste that long string from Part 1 here.** |
| `AUTH_MODE` | `app-owner` (This makes it "Just Work" for you) |
| `STORAGE_MODE` | `drive` (Saves chats to your Drive) |

4.  Click **Save script properties**.

---

## Part 4: Launch!

1.  Click the blue **Deploy** button > **New deployment**.
2.  Select type: **Web app**.
3.  **Execute as**: `Me` (This uses your permission to talk to Vertex AI).
4.  **Who has access**: `Anyone within [Organization]` (Keeps it private to your company).
5.  Click **Deploy**.
6.  You will get a URL. **Click it.**

## Part 5: The Moment of Truth

You should see a clean chat interface.
1.  Type a question related to your PDF.
2.  The bot should think for a second (calling Vertex AI).
3.  It should answer **using facts from your document**.
4.  Look at the bottom of the message: You should see **Sources** citing your file.

**Congratulations!** You just built a secure, serverless RAG Chatbot without writing a single line of backend server code.
