const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// 👇 Key ของคุณ
const SUPABASE_URL = 'https://souodiogtaefjuydlvvz.supabase.co'; 
const SUPABASE_KEY = 'sb_publishable_R07dC1zUMMoFuByuZKjGqA_pKHSjCh-';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// 1. ค้นหา (เหมือนเดิม)
app.get('/api/search', async (req, res) => {
    try {
        const { q } = req.query;
        const { data, error } = await supabase
            .from('reports')
            .select('*')
            .ilike('number', `%${q}%`)
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// 2. ดึงรายงาน "ของฉัน" (NEW ✨)
app.get('/api/my-reports', async (req, res) => {
    try {
        const { device_id } = req.query; // รับรหัสเครื่องมา
        const { data, error } = await supabase
            .from('reports')
            .select('*')
            .eq('device_id', device_id) // หาเฉพาะของเครื่องนี้
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// 3. แจ้งเบาะแส (Update: รับ device_id ด้วย)
app.post('/api/report', async (req, res) => {
    try {
        const { number, details, type, device_id } = req.body; // รับ device_id เพิ่ม

        // Validation (เหมือนเดิม)
        if (!number || !details || !type) return res.status(400).json({ error: 'ข้อมูลไม่ครบ' });
        if (!/^[0-9]+$/.test(number)) return res.status(400).json({ error: 'ต้องเป็นตัวเลขเท่านั้น' });
        if (!/^0[2-9]\d{7,8}$/.test(number)) return res.status(400).json({ error: 'เบอร์ไทยไม่ถูกต้อง' });
        if (/^(\d)\1+$/.test(number)) return res.status(400).json({ error: 'เบอร์เลขซ้ำกันหมด' });

        const { data, error } = await supabase
            .from('reports')
            .insert([{ number, details, type, device_id }]) // บันทึก device_id ลง DB
            .select();

        if (error) throw error;
        res.json({ message: 'Success', data });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// 4. ลบรายงาน (NEW ✨)
app.delete('/api/report/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { device_id } = req.body; // ต้องส่ง device_id มายืนยันความเป็นเจ้าของ

        // เช็คก่อนว่ารายงานนี้เป็นของคนนี้จริงไหม
        const { data: checkData } = await supabase
            .from('reports')
            .select('device_id')
            .eq('id', id)
            .single();

        if (!checkData || checkData.device_id !== device_id) {
            return res.status(403).json({ error: 'คุณไม่มีสิทธิ์ลบรายงานนี้' });
        }

        // ถ้าใช่ ก็ลบเลย
        const { error } = await supabase.from('reports').delete().eq('id', id);
        if (error) throw error;

        res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));