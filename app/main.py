from contextlib import asynccontextmanager, closing
from datetime import datetime, timezone
import io
import os
from pathlib import Path
import sqlite3
from typing import Literal
from uuid import UUID, uuid4
from zipfile import ZIP_DEFLATED, ZipFile

from fastapi import FastAPI, HTTPException, Response
from fastapi.responses import FileResponse, HTMLResponse
from .warehouse import warehouse_html, lab_html
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
DB = Path(os.getenv("STUDIO_DB", ROOT / "data/studio.sqlite3"))


class Scene(BaseModel):
    title: str
    caption: str
    duration: float = Field(ge=1, le=30)
    kind: Literal["2d", "3d", "image"]
    angle: float = Field(default=50, ge=0, le=100)
    color: str = Field(default="#b4df86", pattern=r"^#[0-9a-fA-F]{6}$")
    image: str = Field(default="", pattern=r"^(?:$|data:image/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$)")


class Project(BaseModel):
    title: str
    scenes: list[Scene] = Field(min_length=1, max_length=30)


@asynccontextmanager
async def lifespan(app: FastAPI):
    DB.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("""CREATE TABLE IF NOT EXISTS projects
                   (id TEXT PRIMARY KEY, title TEXT, created_at TEXT, document TEXT)""")
    yield


app = FastAPI(title="映作 AI 视觉工作室", lifespan=lifespan)


@app.get("/", include_in_schema=False)
def studio():
    return FileResponse(ROOT / "app/static/index.html")


@app.get("/api/projects")
def versions():
    with closing(sqlite3.connect(DB)) as db:
        db.row_factory = sqlite3.Row
        rows = db.execute("SELECT id, title, created_at FROM projects ORDER BY created_at DESC")
        return [dict(row) for row in rows]


@app.post("/api/projects", status_code=201)
def save(project: Project):
    project_id = str(uuid4())
    now = datetime.now(timezone.utc).isoformat()
    with closing(sqlite3.connect(DB)) as db, db:
        db.execute("INSERT INTO projects VALUES (?, ?, ?, ?)",
                   (project_id, project.title, now, project.model_dump_json()))
    return {"id": project_id, "title": project.title, "created_at": now}


@app.get("/api/projects/{project_id}", response_model=Project)
def load(project_id: UUID):
    with closing(sqlite3.connect(DB)) as db:
        row = db.execute("SELECT document FROM projects WHERE id = ?", (str(project_id),)).fetchone()
    if row is None:
        raise HTTPException(404, "项目版本不存在")
    return Project.model_validate_json(row[0])


@app.get("/aisdk-threejs-starter.zip", include_in_schema=False)
def starter():
    source = ROOT / "examples/aisdk-threejs-starter"
    buffer = io.BytesIO()
    with ZipFile(buffer, "w", ZIP_DEFLATED) as archive:
        for path in source.rglob("*"):
            relative = path.relative_to(source)
            if path.is_file() and not any(part.startswith(".env") or part in
                    {".git", "node_modules", ".next"} for part in relative.parts):
                archive.write(path, str(relative))
    return Response(buffer.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition": 'attachment; filename="aisdk-threejs-starter.zip"'})

@app.get("/robot-lab", response_class=HTMLResponse, include_in_schema=False)
def robot_lab():
    return lab_html()


@app.get("/warehouse", response_class=HTMLResponse, include_in_schema=False)
def warehouse():
    return warehouse_html()
