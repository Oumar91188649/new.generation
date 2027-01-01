import os, sqlite3, secrets, hashlib, hmac
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, HttpUrl

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "uploads"
DATA_DIR.mkdir(exist_ok=True)
DB_PATH = BASE_DIR / "new_generation.db"
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "ChangeMoi123!")
APP_SECRET = os.getenv("APP_SECRET", "change-this-secret-before-production")
FRONTEND_ORIGINS = os.getenv("FRONTEND_ORIGINS", "*").split(",")

app = FastAPI(title="NEW GENERATION API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=FRONTEND_ORIGINS, allow_credentials=False, allow_methods=["*"], allow_headers=["*"])
app.mount("/uploads", StaticFiles(directory=DATA_DIR), name="uploads")
security = HTTPBearer(auto_error=False)

def db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with db() as c:
        c.executescript("""
        CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,position TEXT,number TEXT,bio TEXT,photo_url TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS videos(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,url TEXT NOT NULL,description TEXT);
        CREATE TABLE IF NOT EXISTS trainings(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,schedule TEXT,details TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT,audience TEXT,content TEXT NOT NULL,created_at TEXT NOT NULL);
        """)
init_db()

def make_token():
    raw = secrets.token_urlsafe(32)
    digest = hmac.new(APP_SECRET.encode(), raw.encode(), hashlib.sha256).hexdigest()
    return raw + "." + digest

def require_admin(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security)):
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(401, "Connexion administrateur requise.")
    try:
        raw, supplied = credentials.credentials.rsplit(".", 1)
        expected = hmac.new(APP_SECRET.encode(), raw.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(supplied, expected):
            raise ValueError()
    except Exception:
        raise HTTPException(401, "Session administrateur invalide. Reconnectez-vous.")
    return True

class LoginData(BaseModel):
    password: str
class VideoData(BaseModel):
    title: str
    url: HttpUrl
    description: str = ""
class TrainingData(BaseModel):
    title: str
    schedule: str = ""
    details: str
class MessageData(BaseModel):
    audience: str = ""
    content: str

def rows(table):
    with db() as c:
        return [dict(r) for r in c.execute(f"SELECT * FROM {table} ORDER BY id DESC").fetchall()]
def insert(table, fields, values):
    with db() as c:
        cur=c.execute(f"INSERT INTO {table} ({fields}) VALUES ({','.join('?' for _ in values)})", values)
        return cur.lastrowid
def delete_item(table, item_id):
    with db() as c:
        cur=c.execute(f"DELETE FROM {table} WHERE id=?", (item_id,))
        if cur.rowcount == 0: raise HTTPException(404, "Élément introuvable.")
    return {"ok": True}

@app.get("/")
def root():
    return {"app":"NEW GENERATION","message":"API opérationnelle","docs":"/docs"}

@app.get("/api/health")
def health():
    return {"status":"ok","app":"NEW GENERATION"}

@app.post("/api/admin/login")
def login(data: LoginData):
    if not hmac.compare_digest(data.password, ADMIN_PASSWORD):
        raise HTTPException(401, "Mot de passe incorrect.")
    return {"access_token": make_token(), "token_type":"bearer"}

@app.get("/api/players")
def get_players(): return rows("players")

@app.post("/api/players")
async def add_player(name: str = Form(...), position: str = Form(""), number: str = Form(""), bio: str = Form(""), photo: UploadFile = File(...), _: bool = Depends(require_admin)):
    if not photo.content_type or not photo.content_type.startswith("image/"):
        raise HTTPException(400, "Le fichier doit être une image.")
    content = await photo.read()
    if len(content) > 5 * 1024 * 1024: raise HTTPException(400, "Photo trop volumineuse (maximum 5 Mo).")
    ext = Path(photo.filename or "photo.jpg").suffix.lower()
    if ext not in [".jpg",".jpeg",".png",".webp"]: ext=".jpg"
    filename=f"player_{secrets.token_hex(12)}{ext}"
    (DATA_DIR/filename).write_bytes(content)
    item_id=insert("players","name,position,number,bio,photo_url",(name,position,number,bio,f"/uploads/{filename}"))
    return {"id":item_id,"ok":True}

@app.delete("/api/players/{item_id}")
def remove_player(item_id:int,_:bool=Depends(require_admin)): return delete_item("players",item_id)

@app.get("/api/videos")
def get_videos(): return rows("videos")
@app.post("/api/videos")
def add_video(data:VideoData,_:bool=Depends(require_admin)):
    item_id=insert("videos","title,url,description",(data.title,str(data.url),data.description))
    return {"id":item_id,"ok":True}
@app.delete("/api/videos/{item_id}")
def remove_video(item_id:int,_:bool=Depends(require_admin)): return delete_item("videos",item_id)

@app.get("/api/trainings")
def get_trainings(): return rows("trainings")
@app.post("/api/trainings")
def add_training(data:TrainingData,_:bool=Depends(require_admin)):
    item_id=insert("trainings","title,schedule,details",(data.title,data.schedule,data.details))
    return {"id":item_id,"ok":True}
@app.delete("/api/trainings/{item_id}")
def remove_training(item_id:int,_:bool=Depends(require_admin)): return delete_item("trainings",item_id)

@app.get("/api/messages")
def get_messages(): return rows("messages")
@app.post("/api/messages")
def add_message(data:MessageData,_:bool=Depends(require_admin)):
    item_id=insert("messages","audience,content,created_at",(data.audience,data.content,datetime.now(timezone.utc).isoformat()))
    return {"id":item_id,"ok":True}
@app.delete("/api/messages/{item_id}")
def remove_message(item_id:int,_:bool=Depends(require_admin)): return delete_item("messages",item_id)
