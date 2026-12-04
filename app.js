/* ============ DATA PRODUK ============ */
const P = [
  ["Kaos Basic Putih","Kaos","#ffffff","#e9b44c",89000,"t"],
  ["Kaos Oversize Hitam","Kaos","#222222","#e9b44c",119000,"t"],
  ["Kaos Sage Green","Kaos","#9db89a","#1f5c46",99000,"t"],
  ["Kaos Terracotta","Kaos","#c9714d","#faf7f2",99000,"t"],
  ["Longsleeve Navy","Lengan Panjang","#2b3a5c","#e9b44c",149000,"l"],
  ["Longsleeve Cream","Lengan Panjang","#efe4cd","#1f5c46",149000,"l"],
  ["Longsleeve Maroon","Lengan Panjang","#7a2a35","#faf7f2",159000,"l"],
  ["Hoodie Abu Misty","Hoodie","#b5bcc0","#1d2a24",259000,"h"],
  ["Hoodie Hitam Zip","Hoodie","#1c1c1c","#e9b44c",289000,"h"],
  ["Hoodie Olive","Hoodie","#6d7a4b","#faf7f2",269000,"h"],
  ["Hoodie Mocca","Hoodie","#8a6b52","#faf7f2",269000,"h"],
  ["Longsleeve Stripe","Lengan Panjang","#f4f1ea","#2b3a5c",169000,"l"]
];
const CATS = ["Semua","Kaos","Lengan Panjang","Hoodie"];
const FREE_SHIP_MIN = 500000;
// Saat lokal, gunakan localhost. Setelah backend online, isi URL Render di bawah ini.
// Contoh: https://nusawear-api.onrender.com (tanpa garis miring di akhir)
const BACKEND_ONLINE_URL = "https://GANTI-DENGAN-URL-BACKEND.onrender.com";
const IS_LOCAL = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const API_URL = (window.NUSA_API_URL || (IS_LOCAL
  ? "http://127.0.0.1:8000"
  : BACKEND_ONLINE_URL)).replace(/\/$/, "");

/* ============ PENYIMPANAN (localStorage) ============ */
const store = {
  get(key, def) {
    try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; }
    catch (e) { return def; }
  },
  set(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { }
  }
};

/* ============ STATE ============ */
let cur = "Semua";
let sizes = {};
let cart = store.get("nusa_cart", {});
let orders = store.get("nusa_orders", []);

/* ============ HELPER ============ */
const $ = id => document.getElementById(id);
const rp = n => "Rp " + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const pad = n => (n < 10 ? "0" + n : "" + n);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const show = (id, on) => $(id).classList.toggle("on", on);

function toast(t) {
  const e = $("toast");
  e.textContent = t; e.classList.add("on");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.classList.remove("on"), 1700);
}

/* ============ GAMBAR BAJU (SVG) ============ */
function cloth(c, a, k) {
  const body = {
    t: "M60 20L85 10Q100 26 115 10L140 20L172 52L148 66L138 56V150H62V56L52 66L28 52Z",
    l: "M60 20L85 10Q100 26 115 10L140 20L182 122L158 130L138 66V150H62V66L42 130L18 122Z",
    h: "M58 24L84 12Q100 30 116 12L142 24L184 124L160 132L140 70V152H60V70L40 132L16 124Z"
  }[k];
  const hood = k === "h"
    ? `<path d="M76 14Q100 -8 124 14Q116 34 100 36Q84 34 76 14Z" fill="${c}" stroke="#1d2a24" stroke-width="2.5"/><path d="M82 100H118V128H82Z" fill="none" stroke="#1d2a24" stroke-width="2.5" opacity=".5"/>`
    : `<path d="M85 10Q100 26 115 10" fill="none" stroke="#1d2a24" stroke-width="2.5"/>`;
  return `<svg viewBox="0 0 200 160"><path d="${body}" fill="${c}" stroke="#1d2a24" stroke-width="2.5" stroke-linejoin="round"/>${hood}<rect x="88" y="${k === "h" ? 48 : 74}" width="24" height="10" rx="3" fill="${a}"/></svg>`;
}

/* ============ KATALOG ============ */
function drawChips() {
  $("chips").innerHTML = CATS.map(c => `<button class="chip${c === cur ? " on" : ""}" data-c="${c}">${c}</button>`).join("");
}
function drawGrid() {
  $("grid").innerHTML = P.map((p, i) => {
    if (cur !== "Semua" && p[1] !== cur) return "";
    const s = sizes[i] || "M";
    const sz = ["S", "M", "L", "XL"].map(z => `<button class="${z === s ? "on" : ""}" data-s="${i}|${z}">${z}</button>`).join("");
    return `<div class="card">
      <div class="pic" style="background:${p[3]}30">${cloth(p[2], p[3], p[5])}</div>
      <small>${p[1]}</small><h3>${p[0]}</h3>
      <div class="sz">${sz}</div>
      <div class="row"><b>${rp(p[4])}</b><button class="btn" data-a="${i}">+ Keranjang</button></div>
    </div>`;
  }).join("");
}

/* ============ KERANJANG ============ */
function totals() {
  let s = 0, n = 0;
  Object.keys(cart).forEach(k => { s += cart[k] * P[k.split("|")[0]][4]; n += cart[k]; });
  return { s, n };
}
function drawCart() {
  const ks = Object.keys(cart);
  $("items").innerHTML = ks.length ? ks.map(k => {
    const [i, z] = k.split("|"), p = P[i];
    return `<div class="ci">
      <div class="t" style="background:${p[3]}30">${cloth(p[2], p[3], p[5])}</div>
      <div><b>${p[0]}</b><br>Ukuran ${z} · ${rp(p[4])}</div>
      <div class="q"><button data-m="${k}">−</button> ${cart[k]} <button data-p="${k}">+</button></div>
    </div>`;
  }).join("") : '<p style="color:var(--mut)">Keranjang masih kosong.</p>';
  const t = totals();
  $("cnt").textContent = t.n;
  $("sub").textContent = rp(t.s);
  store.set("nusa_cart", cart);
}
function openCart(on) { $("cart").classList.toggle("on", on); $("shade").classList.toggle("on", on); }

/* ============ CHECKOUT ============ */
function shipCost() { return totals().s >= FREE_SHIP_MIN ? 0 : +$("fShip").value; }
function drawSum() {
  const t = totals().s, sh = shipCost();
  $("coSum").innerHTML =
    `<div class="row"><span>Subtotal</span><span>${rp(t)}</span></div>
     <div class="row"><span>Ongkir${sh === 0 ? " (gratis)" : ""}</span><span>${rp(sh)}</span></div>
     <div class="row tot"><span>Total</span><span>${rp(t + sh)}</span></div>`;
}
function fillCustomer() {
  const c = store.get("nusa_customer", null);
  if (!c) return;
  $("fName").value = c.name; $("fTel").value = c.tel; $("fMail").value = c.mail || "";
  $("fAddr").value = c.addr; $("fCity").value = c.city; $("fZip").value = c.zip || "";
}
function validate() {
  let ok = true;
  const chk = (id, err, bad, msg) => {
    const isBad = bad($(id).value.trim());
    $(err).textContent = isBad ? msg : "";
    if (isBad) ok = false;
  };
  chk("fName", "eName", v => v.length < 3, "Isi nama lengkap");
  chk("fTel", "eTel", v => !/^(\+62|62|0)8\d{7,12}$/.test(v), "Nomor WhatsApp tidak valid");
  chk("fAddr", "eAddr", v => v.length < 10, "Alamat terlalu singkat");
  chk("fCity", "eCity", v => v.length < 3, "Isi kota");
  return ok;
}
function createOrder() {
  const d = new Date(), sh = shipCost(), t = totals().s, pay = $("fPay").value;
  const items = Object.keys(cart).map(k => {
    const [i, z] = k.split("|"), p = P[i];
    return { name: p[0], size: z, qty: cart[k], price: p[4] };
  });
  const order = {
    inv: "INV/" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "/" + Math.floor(10000 + Math.random() * 89999),
    date: d.toISOString(),
    name: $("fName").value.trim(), tel: $("fTel").value.trim(), mail: $("fMail").value.trim(),
    addr: $("fAddr").value.trim(), city: $("fCity").value.trim(), zip: $("fZip").value.trim(),
    note: $("fNote").value.trim(),
    items, sub: t, ship: sh, total: t + sh, pay,
    status: pay.indexOf("COD") === 0 ? "BAYAR SAAT TERIMA" : "MENUNGGU PEMBAYARAN"
  };
  store.set("nusa_customer", { name: order.name, tel: order.tel, mail: order.mail, addr: order.addr, city: order.city, zip: order.zip });
  return order;
}

/* ============ BUKTI TRANSAKSI ============ */
function receiptHTML(o) {
  const d = new Date(o.date);
  const lines = o.items.map(it =>
    `${esc(it.name)} (${it.size})<br>&nbsp;&nbsp;${it.qty} x ${rp(it.price)}<span style="float:right">${rp(it.qty * it.price)}</span>`).join("<br>");
  return `<hr>
  <div><b>NUSA WEAR</b><br>No. Invoice : ${o.inv}<br>Tanggal     : ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}</div><hr>
  <div>Pembeli  : ${esc(o.name)}<br>WhatsApp : ${esc(o.tel)}<br>Alamat   : ${esc(o.addr)}, ${esc(o.city)} ${esc(o.zip)}${o.note ? "<br>Catatan  : " + esc(o.note) : ""}</div><hr>
  <div>${lines}</div><hr>
  <div>Subtotal<span style="float:right">${rp(o.sub)}</span><br>Ongkir<span style="float:right">${rp(o.ship)}</span><br><b>TOTAL<span style="float:right">${rp(o.total)}</span></b></div><hr>
  <div>Pembayaran: ${o.pay}<br>Status : <b>${o.status}</b>${o.pay.indexOf("Transfer") === 0 ? "<br>Rek. BCA 123-456-7890 a.n. NUSA WEAR" : ""}</div><hr>
  <div style="text-align:center">Terima kasih sudah berbelanja!</div>`;
}
function showReceipt(o, isNew) {
  $("rcTitle").textContent = isNew ? "Pesanan Berhasil!" : "Bukti Transaksi";
  $("rcBody").innerHTML = receiptHTML(o);
  show("mReceipt", true);
}

/* ============ RIWAYAT PESANAN ============ */
function drawOrders() {
  $("ordCnt").textContent = orders.length;
  $("ordList").innerHTML = orders.length ? orders.map((o, i) => {
    const d = new Date(o.date);
    return `<div class="ord"><div class="row"><b>${o.inv}</b><span class="st">${o.status}</span></div>
      <div style="color:var(--mut);margin:4px 0">${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${o.items.reduce((a, b) => a + b.qty, 0)} barang</div>
      <div class="row"><b>${rp(o.total)}</b><button class="btn alt" data-r="${i}">Lihat bukti</button></div></div>`;
  }).join("") : '<p style="color:var(--mut);margin-top:14px">Belum ada pesanan.</p>';
}

/* ============ EVENT ============ */
document.addEventListener("click", e => {
  const d = e.target.dataset || {};
  if (d.c) { cur = d.c; drawChips(); drawGrid(); }
  if (d.s) { const [i, z] = d.s.split("|"); sizes[i] = z; drawGrid(); }
  if (d.a !== undefined) {
    const k = d.a + "|" + (sizes[d.a] || "M");
    cart[k] = (cart[k] || 0) + 1; drawCart(); toast(P[d.a][0] + " ditambahkan");
  }
  if (d.p) { cart[d.p]++; drawCart(); }
  if (d.m) { if (--cart[d.m] < 1) delete cart[d.m]; drawCart(); }
  if (d.close) show(d.close, false);
  if (d.r !== undefined) showReceipt(orders[d.r], false);
});
$("openCart").onclick = () => openCart(true);
$("closeCart").onclick = $("shade").onclick = () => openCart(false);
$("openOrders").onclick = () => { drawOrders(); show("mOrders", true); };
$("toCheckout").onclick = () => {
  if (!totals().n) { toast("Keranjang masih kosong"); return; }
  openCart(false); fillCustomer(); drawSum(); show("mCheckout", true);
};
$("fShip").onchange = drawSum;

// Checkout terhubung ke Backend API (Mock Payment)
$("pay").onclick = async () => {
  if (!validate()) return;
  const o = createOrder();
  const btn = $("pay");
  btn.disabled = true; btn.textContent = "Memproses Pembayaran...";

  try {
    const res = await fetch(`${API_URL}/api/checkout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: o.name, total: o.total, items: o.items })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Server Error");

    o.inv = data.invoice;
    o.status = "LUNAS (TERVERIFIKASI)";
    orders.unshift(o); store.set("nusa_orders", orders);
    cart = {}; drawCart(); drawOrders();
    show("mCheckout", false); showReceipt(o, true);
  } catch (err) {
    alert("Transaksi Gagal: " + err.message + "\nPeriksa koneksi backend: " + API_URL + "\nJika website dibuka dari GitHub Pages, pastikan URL backend online sudah diatur di app.js.");
  } finally {
    btn.disabled = false; btn.textContent = "Buat Pesanan";
  }
};

// Simulasi Traffic Spike
// Mencegah perilaku default tombol dan menampilkan hasil walaupun sebagian request gagal.
$("btnSpike").addEventListener("click", async (event) => {
  event.preventDefault();

  const inputUsers = Number.parseInt($("simUsers").value, 10);
  const totalUsers = Number.isFinite(inputUsers) ? inputUsers : 100;

  if (totalUsers < 1 || totalUsers > 1000) {
    $("simLog").textContent = "Masukkan jumlah pengguna antara 1 sampai 1000.";
    $("simUsers").focus();
    return;
  }

  const btn = $("btnSpike");
  let ok = 0;
  let err = 0;
  let completed = 0;
  const logs = [];
  const startedAt = performance.now();

  btn.disabled = true;
  btn.textContent = "Simulasi Berjalan...";
  $("statOk").textContent = "0";
  $("statErr").textContent = "0";
  $("statTime").textContent = "Menghitung...";
  $("simLog").textContent =
    `Mengirim ${totalUsers} request ke ${API_URL}. Jangan tutup halaman sampai selesai...`;

  const requests = Array.from({ length: totalUsers }, async (_, idx) => {
    try {
      const response = await fetch(`${API_URL}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: `User_Spike_${idx + 1}`,
          total: 119000,
          items: [{ name: "Kaos Oversize Hitam", qty: 1 }]
        })
      });

      let data = {};
      try {
        data = await response.json();
      } catch (_) {
        data = { detail: `Respons server bukan JSON (HTTP ${response.status})` };
      }

      if (response.ok) {
        ok++;
      } else {
        err++;
        if (logs.length < 12) {
          logs.push(`[GAGAL] User_${idx + 1}: ${data.detail || `HTTP ${response.status}`}`);
        }
      }
    } catch (error) {
      err++;
      if (logs.length < 12) {
        logs.push(`[KONEKSI GAGAL] User_${idx + 1}: ${error.message}`);
      }
    } finally {
      completed++;
      if (completed % 10 === 0 || completed === totalUsers) {
        $("simLog").textContent =
          `Proses: ${completed}/${totalUsers} | Sukses: ${ok} | Gagal: ${err}`;
      }
    }
  });

  try {
    await Promise.all(requests);
    const elapsed = Math.round(performance.now() - startedAt);
    $("statOk").textContent = ok;
    $("statErr").textContent = err;
    $("statTime").textContent = `${elapsed} ms`;

    $("simLog").innerHTML =
      `<b>Simulasi selesai (${totalUsers} pengguna):</b><br>` +
      `Sukses: ${ok} | Gagal: ${err}<br>` +
      (logs.length ? logs.map(line => esc(line)).join("<br>") :
        "Semua request berhasil diproses.");
  } finally {
    btn.disabled = false;
    btn.textContent = "Jalankan Traffic Spike";
  }
});

$("btnResetDb").onclick = async () => {
  const btn = $("btnResetDb");
  btn.disabled = true;
  $("simLog").textContent = "Menghubungi server untuk mereset stok...";
  try {
    const r = await fetch(`${API_URL}/api/reset`, { method: "POST" });
    const d = await r.json();
    if (!r.ok) throw new Error(d.detail || `HTTP ${r.status}`);
    toast(d.message || "Database berhasil di-reset.");
    $("statOk").textContent = "0";
    $("statErr").textContent = "0";
    $("statTime").textContent = "0 ms";
    $("simLog").textContent = d.message || "Database berhasil di-reset.";
  } catch (e) {
    $("simLog").textContent =
      `Gagal terhubung ke backend: ${e.message}. Periksa URL backend: ${API_URL}.` ;
  } finally {
    btn.disabled = false;
  }
};

$("print").onclick = () => window.print();
$("clearOrders").onclick = () => {
  if (orders.length && confirm("Hapus semua riwayat pesanan?")) { orders = []; store.set("nusa_orders", orders); drawOrders(); }
};

/* ============ INIT ============ */
if ($("simHost")) $("simHost").value = API_URL;
$("heroImg").innerHTML = cloth("#1f5c46", "#e9b44c", "h");
drawChips(); drawGrid(); drawCart(); drawOrders();
