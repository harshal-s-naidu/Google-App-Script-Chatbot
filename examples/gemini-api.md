# Quick Start: Google AI Studio (Gemini API)

Use this for personal projects, hobbyist tiers, or if you prefer using an API Key over full GCP IAM.

## Prerequisites
1.  Get an API Key from [Google AI Studio](https://aistudio.google.com/).

## Configuration (Script Properties)

| Property | Value | Notes |
| :--- | :--- | :--- |
| `MODEL_PROVIDER` | `gemini` | Required |
| `GEMINI_API_KEY` | `AIza...` | From AI Studio |
| `GEMINI_MODEL_ID` | `gemini-1.5-flash` | Or `gemini-1.5-pro` |
| `AUTH_MODE` | `app-owner` | Required |
| `STORAGE_MODE` | `drive` | Recommended |

## Limits
- The free tier of Gemini API has rate limits. If you hit them, the chat will show an error.
