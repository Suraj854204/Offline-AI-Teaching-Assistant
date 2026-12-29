AI Teacher (prototype)

1. Extract this zip into D:\ai-teacher so that you get D:\ai-teacher\app
2. Textbook mode: copy docs.jsonl (inside knowledge_base_v3_backup.zip) into D:\ai-teacher\app
3. Double-click app\start.bat. If the page shows an error, wait and refresh.

Backend: llama-server (llama.cpp). Frontend: index.html + app.js.
Search: keyword (BM25) only; the Kaggle version also used embeddings.
Online mode needs an OpenAI-compatible endpoint that allows browser requests. Not tested.
Keep docs.jsonl private until textbook permission is confirmed.
