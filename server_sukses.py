import asyncio
import os
import sqlite3
import uuid
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

# Render menyediakan PORT secara otomatis. Database SQLite disimpan di folder aplikasi.
DB_PATH = Path(os.getenv("DB_PATH", Path(__file__).with_name("nusawear_sukses.db")))
WORKER_COUNT = int(os.getenv("WORKER_COUNT", "4"))
QUEUE_LIMIT = int(os.getenv("QUEUE_LIMIT", "2000"))
order_queue = None


class OrderReq(BaseModel):
    user: str = Field(min_length=1, max_length=120)
    total: int = Field(ge=0)
    items: list = Field(min_length=1)


@contextmanager
def db_connection():
    """Membuka koneksi SQLite dan selalu menutupnya setelah transaksi."""
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.execute("PRAGMA busy_timeout=30000")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with db_connection() as conn:
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS produk (id INTEGER PRIMARY KEY, stok INTEGER NOT NULL CHECK(stok >= 0))"
        )
        conn.execute(
            "INSERT INTO produk (id, stok) VALUES (1, 1000) ON CONFLICT(id) DO NOTHING"
        )


def process_order():
    # Stok ini adalah stok simulasi bersama untuk demonstrasi skalabilitas.
    with db_connection() as conn:
        cur = conn.execute(
            "UPDATE produk SET stok = stok - 1 WHERE id = 1 AND stok > 0"
        )
        if cur.rowcount == 0:
            return {"status": "habis"}
        remaining = conn.execute(
            "SELECT stok FROM produk WHERE id = 1"
        ).fetchone()[0]
        return {
            "status": "ok",
            "invoice": "INV-OK-" + uuid.uuid4().hex[:10].upper(),
            "sisa_stok": remaining,
        }


async def payment_worker(queue: asyncio.Queue):
    while True:
        req, future = await queue.get()
        try:
            # Jeda kecil untuk merepresentasikan proses transaksi.
            await asyncio.sleep(0.01)
            result = await asyncio.to_thread(process_order)
            if not future.done():
                future.set_result(result)
        except Exception as exc:
            if not future.done():
                future.set_exception(exc)
        finally:
            queue.task_done()


@asynccontextmanager
async def lifespan(app: FastAPI):
    global order_queue
    init_db()
    order_queue = asyncio.Queue(maxsize=QUEUE_LIMIT)
    workers = [asyncio.create_task(payment_worker(order_queue)) for _ in range(WORKER_COUNT)]
    yield
    for worker in workers:
        worker.cancel()
    await asyncio.gather(*workers, return_exceptions=True)


app = FastAPI(
    title="NUSA WEAR - Backend Skalabilitas",
    description="Demo antrean transaksi, worker, SQLite WAL, dan pengurangan stok atomik.",
    lifespan=lifespan,
)

# Atur FRONTEND_ORIGINS di Render bila ingin membatasi asal permintaan.
# Contoh: https://username.github.io,https://username.github.io/web_rpl
origins_env = os.getenv("FRONTEND_ORIGINS", "*")
allowed_origins = [x.strip() for x in origins_env.split(",") if x.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.get("/")
async def root():
    return {"service": "NUSA WEAR API", "status": "online", "docs": "/docs"}


@app.get("/api/health")
async def health():
    # Cek DB juga agar health check memastikan database dapat dibaca.
    def check_db():
        with db_connection() as conn:
            conn.execute("SELECT 1").fetchone()
    await asyncio.to_thread(check_db)
    return {"status": "ok", "message": "Backend NUSA WEAR aktif"}


def read_stock():
    with db_connection() as conn:
        row = conn.execute("SELECT stok FROM produk WHERE id = 1").fetchone()
        return row[0] if row else 0


@app.get("/api/stock")
async def stock():
    return {"stok": await asyncio.to_thread(read_stock)}


@app.post("/api/reset")
async def reset():
    try:
        def do_reset():
            with db_connection() as conn:
                conn.execute(
                    "INSERT INTO produk (id, stok) VALUES (1, 1000) "
                    "ON CONFLICT(id) DO UPDATE SET stok = excluded.stok"
                )
        await asyncio.to_thread(do_reset)
        return {"message": "Database di-reset. Stok simulasi tersedia = 1000."}
    except sqlite3.Error as exc:
        raise HTTPException(status_code=500, detail=f"Gagal reset database: {exc}")


@app.post("/api/checkout")
async def checkout(req: OrderReq):
    if order_queue is None:
        raise HTTPException(status_code=503, detail="Server sedang memulai.")
    loop = asyncio.get_running_loop()
    future = loop.create_future()
    try:
        order_queue.put_nowait((req, future))
    except asyncio.QueueFull:
        raise HTTPException(status_code=503, detail="Antrean sedang penuh. Silakan coba lagi.")
    try:
        result = await future
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gagal memproses transaksi: {exc}")
    if result["status"] == "habis":
        raise HTTPException(status_code=400, detail="Stok habis.")
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server_sukses:app", host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
