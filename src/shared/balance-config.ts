// จุดเดียวสำหรับตัวเลขบาลานซ์ — ปรับจาก Weekly Meta Report (docs/12, docs/19)
// ตอนนี้มีเฉพาะค่าแกนกลางที่เคาะแล้ว; ค่าของแต่ละ Domain ให้เพิ่มเป็นหัวข้อของตัวเองเมื่อทีมเคาะ (อย่าเดาตัวเลข)
export const BALANCE = {
  /** 1 วันในเกม = 40 นาทีจริง (docs/14: 30–45 นาที) */
  gameDayRealMinutes: 40,
  /** รอบบิล/ตัดรอบ Upkeep = 24 ชม.จริง (docs/14) */
  billingCycleHours: 24,
  tickRateHz: 20,
} as const;
