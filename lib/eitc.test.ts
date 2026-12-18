import { describe, expect, it } from "vitest";
import {
  DUAL_EARNER_SPOUSE_MIN,
  PROPERTY_HALF,
  PROPERTY_LIMIT,
  SCHEDULES,
  calcEitc,
  scheduleAmount,
} from "./eitc";

describe("조세특례제한법 제100조의3·제100조의5 — 리터럴 고정 (2026년 귀속분)", () => {
  it("가구별 총소득기준·구간·최대 지급액", () => {
    expect(SCHEDULES).toEqual({
      single: { incomeLimit: 22_000_000, phaseInEnd: 4_000_000, flatEnd: 9_000_000, max: 1_650_000 },
      oneEarner: { incomeLimit: 32_000_000, phaseInEnd: 7_000_000, flatEnd: 14_000_000, max: 2_850_000 },
      dualEarner: { incomeLimit: 44_000_000, phaseInEnd: 8_000_000, flatEnd: 17_000_000, max: 3_300_000 },
    });
  });

  it("재산 2억4천만원 미만, 1억7천만원 이상 50%, 맞벌이 배우자 300만원", () => {
    expect(PROPERTY_LIMIT).toBe(240_000_000);
    expect(PROPERTY_HALF).toBe(170_000_000);
    expect(DUAL_EARNER_SPOUSE_MIN).toBe(3_000_000);
  });
});

describe("산정식", () => {
  it("단독: 점증 · 평탄 · 점감", () => {
    expect(scheduleAmount("single", 2_000_000)).toBe(825_000); // 200만 × 165/400
    expect(scheduleAmount("single", 4_000_000)).toBe(1_650_000);
    expect(scheduleAmount("single", 8_999_999)).toBe(1_650_000);
    expect(scheduleAmount("single", 15_500_000)).toBe(825_000); // 165만 − 650만 × 165/1300
    expect(scheduleAmount("single", 22_000_000)).toBe(0);
  });

  it("홑벌이·맞벌이 경계", () => {
    expect(scheduleAmount("oneEarner", 14_000_000)).toBe(2_850_000);
    expect(scheduleAmount("oneEarner", 13_999_999)).toBe(2_850_000);
    expect(scheduleAmount("oneEarner", 23_000_000)).toBe(1_425_000); // 285만 − 900만 × 285/1800
    expect(scheduleAmount("dualEarner", 30_500_000)).toBe(1_650_000); // 330만 − 1350만 × 330/2700
    expect(scheduleAmount("dualEarner", 4_000_000)).toBe(1_650_000); // 400만 × 330/800
  });

  it("구간이 이어진다 — 점감 시작점에서 최대 지급액과 같다", () => {
    for (const h of ["single", "oneEarner", "dualEarner"] as const) {
      const s = SCHEDULES[h];
      expect(scheduleAmount(h, s.flatEnd)).toBe(s.max);
      expect(scheduleAmount(h, s.phaseInEnd)).toBe(s.max);
    }
  });
});

describe("최소 지급·기한 후 신청 (제100조의7 ②·③)", () => {
  it("1만5천원·10만원·3만원·95% 고정", async () => {
    const m = await import("./eitc");
    expect([m.MIN_PAYABLE, m.PHASE_IN_FLOOR, m.PHASE_OUT_FLOOR, m.LATE_RATE]).toEqual([15_000, 100_000, 30_000, 0.95]);
  });

  it("점증 구간 1만5천원 이상 10만원 미만이면 10만원", () => {
    // 단독 20만원 × 165/400 = 82,500
    expect(calcEitc({ household: "single", earned: 200_000, property: 0 })).toMatchObject({ amount: 100_000 });
  });

  it("점증 구간 1만5천원 미만이면 0원", () => {
    // 단독 3만원 × 165/400 = 12,375
    expect(calcEitc({ household: "single", earned: 30_000, property: 0 })).toMatchObject({ amount: 0 });
  });

  it("점감 구간 1만5천원 이상 3만원 미만이면 3만원", () => {
    // 단독 2,180만원: 165만 − 1,280만 × 165/1300 = 25,384
    expect(calcEitc({ household: "single", earned: 21_800_000, property: 0 })).toMatchObject({ amount: 30_000 });
  });

  it("기한 후 신청은 95%", () => {
    expect(calcEitc({ household: "single", earned: 6_000_000, property: 0, late: true })).toMatchObject({
      amount: 1_567_500,
    });
  });
});

describe("신청자격과 재산 감액", () => {
  it("총소득에 다른 소득을 더해 기준 이상이면 대상 아님", () => {
    const r = calcEitc({ household: "single", earned: 20_000_000, otherIncome: 2_000_000, property: 0 });
    expect(r).toMatchObject({ eligible: false, reason: "income" });
  });

  it("재산 2억4천만원 이상이면 대상 아님, 1억7천만원 이상이면 절반", () => {
    expect(calcEitc({ household: "single", earned: 6_000_000, property: 240_000_000 })).toMatchObject({
      eligible: false,
      reason: "property",
    });
    expect(calcEitc({ household: "single", earned: 6_000_000, property: 170_000_000 })).toMatchObject({
      eligible: true,
      amount: 825_000,
      beforeProperty: 1_650_000,
      halved: true,
      zone: "flat",
    });
  });

  it("근로·사업소득이 없으면 대상 아님", () => {
    expect(calcEitc({ household: "single", earned: 0, property: 0 })).toMatchObject({
      eligible: false,
      reason: "noEarned",
    });
  });

  it("잘못된 값은 null", () => {
    expect(calcEitc({ household: "single", earned: -1, property: 0 })).toBeNull();
    expect(calcEitc({ household: "single", earned: 1, property: Number.NaN })).toBeNull();
  });
});
