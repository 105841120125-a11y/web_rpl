import asyncio
import random
import sqlite3
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = Path(__file__).with_name("nusawear_sukses.db")
order_queue = None
WORKER_COUNT = 4


class OrderReq(BaseModel):
    user: str
    total: int = Field(ge=0)
    items: list


def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA busy_timeout=30000;")
    return conn


def init_db():
    with get_db() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS produk (id INTEGER PRIMARY KEY, stok INTEGER NOT NULL)"
        )
        conn.execute(
            "INSERT INTO produk (id, stok) VALUES (1, 1000) "
            "ON CONFLICT(id) DO NOTHING"
        )


def process_order():
    # Satu perintah UPDATE bersyarat membuat pengurangan stok bersifat atomik.
    with get_db() as conn:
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
            "invoice": f"INV-OK-{random.randint(10000, 99999)}",
            "sisa_stok": remaining,
        }


async def payment_worker(queue: asyncio.Queue):
    while True:
        req, future = await queue.get()
        try:
            # Simulasi proses pembayaran tanpa memblokir event loop.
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
    order_queue = asyncio.Queue()
    workers = [
        asyncio.create_task(payment_worker(order_queue))
        for _ in range(WORKER_COUNT)
    ]
    yield
    for worker in workers:
        worker.cancel()
    await asyncio.gather(*workers, return_exceptions=True)


app = FastAPI(
    title="NUSA WEAR - Server Skalabel",
    description="Simulasi antrean transaksi, SQLite WAL, dan atomic stock update.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok", "message": "Backend NUSA WEAR aktif"}


def read_stock():
    with get_db() as conn:
        return conn.execute("SELECT stok FROM produk WHERE id = 1").fetchone()[0]


@app.get("/api/stock")
async def stock():
    return {"stok": await asyncio.to_thread(read_stock)}


@app.post("/api/reset")
async def reset():
    try:
        with get_db() as conn:
            conn.execute(
                "INSERT INTO produk (id, stok) VALUES (1, 1000) "
                "ON CONFLICT(id) DO UPDATE SET stok = excluded.stok"
            )
        return {"message": "Database skalabel di-reset (stok tersedia = 1000)."}
    except sqlite3.Error as exc:
        raise HTTPException(status_code=500, detail=f"Gagal reset database: {exc}")


@app.post("/api/checkout")
async def checkout_sukses(req: OrderReq):
    if order_queue is None:
        raise HTTPException(status_code=503, detail="Server sedang memulai.")
    loop = asyncio.get_running_loop()
    future = loop.create_future()
    await order_queue.put((req, future))
    try:
        result = await future
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Gagal memproses transaksi: {exc}")
    if result["status"] == "habis":
        raise HTTPException(status_code=400, detail="Stok habis.")
    return result


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server_sukses:app", host="127.0.0.1", port=8000, reload=False)
