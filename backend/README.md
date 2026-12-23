# EROS backend

Skeleton only. It answers `GET /health`. The API contract to build is in `../docs/ARCHITECTURE.md`.

```powershell
python -m uv sync
python -m uv run uvicorn app.main:app --port 8000
python -m uv run ruff check .
```
