const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const SUPABASE_URL = 'https://souodiogtaefjuydlvvz.supabase.co'; 
const SUPABASE_KEY = 'sb_publishable_R07dC1zUMMoFuByuZKjGqA_pKHSjCh-';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ค้นหา (หาได้ทั้งชื่อและเบอร์)
app.get('/api/search', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) return res.json([]);

        const { data, error } = await supabase
            .from('reports')
            .select('*')
            .or(`number.ilike.%${q}%,name.ilike.%${q}%`) 
            .order('created_at', { ascending: false });

        if (error) throw error;
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ดึงข้อมูล "ของฉัน"
app.get('/api/my-reports', async (req, res) => {
    try {
        const { device_id } = req.query;
        const { data, error } = await supabase
            .from('reports')
            .select('*')
            .eq('device_id', device_id)
            .order('created_at', { ascending: false });
        if (error) throw error;
        res.json(data);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// แจ้งเบาะแส (รองรับชื่อและเบอร์ทุกรูปแบบ)
app.post('/api/report', async (req, res) => {
    try {
        const { number, details, type, device_id, name } = req.body;
        if (!number || !details) {
            return res.status(400).json({ error: 'กรุณากรอกข้อมูลให้ครบ' });
        }
        const { data, error } = await supabase
            .from('reports')
            .insert([{ number, details, type, device_id, name: name || 'ไม่ระบุชื่อ' }])
            .select();
        if (error) throw error;
        res.json({ message: 'Success', data });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ลบรายงาน
app.delete('/api/report/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { device_id } = req.body;
        const { error } = await supabase.from('reports').delete().eq('id', id).eq('device_id', device_id);
        if (error) throw error;
        res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));