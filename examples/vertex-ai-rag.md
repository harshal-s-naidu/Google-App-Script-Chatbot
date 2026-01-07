# Beginner's Guide: Chatting with your PDFs (Vertex AI RAG)

This guide shows you how to connect this Chat App to your own documents using Google Cloud's "Vertex AI RAG" (Retrieval Augmented Generation).

**Goal**: You upload a PDF to Google Cloud, and this Chat App answers questions based on it.

---

## Step 1: Prepare Google Cloud (The Brain)

1.  Go to the **[Google Cloud Console](https://console.cloud.google.com/)**.
2.  Select your Project.
3.  Search for **"Vertex AI"** in the top bar and click it.
4.  In the left sidebar, find **"Data Stores"** or **"Agent Builder"** or **"Vector Search"** (Google renames this often, look for "RAG" or "Corpus").
    *   *Simplest Path*: Go to **Vertex AI** > **RAG Engine** (if visible) -> **Create Corpus**.
5.  **Create a Corpus**:
    *   Give it a name (e.g., `company-handbook`).
    *   **Upload your files**: Upload your PDFs, Google Docs, or Text files.
6.  **Copy the "Resource Name"**:
    *   Once created, look for an ID string. It is often hidden in the details page.
    *   It looks EXACTLY like this:
        `projects/123456789/locations/us-central1/ragCorpora/987654321`
    *   **Copy this string**. Save it for Step 3.

---

## Step 2: Prepare the Chat App (The UI)

1.  Open your Google Apps Script project.
2.  Go to **Project Settings** (Gear icon on the left).
3.  Scroll down to **Script Properties**.
4.  Click **Edit Script Properties** > **Add Script Properties**.

---

## Step 3: Connect them (The Keys)

Add these 4 exact rows. Replace the values with your real ones.

| Property | Value (Example) | Where to find it? |
| :--- | :--- | :--- |
| `MODEL_PROVIDER` | `vertex` | Type this exactly. |
| `VERTEX_RAG_CORPUS` | `projects/123.../ragCorpora/987...` | **Paste the string from Step 1 here.** |
| `VERTEX_PROJECT_ID` | `my-gcp-project-id` | Click the project name in top-left of GCP Console. |
| `VERTEX_LOCATION` | `us-central1` | Usually `us-central1`. Check where you created the Corpus. |
| `VERTEX_MODEL_ID` | `gemini-1.5-pro` | Type this exactly. |

Click **Save Script Properties**.

---

## Step 4: Test it!

1.  Click **Deploy** (blue button top right) > **Test deployments**.
2.  Click the **URL** to open your Chat App.
3.  Ask a question that can **ONLY** be answered by your PDF.
    *   *Example*: "What is the policy on remote work according to the handbook?"
4.  **Verify**:
    *   The bot should answer correctly.
    *   It should show a **"Sources"** citation at the bottom of the message.

---

## Troubleshooting

*   **"Error: Resource not found"**: Double check your `VERTEX_RAG_CORPUS` string. It must start with `projects/`.
*   **"Permission Denied"**: The account accessing the web app needs permission.
    *   *Fix*: Set `AUTH_MODE` property to `app-owner`. This makes the script use **YOUR** permission (and you definitely have access since you created it!).
