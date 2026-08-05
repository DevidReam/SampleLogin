# SampleLogin
sample testing login

## Running locally

1. Install dependencies:

```bash
npm install
```

2. Start the backend server:

```bash
npm start
```

3. Open the app in your browser:

```text
http://localhost:3000/
```

## GitHub Pages and remote backend

This project uses a Node backend for login/signup and SQL access.
GitHub Pages can only host static files and cannot run `server.js` or read `dotenv.env`.

To use the same app on GitHub Pages, you need a separate hosted backend.

### How to configure

1. Deploy `server.js` to a Node-capable host.
2. Set the backend URL in `config.js`:

```js
window.BACKEND_URL = 'https://your-backend-host.com';
```

3. Keep `config.js` and `script.js` in the repo so the frontend can call the remote API.

## Notes

- `dotenv.env` is only used by the backend server.
- `DB_SERVER`, `DB_USER`, `DB_PASSWORD`, and other database settings must be set on the host running `server.js`.
- If you want, I can help you prepare a hosted deployment for the Node backend.
