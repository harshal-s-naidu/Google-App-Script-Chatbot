# Quick Start: Google Vertex AI (Default)

This is the standard configuration for Google Workspace Enterprise / Business customers. It uses the native Google Cloud integration.

## Prerequisites
1.  A Google Cloud Platform (GCP) Project.
2.  **Vertex AI API** enabled in that project.
3.  Access to a model (e.g. `gemini-1.5-pro`) in Model Garden.

## Configuration (Script Properties)

Set `AUTH_MODE` to `app-owner` to avoid users needing GCP permissions, or `user` if everyone has GCP access.

| Property | Value | Notes |
| :--- | :--- | :--- |
| `MODEL_PROVIDER` | `vertex` | Required |
| `VERTEX_PROJECT_ID` | `your-gcp-project-id` | Find this in GCP Console |
| `VERTEX_LOCATION` | `us-central1` | Or your preferred region |
| `VERTEX_MODEL_ID` | `gemini-1.5-pro` | Or `gemini-1.0-pro` |
| `AUTH_MODE` | `app-owner` | Simplest setup (Runs as You) |
| `STORAGE_MODE` | `drive` | Saves chats continuously |

## Permissions
If using `AUTH_MODE="app-owner"`, ensure the account that owns the script (you) has the **Vertex AI User** IAM role in the GCP project.
