// 근로장려금 — 조세특례제한법 제100조의3(신청자격)·제100조의5(산정)
//
// 2026년 귀속 소득분(2027년 5월 정기신청)에 적용되는 현행 조문 그대로다.
// 국가법령정보센터 원문(시행 2026.9.18 판)에서 확인.
//
// ⚠️ 2026-12-02 국회 본회의를 통과한 세제개편(보도: 최대 지급액 단독 180만·홑벌이 310만·
//    맞벌이 360만, 총소득 기준 2,600만·3,700만·5,200만)은 **2028년 5월 정기신청분부터**
//    적용된다고 보도됐다. 공포된 법률 원문을 열기 전에는 이 파일에 넣지 않는다(워크스페이스 5장).
//    원문을 확인하면 귀속연도별 표로 바꿀 것 — 2027년 귀속부터 새 값.
//
// [계산하지 않는 것]
//  - 사업소득의 업종별 조정률(시행령) — 사업자는 '총급여액 등'을 직접 넣어야 한다.
//  - 대통령령 근로장려금산정표의 구간 반올림 — 산식 결과와 수천 원 차이가 날 수 있다.
//  - 체납액 충당(환급액의 30% 한도, 제100조의8 ④), 자녀장려금.

export type Household = "single" | "oneEarner" | "dualEarner";

interface Schedule {
  /** 총소득기준금액 — 이 금액 미만이어야 신청 가능 (제100조의3 ① 2호) */
  incomeLimit: number;
  /** 점증 구간 끝 (이 금액 미만이면 총급여액 등 × 비율) */
  phaseInEnd: number;
  /** 평탄 구간 끝 (이 금액 미만이면 최대 지급액) */
  flatEnd: number;
  /** 최대 지급액 */
  max: number;
}

/** 제100조의5 ① 각 호. 점감 구간의 끝은 총소득기준금액과 같다 */
export const SCHEDULES: Record<Household, Schedule> = {
  single: { incomeLimit: 22_000_000, phaseInEnd: 4_000_000, flatEnd: 9_000_000, max: 1_650_000 },
  oneEarner: { incomeLimit: 32_000_000, phaseInEnd: 7_000_000, flatEnd: 14_000_000, max: 2_850_000 },
  dualEarner: { incomeLimit: 44_000_000, phaseInEnd: 8_000_000, flatEnd: 17_000_000, max: 3_300_000 },
};

/** 재산 합계 상한 — 이 금액 미만이어야 신청 가능 (제100조의3 ① 4호) */
export const PROPERTY_LIMIT = 240_000_000;
/** 이 금액 이상이면 산정액의 50%만 (제100조의5 ④) */
export const PROPERTY_HALF = 170_000_000;
/** 맞벌이 판정: 배우자 총급여액 등이 이 금액 이상 (제100조의3 ⑤ 3호) */
export const DUAL_EARNER_SPOUSE_MIN = 3_000_000;
/** 기한 후 신청(정기 신청기간 종료 다음 날부터 6개월)은 산정액의 95% (제100조의7 ②) */
export const LATE_RATE = 0.95;
/** 제100조의7 ③ — 1만5천원 미만은 0원, 점증 구간 10만원 미만은 10만원, 점감 구간 3만원 미만은 3만원 */
export const MIN_PAYABLE = 15_000;
export const PHASE_IN_FLOOR = 100_000;
export const PHASE_OUT_FLOOR = 30_000;

/** 산정식만 적용한 금액 (재산 감액 전) */
export function scheduleAmount(household: Household, earned: number): number {
  const s = SCHEDULES[household];
  if (!Number.isFinite(earned) || earned <= 0) return 0;
  if (earned < s.phaseInEnd) return Math.floor((earned * s.max) / s.phaseInEnd);
  if (earned < s.flatEnd) return s.max;
  if (earned < s.incomeLimit) {
    return Math.floor(s.max - ((earned - s.flatEnd) * s.max) / (s.incomeLimit - s.flatEnd));
  }
  return 0;
}

export interface EitcInput {
  household: Household;
  /** 가구의 총급여액 등 — 배우자 근로·사업소득 합산 (제100조의5 ③) */
  earned: number;
  /** 그 밖의 소득 (이자·배당·연금·기타소득 등) — 총소득 판정에만 쓴다 */
  otherIncome?: number;
  /** 가구원 재산 합계 (부채를 빼지 않은 금액) */
  property: number;
  /** 기한 후 신청 여부 */
  late?: boolean;
}

export type EitcResult =
  | { eligible: false; reason: "income" | "property" | "noEarned"; totalIncome: number; limit: number }
  | {
      eligible: true;
      amount: number;
      beforeProperty: number;
      halved: boolean;
      totalIncome: number;
      zone: "phaseIn" | "flat" | "phaseOut";
    };

export function calcEitc(input: EitcInput): EitcResult | null {
  const earned = Math.round(input.earned);
  const other = Math.max(0, Math.round(input.otherIncome ?? 0));
  const property = Math.round(input.property);
  if (!Number.isFinite(earned) || earned < 0 || !Number.isFinite(other) || !Number.isFinite(property) || property < 0) {
    return null;
  }
  const s = SCHEDULES[input.household];
  const totalIncome = earned + other;

  if (earned === 0) return { eligible: false, reason: "noEarned", totalIncome, limit: s.incomeLimit };
  if (totalIncome >= s.incomeLimit) return { eligible: false, reason: "income", totalIncome, limit: s.incomeLimit };
  if (property >= PROPERTY_LIMIT) return { eligible: false, reason: "property", totalIncome, limit: s.incomeLimit };

  const beforeProperty = scheduleAmount(input.household, earned);
  const halved = property >= PROPERTY_HALF;
  const zone = earned < s.phaseInEnd ? "phaseIn" : earned < s.flatEnd ? "flat" : "phaseOut";
  let amount = halved ? Math.floor(beforeProperty / 2) : beforeProperty;
  if (input.late) amount = Math.floor(amount * LATE_RATE);
  // 제100조의7 ③ 최소 지급 규칙
  if (amount < MIN_PAYABLE) amount = 0;
  else if (zone === "phaseIn" && amount < PHASE_IN_FLOOR) amount = PHASE_IN_FLOOR;
  else if (zone === "phaseOut" && amount < PHASE_OUT_FLOOR) amount = PHASE_OUT_FLOOR;
  return { eligible: true, amount, beforeProperty, halved, totalIncome, zone };
}
