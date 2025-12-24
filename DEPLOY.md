# Deployment Guide

## Environment Variables

Ensure the following environment variables are set in your production environment (e.g., Render, Vercel, Railway, or `.env` file).

### Application Config
- `NODE_ENV`: Set to `production`
- `PORT`: (Optional) Defaults to 5001
- `CLIENT_URL`: The URL of your frontend (e.g., `https://www.getcamped.com`). Used for email links.
- `DEFAULT_ALLOWED_ORIGINS`: Comma-separated list of allowed CORS origins (e.g., `https://www.getcamped.com`).

### Database
- `DB_USER`: Database username
- `DB_PASSWORD`: Database password
- `DB_HOST`: Database host address
- `DB_NAME`: Database name
- `DB_PORT`: Database port (default 5432)

### Zoho CRM Integration
- `ZOHO_CLIENT_ID`: Your Zoho CRM Client ID
- `ZOHO_CLIENT_SECRET`: Your Zoho CRM Client Secret
- `ZOHO_REFRESH_TOKEN`: Your Zoho CRM Refresh Token

### API Keys
- **Important**: The system does NOT create a default API key in production. 
- You must run the creation script manually on the server or via a one-off command:
  ```bash
  node scripts/create-api-key.js --website "Production" --origin "https://www.getcamped.com" --rate 1000
  ```
