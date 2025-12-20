// backend/server.js
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();

// ---------- CORS ----------
const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:5173",
  "https://bid-submitareport.netlify.app",
];

app.use(
  cors({
    origin: function (origin, cb) {
      if (!origin) return cb(null, true);
      if (allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error("CORS blocked: " + origin));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Device-Id"],
  })
);

app.use(express.json());

// ---------- ENV ----------
const SUPABASE_URL = (process.env.SUPABASE_URL || "").trim();
const SUPABASE_KEY = (process.env.SUPABASE_KEY || "").trim();

function looksLikeHttpUrl(url) {
  return /^https?:\/\/.+/i.test(url);
}

// ไม่ให้ server ล้มตอน env ผิด
let supabase = null;
if (looksLikeHttpUrl(SUPABASE_URL) && SUPABASE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
} else {
  console.error("❌ Supabase env invalid.");
  console.error("   SUPABASE_URL must be https://<project-ref>.supabase.co");
  console.error("   SUPABASE_KEY must be anon/service_role key (JWT)");
}

function getSupabaseOrFail(res) {
  if (!supabase) {
    res.status(500).json({
      error:
        "Supabase is not configured. Check SUPABASE_URL (.supabase.co) and SUPABASE_KEY (anon/service_role).",
    });
    return null;
  }
  return supabase;
}

// ---------- Health check ----------
app.get("/", (req, res) => res.send("API is running ✅"));
app.get("/health", (req, res) =>
  res.json({
    ok: true,
    supabaseConfigured: !!supabase,
    port: process.env.PORT || 5000,
  })
);

// ---------- Search ----------
app.get("/api/search", async (req, res) => {
  const sb = getSupabaseOrFail(res);
  if (!sb) return;

  try {
    const q = (req.query.q || "").toString().trim();
    if (!q) return res.json([]);

    const { data, error } = await sb
      .from("reports")
      .select("*")
      .or(`number.ilike.%${q}%,name.ilike.%${q}%`)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json(data || []);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ---------- Create report ----------
app.post("/api/report", async (req, res) => {
  const sb = getSupabaseOrFail(res);
  if (!sb) return;

  try {
    const { name, number, type, details, detail, device_id } = req.body || {};

    // รองรับทั้ง details และ detail
    const finalDetails = (details ?? detail ?? "").toString().trim();

    if (!name || !number || !type) {
      return res.status(400).json({
        error: "Missing required fields: name, number, type",
      });
    }

    const payload = {
      name: String(name).trim(),
      number: String(number).trim(),
      type: String(type).trim(),
      details: finalDetails,
      device_id: device_id ? String(device_id) : null,
    };

    const { data, error } = await sb
      .from("reports")
      .insert([payload])
      .select("*")
      .single();

    if (error) throw error;

    return res.json({ message: "saved", data });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ---------- List my reports ----------
app.get("/api/my-reports", async (req, res) => {
  const sb = getSupabaseOrFail(res);
  if (!sb) return;

  try {
    const device_id = (req.query.device_id || "").toString().trim();
    if (!device_id) return res.status(400).json({ error: "device_id is required" });

    const { data, error } = await sb
      .from("reports")
      .select("*")
      .eq("device_id", device_id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json(data || []);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ---------- Delete ----------
app.delete("/api/report/:id", async (req, res) => {
  const sb = getSupabaseOrFail(res);
  if (!sb) return;

  try {
    const { id } = req.params;

    // บาง proxy ไม่ชอบ body ใน DELETE -> รองรับหลายทาง
    const device_id =
      (req.body && req.body.device_id) ||
      (req.query && req.query.device_id) ||
      req.headers["x-device-id"];

    if (!id) return res.status(400).json({ error: "id is required" });
    if (!device_id) return res.status(400).json({ error: "device_id is required" });

    const { error } = await sb
      .from("reports")
      .delete()
      .eq("id", id)
      .eq("device_id", String(device_id));

    if (error) throw error;

    return res.json({ message: "deleted" });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ---------- Listen ----------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
