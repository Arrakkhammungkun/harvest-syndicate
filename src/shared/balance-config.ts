// จุดเดียวสำหรับตัวเลขบาลานซ์ — ปรับจาก Weekly Meta Report (docs/12). ค่าเป็นตัวตั้งต้น ยังไม่ผ่านการเคาะ (Q2, Q9)
export const BALANCE = {
  /** 1 วันในเกม = 40 นาทีจริง (docs/14: 30–45 นาที) */
  gameDayRealMinutes: 40,
  /** รอบบิล/ตัดรอบ Shipping Bin/Upkeep = 24 ชม.จริง */
  billingCycleHours: 24,
  /** ความสดของผลผลิต (ชม.จริง) docs/15 */
  freshness: { freshHours: 24, staleHours: 48 },
  /** ขโมยแบบช้า — ค่าตั้งต้นรอเคาะ Q2 */
  theft: { castSecondsCrop: 8, castSecondsStorage: 120 },
  tickRateHz: 20,
} as const;
