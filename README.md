# non-ghastly chat

Minimal chat UI for the FastAPI `/generate` endpoint running in a Kaggle notebook,
exposed publicly via a Cloudflare quick tunnel.

## How it works

1. In Kaggle: run the model server, then start the tunnel -
   an `https://....trycloudflare.com` URL is printed.
2. Open this hosted page and paste the tunnel URL into the top bar.
   `/generate` is appended automatically if missing. The URL is remembered
   in the browser (localStorage), so it only needs re-entering when the
   tunnel URL changes.
3. Chat. Requests POST `{ prompt, max_new_tokens, temperature }` to the endpoint.

- System prompt and temperature (0.3) are constants at the top of `app.js`.
- No penalty parameters are sent.

## Deploy (Render)

1. Render -> New -> Static Site -> connect this repo.
2. Build command: (empty). Publish directory: `.`
