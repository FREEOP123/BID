'use client';

import { useEffect, useState } from 'react';
import axios from 'axios';
import Link from 'next/link';

type ReportRow = {
  id: number | string;
  number?: string | null;
  type?: string | null;
  detail?: string | null;   // ✅ ตาม backend
  details?: string | null;  // เผื่อของเก่า
  created_at?: string | null;
};

export default function MyReports() {
  const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');

  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMyReports = async () => {
    const deviceId = localStorage.getItem('fraud_guard_id');
    if (!deviceId) {
      setReports([]);
      setLoading(false);
      return;
    }

    try {
      const res = await axios.get(`${API_BASE}/api/my-reports?device_id=${encodeURIComponent(deviceId)}`, {
        timeout: 15000,
      });
      setReports(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setReports([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: number | string) => {
    if (!confirm('ยืนยันที่จะลบรายงานนี้? การลบไม่สามารถย้อนกลับได้')) return;

    const deviceId = localStorage.getItem('fraud_guard_id');
    if (!deviceId) {
      alert('❌ ไม่พบ device_id');
      return;
    }

    try {
      await axios.delete(`${API_BASE}/api/report/${id}`, {
        data: { device_id: deviceId },
        timeout: 15000,
      });
      alert('✅ ลบข้อมูลสำเร็จ');
      fetchMyReports();
    } catch (err) {
      alert('❌ ลบไม่สำเร็จ (คุณอาจไม่ใช่เจ้าของโพสต์นี้ หรือ Server มีปัญหา)');
    }
  };

  return (
    <div className="bg-slate-100 py-10 px-4 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-10">
          <h1 className="text-3xl font-extrabold text-slate-800">👤 รายงานที่คุณแจ้งไว้</h1>
          <Link
            href="/"
            className="bg-blue-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-blue-700 transition shadow-md"
          >
            ← กลับหน้าหลัก
          </Link>
        </div>

        {loading ? (
          <p className="text-center py-20 text-slate-500 text-xl bg-white rounded-xl shadow-md">
            ...กำลังโหลดข้อมูลของคุณ...
          </p>
        ) : (
          <div className="space-y-6">
            {reports.length > 0 ? (
              reports.map((r) => {
                const detailText = (r.detail ?? r.details ?? '').toString();
                return (
                  <div
                    key={String(r.id)}
                    className="bg-white p-6 rounded-xl shadow-lg border-l-8 border-slate-500 flex justify-between items-start transition hover:shadow-xl"
                  >
                    <div className="flex-1 pr-4">
                      <div className="flex items-center gap-3 mb-2">
                        <b className="text-3xl text-slate-800 font-extrabold font-mono">{r.number || '-'}</b>
                        <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-sm font-bold border shadow-sm">
                          {r.type || '-'}
                        </span>
                      </div>

                      <p className="text-slate-700 text-lg leading-relaxed">{detailText}</p>

                      <p className="text-slate-400 text-xs mt-3">
                        แจ้งเมื่อ:{' '}
                        {r.created_at
                          ? new Date(r.created_at).toLocaleDateString('th-TH', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </p>
                    </div>

                    <button
                      onClick={() => handleDelete(r.id)}
                      className="bg-red-50 text-red-600 px-5 py-3 rounded-xl hover:bg-red-600 hover:text-white transition font-bold border border-red-200 text-lg shadow-sm"
                    >
                      ลบ 🗑️
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-20 bg-white rounded-xl shadow-md border border-slate-200">
                <p className="text-2xl text-slate-400 mb-4 font-semibold">คุณยังไม่เคยแจ้งเบาะแสเลย</p>
                <Link href="/" className="text-red-600 font-bold hover:underline text-lg">
                  ไปแจ้งเบาะแสเพื่อช่วยเหลือคนอื่น
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
