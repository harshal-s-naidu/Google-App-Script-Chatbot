# Quick Start: Custom Backend / HTTP

Use this to connect to:
- A custom Python/Node.js server.
- An **MCP (Model Context Protocol)** Gateway.
- A local LLM running on ngrok (e.g. Ollama).
- An enterprise proxy.

## Protocol
The backend must accept a `POST` request with JSON:
```json
{
  "conversation": { ... },
  "userText": "Hello",
  "attachments": [ { "mimeType": "...", "base64": "..." } ]
}
```

And return JSON:
```json
{
  "assistantText": "Hello world",
  "citations": []
}
```

## Configuration (Script Properties)

| Property | Value | Notes |
| :--- | :--- | :--- |
| `MODEL_PROVIDER` | `http-llm` | Required |
| `HTTP_LLM_ENDPOINT` | `https://api.mysite.com/chat` | The URL |
| `HTTP_LLM_API_KEY` | `sec_...` | Optional `x-api-key` header |
| `HTTP_LLM_AUTH_HEADER` | `Authorization` | Optional header name |
| `STORAGE_MODE` | `drive` | Recommended |

## Auth
- The script passes the Google OAuth token of the effective user in `Authorization: Bearer <token>` (if `HTTP_LLM_AUTH_HEADER` is default).
- You can use this token on your backend to validate the user identity via Google's UserInfo endpoint.
