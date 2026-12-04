import random
import sqlite3
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = Path(__file__).with_name("nusawear_gagal.db")

app = FastAPI(title="NUSA WEAR - Server Awal (Non-Skalabel)")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def init_db():
    with sqlite3.connect(DB_PATH, timeout=5.0) as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS produk (id INTEGER PRIMARY KEY, stok INTEGER NOT NULL)"
        )
        conn.execute(
            "INSERT INTO produk (id, stok) VALUES (1, 1000) "
            "ON CONFLICT(id) DO NOTHING"
        )


init_db()


class OrderReq(BaseModel):
    user: str
    total: int = Field(ge=0)
    items: list


@app.get("/api/health")
def health():
    return {"status": "ok", "message": "Backend NUSA WEAR aktif (mode gagal)"}


@app.get("/api/stock")
def stock():
    conn = sqlite3.connect(DB_PATH, timeout=5.0)
    try:
        row = conn.execute("SELECT stok FROM produk WHERE id=1").fetchone()
        return {"stok": row[0] if row else 0}
    finally:
        conn.close()


@app.post("/api/reset")
def reset():
    with sqlite3.connect(DB_PATH, timeout=5.0) as conn:
        conn.execute(
            "INSERT INTO produk (id, stok) VALUES (1, 1000) "
            "ON CONFLICT(id) DO UPDATE SET stok = excluded.stok"
        )
    return {"message": "Database mode gagal di-reset (stok tersedia = 1000)."}


@app.post("/api/checkout")
def checkout_gagal(req: OrderReq):
    conn = None
    try:
        # Sengaja dibuat sinkron dengan timeout singkat untuk memperlihatkan masalah skalabilitas.
        conn = sqlite3.connect(DB_PATH, timeout=0.05)
        cur = conn.cursor()

        # Transaksi mengambil kunci tulis lebih dulu dan menahannya selama
        # pemrosesan pembayaran. Request lain yang datang bersamaan tidak bisa
        # menulis dan akan timeout (Database Locked).
        cur.execute("BEGIN IMMEDIATE")

        stok_row = cur.execute("SELECT stok FROM produk WHERE id=1").fetchone()
        if not stok_row or stok_row[0] <= 0:
            conn.rollback()
            raise HTTPException(status_code=400, detail="Stok habis.")

        time.sleep(0.15)  # simulasi proses pembayaran yang lambat

        cur.execute("UPDATE produk SET stok = ? WHERE id=1", (stok_row[0] - 1,))
        conn.commit()
        return {
            "invoice": f"INV-FAIL-{random.randint(10000, 99999)}",
            "sisa_stok": stok_row[0] - 1,
        }
    except sqlite3.OperationalError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Database Locked / Timeout ({exc})",
        )
    finally:
        if conn is not None:
            conn.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server_gagal:app", host="127.0.0.1", port=8000, reload=False)
