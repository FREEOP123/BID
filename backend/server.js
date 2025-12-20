// backend/server.js
const express = require("express");
const cors = require("cors");
const { createClient } = require("@supabase/supabase-js");
require("dotenv").config();

const app = express();

/**
 * CORS:
 * - ถ้าเรียก API ตรงจาก browser (ไม่ได้ผ่าน Netlify redirect) จะต้องผ่าน CORS
 * - ถ้าเรียกผ่าน Netlify /api/* (redirect) ส่วนใหญ่ CORS จะไม่ใช่ปัญหา
 */
const allowlist = [
  /^http:\/\/localhost:\d+$/,          // localhost ทุกพอร์ต
  /^https:\/\/.*\.netlify\.app$/,      // netlify ทุกซับโดเมน (รวม deploy-preview)
];

app.use(
  cors({
    origin: function (origin, cb) {
      if (!origin) return cb(null, true); // curl/postman/Server-to-server
      const ok = allowlist.some((re) => re.test(origin));
      if (ok) return cb(null, true);
      return cb(new Error("CORS blocked: " + origin));
    },
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json());

// ---------- ENV ----------
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ Missing SUPABASE_URL or SUPABASE_KEY in environment variables.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ---------- Health check ----------
app.get("/", (req, res) => {
  res.send("API is running ✅");
});

// ---------- Search (GET /api/search?q=xxx) ----------
app.get("/api/search", async (req, res) => {
  try {
    const q = (req.query.q || "").toString().trim();
    if (!q) return res.json([]);

    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .or(`number.ilike.%${q}%,name.ilike.%${q}%,details.ilike.%${q}%`)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return res.json(data || []);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ---------- Create report (POST /api/report) ----------
app.post("/api/report", async (req, res) => {
  try {
    const { name, number, type, details, device_id } = req.body || {};

    if (!number || !type || !details) {
      return res.status(400).json({
        error: "Missing required fields: number, type, details",
      });
    }

    const payload = {
      name: name ? String(name).trim() : "",
      number: String(number).trim(),
      type: String(type).trim(),
      details: String(details).trim(), // ✅ ใช้ details ให้ตรงกับ frontend/DB
      device_id: device_id ? String(device_id) : null,
    };

    const { data, error } = await supabase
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

// ---------- List my reports (GET /api/my-reports?device_id=xxx) ----------
app.get("/api/my-reports", async (req, res) => {
  try {
    const device_id = (req.query.device_id || "").toString().trim();
    if (!device_id) return res.status(400).json({ error: "device_id is required" });

    const { data, error } = await supabase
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

// ---------- Delete (DELETE /api/report/:id) ----------
app.delete("/api/report/:id", async (req, res) => {
  try {
    const { id } = req.params;

    // ✅ รองรับทั้ง body และ query (กัน proxy บางตัวไม่ส่ง body ของ DELETE)
    const device_id =
      (req.body && req.body.device_id) ||
      (req.query && req.query.device_id);

    if (!id) return res.status(400).json({ error: "id is required" });
    if (!device_id) return res.status(400).json({ error: "device_id is required" });

    const { error } = await supabase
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

// ---------- Listen (Render ต้องใช้ process.env.PORT) ----------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
