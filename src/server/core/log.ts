/**
 * log ของ server (#43) — production เป็น JSON บรรทัดละ 1 เหตุการณ์ (เก็บ/ค้นด้วยเครื่องมือได้) · dev อ่านง่าย
 * เลือกด้วย LOG_FORMAT=json|pretty (ไม่ตั้ง: production = json, อื่น ๆ = pretty)
 * ห้ามใส่ข้อมูลส่วนตัว (อีเมล/token) ลง log
 */
export type LogLevel = "info" | "warn" | "error";
export type LogFields = Record<string, unknown>;

const serialize = (v: unknown): unknown =>
  v instanceof Error ? { name: v.name, message: v.message, stack: v.stack, ...(v.cause ? { cause: serialize(v.cause) } : {}) } : v;

export function formatLog(format: "json" | "pretty", level: LogLevel, msg: string, fields: LogFields = {}, at = new Date()): string {
  if (format === "json") {
    const out: LogFields = { t: at.toISOString(), level, msg };
    for (const [k, v] of Object.entries(fields)) out[k] = serialize(v);
    return JSON.stringify(out);
  }
  const extra = Object.entries(fields).map(([k, v]) => {
    const s = serialize(v);
    return `${k}=${typeof s === "string" ? s : JSON.stringify(s)}`;
  });
  return [level === "info" ? "" : level === "warn" ? "⚠️ " : "❌", msg, ...extra].filter(Boolean).join(" ");
}

const envFormat = (): "json" | "pretty" => {
  const f = process.env.LOG_FORMAT;
  if (f === "json" || f === "pretty") return f;
  return process.env.NODE_ENV === "production" ? "json" : "pretty";
};

export const logFormat = envFormat;

export function createLogger(format = envFormat(), write: (level: LogLevel, line: string) => void = (l, line) => (l === "info" ? console.log(line) : console.error(line))) {
  const emit = (level: LogLevel) => (msg: string, fields?: LogFields) => write(level, formatLog(format, level, msg, fields));
  return { info: emit("info"), warn: emit("warn"), error: emit("error") };
}

export const log = createLogger();

/** ส่ง log ของ Colyseus เข้า logger เดียวกัน (ไม่งั้นบรรทัดของ Colyseus ไม่เป็น JSON) — debug/trace ทิ้ง */
const joinArgs = (args: unknown[]) => {
  const err = args.find((a) => a instanceof Error);
  return { msg: args.filter((a) => !(a instanceof Error)).map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" "), fields: err ? { err } : undefined };
};
export const colyseusLogger = {
  debug: () => {},
  trace: () => {},
  info: (...a: unknown[]) => { const j = joinArgs(a); log.info(`[colyseus] ${j.msg}`, j.fields); },
  warn: (...a: unknown[]) => { const j = joinArgs(a); log.warn(`[colyseus] ${j.msg}`, j.fields); },
  error: (...a: unknown[]) => { const j = joinArgs(a); log.error(`[colyseus] ${j.msg}`, j.fields); },
};
