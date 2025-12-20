'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';

type ReportRow = {
  id: number | string;
  name?: string | null;
  number?: string | null;
  type?: string | null;
  detail?: string | null;   // ✅ ใช้ field นี้ตาม backend
  details?: string | null;  // เผื่อของเก่าใน DB
  created_at?: string | null;
};

export default function Home() {
  // ✅ ถ้า .env.local มี NEXT_PUBLIC_API_BASE_URL=http://localhost:5000 -> local จะยิงไป backend ตรง
  // ✅ ถ้า Netlify ไม่ตั้งค่านี้ -> จะใช้ "" -> เรียก /api/... ให้ Netlify redirect ไป Render
  const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');

  const [search, setSearch] = useState('');
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [form, setForm] = useState({ number: '', details: '', type: 'call', name: '' });
  const [deviceId, setDeviceId] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  useEffect(() => {
    // กัน SSR/Build error + สร้าง device id
    try {
      let id = localStorage.getItem('fraud_guard_id');
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem('fraud_guard_id', id);
      }
      setDeviceId(id);
    } catch {
      // ignore
    }
  }, []);

  const handleSearch = async () => {
    const q = search.trim();
    if (!q) return;

    setLoadingSearch(true);
    try {
      const res = await axios.get(`${API_BASE}/api/search?q=${encodeURIComponent(q)}`, {
        timeout: 15000,
      });
      setReports(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      alert('❌ เชื่อมต่อ Server ไม่ได้');
      setReports([]);
    } finally {
      setLoadingSearch(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.number.trim() || !form.details.trim()) {
      alert('⚠️ กรุณากรอกหมายเลขและรายละเอียด');
      return;
    }

    try {
      // ✅ backend รับ key = detail (ไม่ใช่ details)
      await axios.post(
        `${API_BASE}/api/report`,
        {
          name: form.name,
          number: form.number,
          type: form.type,
          detail: form.details, // ✅ ตรง backend
          device_id: deviceId,
        },
        { timeout: 15000 }
      );

      alert('✅ บันทึกสำเร็จ!');
      setForm({ number: '', details: '', type: 'call', name: '' });
    } catch (err: any) {
      alert(`❌ ${err?.response?.data?.error || 'เกิดข้อผิดพลาด'}`);
    }
  };

  return (
    <div className="bg-white min-h-screen py-12 px-4 text-slate-900 font-sans">
      <div className="max-w-6xl mx-auto text-center">
        <h2 className="text-6xl font-black text-red-700 mb-4 tracking-tighter">FraudAlert</h2>
        <p className="text-xl text-slate-800 font-bold mb-10 max-w-2xl mx-auto">
          ตรวจสอบเบาะแส มิจฉาชีพ ชื่อบัญชีโกง หรือเบอร์โทรศัพท์เสี่ยง <br />
          <span className="text-red-600 underline">เตือนภัยสังคม รู้เท่าทันทันที</span>
        </p>

        {/* ส่วนค้นหา */}
        <div className="flex justify-center items-center gap-3 mb-10">
          <input
            className="w-full max-w-lg border-4 border-slate-900 p-4 rounded-full text-xl font-bold text-slate-900 outline-none"
            placeholder="🔍 ค้นหาเบอร์, ชื่อ หรือเลขบัญชี..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={handleSearch}
            className="bg-slate-900 text-white px-8 py-5 rounded-full font-black text-xl hover:bg-red-700 transition-all shadow-xl"
            disabled={loadingSearch}
          >
            {loadingSearch ? 'กำลังค้นหา...' : 'ค้นหา'}
          </button>
        </div>

        {/* ผลการค้นหา */}
        {reports.length > 0 && (
          <div className="mb-20 text-left bg-slate-100 p-8 rounded-3xl border-2 border-slate-300">
            <h3 className="text-2xl font-black mb-6 border-b-4 border-red-600 inline-block text-slate-900">
              ผลการตรวจสอบ ({reports.length})
            </h3>

            <div className="grid gap-4 text-slate-900">
              {reports.map((r) => {
                const detailText = (r.detail ?? r.details ?? '').toString();
                return (
                  <div key={String(r.id)} className="bg-white p-6 rounded-2xl border-2 border-slate-900 shadow-md">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-black text-red-600 uppercase">{r.type || '-'}</p>
                        <h4 className="text-3xl font-black my-1">{r.number || '-'}</h4>
                        <p className="text-xl font-bold text-slate-800">ชื่อ: {r.name || '-'}</p>
                      </div>
                      <span className="text-slate-500 font-bold">
                        {r.created_at ? new Date(r.created_at).toLocaleDateString('th-TH') : ''}
                      </span>
                    </div>

                    <p className="mt-4 text-slate-900 text-lg font-medium bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300 italic">
                      &quot; {detailText} &quot;
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-20">
          <div className="bg-blue-50 p-8 rounded-3xl border-4 border-blue-600 text-left">
            <h4 className="text-2xl font-black text-blue-700 mb-2">📊 รายงานล่าสุด</h4>
            <p className="font-bold text-slate-800 text-lg">รายการแจ้งเบาะแสที่ถูกรายงานเข้ามาใหม่</p>
          </div>
          <div className="bg-green-50 p-8 rounded-3xl border-4 border-green-600 text-left">
            <h4 className="text-2xl font-black text-green-700 mb-2">🛡️ แจ้งได้อิสระ</h4>
            <p className="font-bold text-slate-800 text-lg">รองรับการแจ้งชื่อ-นามสกุล หรือ ID ต่างๆ ได้ทุกรูปแบบ</p>
          </div>
          <div className="bg-yellow-50 p-8 rounded-3xl border-4 border-yellow-600 text-left">
            <h4 className="text-2xl font-black text-yellow-700 mb-2">🔍 ค้นหาครอบคลุม</h4>
            <p className="font-bold text-slate-800 text-lg">ค้นหาได้ทันทีเพียงกรอกตัวเลขหรือชื่อที่ต้องการ</p>
          </div>
        </div>

        {/* ฟอร์มแจ้งเบาะแส */}
        <div id="report-form" className="bg-slate-900 py-20 rounded-[3rem] px-6">
          <div className="max-w-xl mx-auto text-left bg-white p-10 rounded-[2rem] border-t-[12px] border-red-600">
            <h2 className="text-4xl font-black text-slate-900 mb-8">📢 แจ้งเบาะแสใหม่</h2>

            <div className="space-y-6">
              <div>
                <label className="block text-xl font-black text-slate-800 mb-2">
                  ชื่อมิจฉาชีพ / ชื่อบัญชี (ไทย-อังกฤษ)
                </label>
                <input
                  className="w-full border-4 border-slate-300 p-4 rounded-2xl text-lg font-bold text-slate-900 outline-none"
                  placeholder="ระบุชื่อ..."
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xl font-black text-slate-800 mb-2">เบอร์โทร / เลขบัญชี / ID ต่างๆ</label>
                <input
                  className="w-full border-4 border-slate-300 p-4 rounded-2xl text-2xl font-black text-red-600 outline-none"
                  placeholder="ระบุหมายเลข..."
                  value={form.number}
                  onChange={(e) => setForm({ ...form, number: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xl font-black text-slate-800 mb-2">ประเภท</label>
                <select
                  className="w-full border-4 border-slate-300 p-4 rounded-2xl text-lg font-black bg-white text-slate-900 outline-none"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="call">📞 แก๊งคอลเซ็นเตอร์</option>
                  <option value="shop">📦 โกงขายของออนไลน์</option>
                  <option value="bank">🏦 บัญชีม้า / เลขบัญชีโกง</option>
                  <option value="sms">💬 SMS หลอกลวง</option>
                  <option value="other">❓ อื่นๆ</option>
                </select>
              </div>

              <div>
                <label className="block text-xl font-black text-slate-800 mb-2">รายละเอียดพฤติกรรม</label>
                <textarea
                  className="w-full border-4 border-slate-300 p-4 rounded-2xl text-lg font-bold text-slate-900 outline-none min-h-[150px]"
                  placeholder="อธิบายเหตุการณ์..."
                  value={form.details}
                  onChange={(e) => setForm({ ...form, details: e.target.value })}
                />
              </div>

              <button
                onClick={handleSubmit}
                className="w-full bg-red-600 text-white py-5 rounded-2xl text-2xl font-black hover:bg-red-700 transition-all"
              >
                🔥 ยืนยันแจ้งข้อมูล
              </button>

              <Link href="/my-reports" className="block text-center text-slate-400 font-bold hover:underline mt-4">
                ดูรายงานของฉัน
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
