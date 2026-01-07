# gas-llm-chat-template

**[✨ New: Read the Step-by-Step RAG Tutorial](./TUTORIAL_RAG.md) - Build a corporate chatbot in 10 minutes.**

A drop-in, easy-to-reuse chat UI + backend for Google Apps Script projects that call an LLM.

**Features**:
- **LLM-Agnostic**: Default Vertex AI provider + Generic HTTP provider.
- **Secure**: No secrets in code. Uses Script Properties.
- **Pluggable**: Easy to extend `ModelProvider.gs`.
- **Multimodal**: Supports image attachments (Vision) for compatible models.
- **Multi-user**: Deploys as a Web App, supports multiple conversations per user.

## Architecture

```mermaid
graph TD
    User[Web Browser] -->|HTTPS| WebApp[Apps Script Web App]
    WebApp -->|doGet| HTML[Serve UI]
    WebApp -->|google.script.run| Server[Code.gs Server]
    
    subgraph Backend
    Server -->|Auth?| Auth[getAuthToken_]
    Server -->|Store| Storage[PropertiesService]
    Server -->|Call| Provider[ModelProvider.gs]
    end
    
    Provider -->|Vertex AI| GoogleAI[Vertex AI API]
    Provider -->|HTTP| External[External LLM / MCP]
```

## Quick Start Guides

Choose your backend configuration:
- 🏢 **[Google Vertex AI](./examples/vertex-ai-default.md)** (Default, Enterprise)
- 📚 **[Vertex AI RAG](./examples/vertex-ai-rag.md)** (Chat with your Data)
- 🧠 **[OpenAI](./examples/openai-api.md)** (GPT-4, etc.)
- 🧪 **[Google AI Studio](./examples/gemini-api.md)** (Gemini API Key, Hobbyist)
- 🔌 **[Custom Backend](./examples/custom-backend.md)** (MCP, HTTP Proxy)

## Setup & Deployment

### 1. Create Project
Create a new Google Apps Script project.

### 2. Copy Files (Manual Setup)

If you are using **CLASP**, just `clasp push`.
If you are copy-pasting into the **Apps Script Online Editor**, follow these naming rules exactly:

**1. Create Script Files (.gs):**
Click **(+) > Script** and name them exactly:
- `Code` (Paste `src/Code.gs`)
- `Storage` (Paste `src/Storage.gs`)
- `StorageAdapter` (Paste `src/StorageAdapter.gs`)
- `ModelProvider` (Paste `src/ModelProvider.gs`)
- `Config` (Paste `src/Config.gs`)
- `Ui` (Paste `src/Ui.gs`)

**2. Create HTML Files:**
Click **(+) > HTML**.
*Important: You must type the path as the name. The editor adds `.html` automatically.*

- **Name:** `src/index`
  - **Paste Content:** `src/index.html`
- **Name:** `src/app.css`
  - **Paste Content:** `src/app.css` (Yes, paste CSS into the HTML file)
- **Name:** `src/app.js`
  - **Paste Content:** `src/app.js` (Yes, paste JS into the HTML file)

*Note: The project uses a helper `include()` function in `Ui.gs` that allows keeping CSS/JS separate for cleanliness.*

### 3. Configuration (Script Properties)
Go to **Project Settings > Script Properties**.

**See the [Quick Start Guides](#quick-start-guides) above for the specific keys you need.**

Common keys include:
- `MODEL_PROVIDER`: `vertex`, `openai`, `gemini`, or `http-llm`
- `STORAGE_MODE`: `drive` (Recommended) or `properties`
- `AUTH_MODE`: `app-owner` (Recommended)

**Authentication Modes (`AUTH_MODE`):**
Set `AUTH_MODE` to one of the following:

1.  **`app-owner` (Default)**:
    - Web App deploys as "Execute as: Me".
    - Uses your (the developer's) OAuth token.
    - Setup: Ensure you have access to Vertex AI in GCP.

2.  **`user`**:
    - Web App deploys as "Execute as: User accessing the web app".
    - Uses the visitor's OAuth token.
    - Setup: Every user needs Vertex AI User role in GCP.

3.  **`service-account`**:
    - Uses a Service Account via an intermediary token endpoint.
    - `SERVICE_ACCOUNT_TOKEN_ENDPOINT`: URL to your token minter (e.g., Cloud Function).
    - `SERVICE_ACCOUNT_API_KEY`: (Optional) API key for the token endpoint.

### 4. Deploy
1. Click **Deploy** > **New deployment**.
2. Select **Web app**.
3. **Execute as**: Select based on your Auth Mode (usually "Me" for internal tools, or "User accessing" for enterprise).
4. **Who has access**: "Anyone within [Organization]" or "Anyone with Google Account".
5. Deploy and open the URL.

## Security Notes
- **Never commit secrets**. Use Script Properties.
- If using `AUTH_MODE="user"`, ensure your GCP project has appropriate Quotas and IAM policies.
- The default scopes include `cloud-platform` (full Cloud access). You may want to restrict this in production.

## Quotas & Limits
- **Script Properties**: Value size limit 9KB. Conversations are capped at 100 messages.
- **UrlFetchApp**: 20k calls/day (consumer), 100k/day (Workspace).
- **Timeouts**: 6 minutes per execution. Long LLM generations may timeout (use streaming or smaller tokens if possible, though stream is not supported in basic GAS Web App easily).

## Manual Test Checklist
- [ ] Deploy Web App.
- [ ] Open URL.
- [ ] Send "Hello". Verify response from LLM.
- [ ] Attach an image (Vision test). Verify LLM can describe it.
- [ ] Refresh page. Verify conversation history loads.
- [ ] Create "New Chat". Verify blank slate.
- [ ] Switch between chats.
- [ ] Delete a chat.

## Reuse
To reuse in other projects:
1. Copy `src/ModelProvider.gs`, `src/Config.gs`, `src/Storage.gs`.
2. Integrate `serverSendMessage` into your existing backend.
3. Adapt `Ui.gs` and `index.html` to your frontend needs.
