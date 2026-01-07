# Quick Start: OpenAI API

Use this if you have an OpenAI API Key (`sk-...`) and want to use GPT-4 or GPT-3.5.

## Prerequisites
1.  An OpenAI Account with credits.
2.  An API Key.

## Configuration (Script Properties)

| Property | Value | Notes |
| :--- | :--- | :--- |
| `MODEL_PROVIDER` | `openai` | Required |
| `OPENAI_API_KEY` | `sk-...` | **Keep this secret!** |
| `OPENAI_MODEL_ID` | `gpt-4o` | Defaults to gpt-4o if omitted |
| `AUTH_MODE` | `app-owner` | Required for API usage |
| `STORAGE_MODE` | `drive` | Recommended |

## Notes
- Users accessing the web app do **not** need their own OpenAI account.
- Costs are billed to the API Key owner.
