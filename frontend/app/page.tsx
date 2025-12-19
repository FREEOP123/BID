'use client';
import { useState, useEffect } from 'react';
import axios from 'axios';
import Link from 'next/link';

// จำลองการจัดรูปแบบปุ่มหลัก
const ButtonStyle = "px-6 py-2 rounded-full font-bold text-lg shadow-md transition transform hover:scale-[1.03]";

export default function Home() {
  const [search, setSearch] = useState('');
  const [reports, setReports] = useState([]);
  // แก้ไข: กำหนด type เริ่มต้นเป็น 'other' หรือ 'call' ก็ได้, ผมใช้ 'call' ตามเดิม
  const [form, setForm] = useState({ number: '', details: '', type: 'call' }); 
  const [deviceId, setDeviceId] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  // สร้าง ID ประจำเครื่อง
  useEffect(() => {
    let id = localStorage.getItem('fraud_guard_id');
    if (!id) {
        id = crypto.randomUUID(); 
        localStorage.setItem('fraud_guard_id', id);
    }
    setDeviceId(id);
  }, []);

  const handleSearch = async () => {
    if(!search.trim()) return;
    setLoadingSearch(true);
    setReports([]);
    try {
      const res = await axios.get(`http://localhost:5000/api/search?q=${search}`);
      setReports(res.data);
    } catch (err) { alert('❌ การค้นหาล้มเหลว: เชื่อมต่อ Server ไม่ได้'); }
    finally { setLoadingSearch(false); }
  };

  const handleSubmit = async () => {
    const { number, details } = form;

    if (!number.trim() || !details.trim()) { alert('⚠️ กรุณากรอกข้อมูลให้ครบ'); return; }
    
    // ตรวจสอบเบอร์โทร (ถ้าเป็นเลขบัญชีไม่ตรงตาม regex นี้ก็ปล่อยผ่านไป)
    const thaiPhoneRegex = /^0[2-9]\d{7,8}$/;
    if (form.type !== 'bank' && !thaiPhoneRegex.test(number)) { // อนุญาตให้เลขบัญชีไม่ตรง regex โทรศัพท์
         // ตรวจสอบเฉพาะถ้าไม่ใช่ประเภท "บัญชีม้า"
    } else if (thaiPhoneRegex.test(number)) {
        // ถ้าเป็นเบอร์โทรศัพท์ แต่ไม่ผ่านการตรวจสอบเบื้องต้น (เผื่อไว้)
        if (!thaiPhoneRegex.test(number)) { alert('⚠️ เบอร์โทรศัพท์ไม่ถูกต้อง (ต้องเป็นเบอร์ไทย 9-10 หลัก)'); return; }
        if (/^(\d)\1+$/.test(number)) { alert('⚠️ เลขซ้ำกันหมด'); return; }
    }


    try {
      await axios.post('http://localhost:5000/api/report', { ...form, device_id: deviceId });
      alert('✅ บันทึกข้อมูลสำเร็จ! ข้อมูลของคุณช่วยคนอื่นได้มาก');
      setForm({ number: '', details: '', type: 'call' });
    } catch (err: any) { 
      const msg = err.response?.data?.error || 'เกิดข้อผิดพลาดในการบันทึก';
      alert(`❌ ${msg}`); 
    }
  };

  return (
    <div className="bg-white py-12 px-4">
      <div className="max-w-6xl mx-auto text-center">
        
        {/*  ส่วน Header กลางหน้าจอ */}
        <h2 className="text-5xl font-extrabold text-red-700 drop-shadow-sm mb-4">FraudAlert</h2>
        <p className="text-xl text-slate-800 font-medium mb-8 max-w-lg mx-auto">
          ตรวจสอบเบาะแส มิจฉาชีพ บัญชีเสี่ยง
          เตือนภัยรู้เท่าทันในทันที
        </p>

        {/* 🔎 ส่วน Search Bar */}
        <div className="flex justify-center items-center gap-2 mb-8">
            <input 
              className="w-full max-w-sm border-2 border-slate-400 p-3 rounded-full text-lg tracking-wide font-mono text-slate-900 focus:ring-4 focus:ring-red-200 focus:border-red-600 outline-none transition" 
              placeholder="🔍 ค้นหาเบอร์โทร / เลขบัญชี" 
              value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
            />
            <button onClick={handleSearch} className="bg-red-600 hover:bg-red-700 text-white px-5 py-3 rounded-full font-bold text-lg shadow-md transition transform hover:scale-[1.03]">
              ค้นหา
            </button>
        </div>

        {/* 🔗 ปุ่ม Link */}
        <div className="flex justify-center gap-4 mb-16">
            <Link href="#report-section" className={`${ButtonStyle} bg-red-600 text-white`}>
                แจ้งรายงาน
            </Link>
            <Link href="/my-reports" className={`${ButtonStyle} bg-white text-red-700 border-2 border-red-500 hover:bg-red-50`}>
                รายงานของฉัน
            </Link>
        </div>

        {/* 🌟 ส่วน Features (3 กล่อง) 🌟 */}
        <h3 className="text-3xl font-extrabold text-slate-900 mb-8 text-left">Features</h3>
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          
          {/* กล่อง 1: รายงานล่าสุด */}
          <div className="bg-slate-50 p-6 rounded-xl shadow-lg border-l-4 border-blue-600">
            <div className="flex items-center text-blue-700 mb-3">
              <span className="text-2xl mr-2"></span>
              <span className="text-xl font-bold">รายงาน 50 อันดับล่าสุด</span>
            </div>
            <p className="text-slate-800 font-medium">แสดงรายการแจ้งรายงานที่ถูกรายงานเข้ามาใหม่</p>
          </div>
          
          {/* กล่อง 2: รายงานเบาะแส */}
          <div className="bg-slate-50 p-6 rounded-xl shadow-lg border-l-4 border-green-600">
            <div className="flex items-center text-green-700 mb-3">
              <span className="text-2xl mr-2"></span>
              <span className="text-xl font-bold">รายงานเบาะแสทันที</span>
            </div>
            <p className="text-slate-800 font-medium">แจ้งข้อมูลหมายเลขโทรศัพท์หรือบัญชีม้าที่น่าสงสัย</p>
          </div>

          {/* กล่อง 3: ค้นหารวดเร็ว */}
          <div className="bg-slate-50 p-6 rounded-xl shadow-lg border-l-4 border-yellow-600">
            <div className="flex items-center text-yellow-700 mb-3">
              <span className="text-2xl mr-2"></span>
              <span className="text-xl font-bold">ค้นหาข้อมูลรวดเร็ว</span>
            </div>
            <p className="text-slate-800 font-medium">ค้นหาเบอร์โทรศัพท์หรือบัญชีม้าด้วยการกรอกตัวเลข</p>
          </div>
        </div>

        {/* 💡 ส่วน คำแนะนำ */}
        <h3 className="text-3xl font-extrabold text-slate-900 mb-4 text-left">คำแนะนำ</h3>
        <div className="bg-yellow-100 p-6 rounded-xl shadow-lg border-l-4 border-yellow-600 text-left">
            <div className="flex items-center text-yellow-700 mb-3">
              <span className="text-2xl mr-2">⚠️</span>
              <span className="text-xl font-bold">ข้อควรระวังสำคัญ</span>
            </div>
            <ul className="list-disc list-inside text-slate-800 space-y-2 ml-4 font-medium">
                <li>ระวังการคลิกลิงก์แปลกปลอม หรือการดาวน์โหลดไฟล์ที่ไม่รู้จัก</li>
                <li>มิจฉาชีพมักโทรมาในรูปแบบการทวงหนี้, Call Center, หรือหลอกว่ามีพัสดุ</li>
                <li>หลีกเลี่ยงการเปิดเผยข้อมูลส่วนตัวผ่านช่องทาง Social Media หรือข้อความที่ไม่น่าเชื่อถือ</li>
            </ul>
        </div>
        
        {/* 🛠️ ส่วนแจ้งรายงานจริง */}
        <div id="report-section" className="mt-20 pt-10 border-t border-slate-300">
             <div className="max-w-xl mx-auto bg-slate-50 p-8 rounded-2xl shadow-xl border-t-8 border-red-700">
                 <h2 className="text-3xl font-extrabold mb-6 text-red-700 border-b pb-3">📢 ส่วนแจ้งรายงาน</h2>
                 <div className="space-y-4">
                    <div>
                        <label className="block text-lg font-semibold text-slate-800 mb-2">เบอร์โทรศัพท์ / เลขบัญชี</label>
                        <input 
                          className="w-full border-2 border-slate-400 p-4 rounded-xl text-2xl font-bold tracking-widest text-slate-900 focus:ring-4 focus:ring-red-200 focus:border-red-600 outline-none transition placeholder:text-slate-400 font-mono" 
                          placeholder="08xxxxxxxx หรือ เลขบัญชีธนาคาร"
                          // ลบ maxLength={10} ออกเพื่อให้รองรับเลขบัญชี
                          value={form.number} onChange={e => setForm({...form, number: e.target.value})}
                        />
                    </div>
                    
                    <div>
                        <label className="block text-lg font-semibold text-slate-800 mb-2">ประเภทมิจฉาชีพ</label>
                        <select 
                          className="w-full border-2 border-slate-400 p-4 rounded-xl text-xl bg-white text-slate-900 focus:ring-4 focus:ring-red-200 focus:border-red-600 outline-none cursor-pointer"
                          value={form.type} onChange={e => setForm({...form, type: e.target.value})}
                        >
                          <option value="call"> แก๊งคอลเซ็นเตอร์</option>
                          <option value="sms"> SMS หลอกลวง</option>
                          <option value="shop"> หลอกขายของออนไลน์</option>
                          <option value="web"> เว็บพนัน / เว็บปลอม</option>
                          <option value="bank"> บัญชีม้า</option>
                          {/* 🎉 เพิ่มตัวเลือก "อื่นๆ" ที่นี่ */}
                          <option value="other"> อื่นๆ (ระบุในรายละเอียด)</option> 
                        </select>
                    </div>

                    <div>
                        <label className="block text-lg font-semibold text-slate-800 mb-2">รายละเอียดเหตุการณ์</label>
                        <textarea 
                          className="w-full border-2 border-slate-400 p-4 rounded-xl text-lg text-slate-900 focus:ring-4 focus:ring-red-200 focus:border-red-600 outline-none transition min-h-[150px]" 
                          placeholder="เล่ารายละเอียด..." 
                          value={form.details} onChange={e => setForm({...form, details: e.target.value})}
                        />
                    </div>

                    <button onClick={handleSubmit} className="w-full bg-red-700 hover:bg-red-800 text-white py-4 rounded-xl text-2xl font-bold shadow-lg transition active:scale-95">
                         ส่งข้อมูลเตือนภัย
                    </button>
                 </div>
                 
             </div>
        </div>
        
      </div>
    </div>
  );
}