"use client";

import { useState } from "react";
import { MoneyField, ResultCard, Row, parseMoney } from "./fields";
import { formatWon } from "@/lib/date";
import { SCHEDULES, calcEitc, type Household } from "@/lib/eitc";

const HOUSEHOLDS: { key: Household; label: string; hint: string }[] = [
  { key: "single", label: "단독가구", hint: "배우자·18세 미만 자녀·70세 이상 부모 없이 혼자" },
  {
    key: "oneEarner",
    label: "홑벌이",
    hint: "배우자 소득이 300만원 미만이거나, 배우자 없이 자녀나 70세 이상 부모와 함께",
  },
  { key: "dualEarner", label: "맞벌이", hint: "본인과 배우자 모두 근로·사업소득이 300만원 이상" },
];

const man = (n: number) => `${(n / 10_000).toLocaleString("ko-KR")}만원`;

export default function EitcCalculator() {
  const [household, setHousehold] = useState<Household>("single");
  const [earned, setEarned] = useState(""); // 만원
  const [other, setOther] = useState(""); // 만원
  const [property, setProperty] = useState(""); // 만원
  const [late, setLate] = useState(false);

  const current = HOUSEHOLDS.find((h) => h.key === household)!;
  const earnedMan = parseMoney(earned);
  const otherMan = parseMoney(other);
  const propertyMan = parseMoney(property);
  const outcome =
    earnedMan !== null
      ? calcEitc({
          household,
          earned: earnedMan * 10_000,
          otherIncome: (otherMan ?? 0) * 10_000,
          property: (propertyMan ?? 0) * 10_000,
          late,
        })
      : null;

  return (
    <section className="rounded-2xl border border-border-soft bg-card p-5 shadow-sm">
      <div className="mb-5">
        <span className="mb-1.5 block font-bold">가구 유형</span>
        <div className="grid grid-cols-3 gap-2">
          {HOUSEHOLDS.map((h) => (
            <button
              key={h.key}
              type="button"
              onClick={() => setHousehold(h.key)}
              aria-pressed={household === h.key}
              className={`rounded-xl border px-2 py-2 text-sm font-semibold transition-colors ${
                household === h.key
                  ? "border-accent bg-accent text-on-accent"
                  : "border-border-soft hover:border-accent"
              }`}
            >
              {h.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{current.hint}</p>
      </div>

      <MoneyField
        label="2026년 근로·사업소득"
        hint={household === "single" ? "세전 총급여, 1년 합계" : "본인+배우자 합산, 세전"}
        unit="만원"
        value={earned}
        onChange={setEarned}
        placeholder="예: 1500"
      />
      <div className="grid grid-cols-2 gap-3">
        <MoneyField
          label="그 밖의 소득"
          hint="이자·연금 등, 선택"
          unit="만원"
          value={other}
          onChange={setOther}
          placeholder="0"
        />
        <MoneyField
          label="가구 재산 합계"
          hint="6월 1일 기준, 부채 빼지 않음"
          unit="만원"
          value={property}
          onChange={setProperty}
          placeholder="예: 8000"
        />
      </div>

      <label className="mb-5 flex items-center gap-2 text-[15px]">
        <input type="checkbox" checked={late} onChange={(e) => setLate(e.target.checked)} />
        5월 정기 신청을 놓쳐 기한 후(6~11월)에 신청한다 — 95%만 지급
      </label>

      {!outcome && (
        <p className="text-sm text-muted">소득을 넣으면 바로 계산됩니다.</p>
      )}

      {outcome && !outcome.eligible && (
        <ResultCard title="근로장려금 신청 대상이 아닙니다">
          <p className="text-[15px] leading-relaxed">
            {outcome.reason === "income" &&
              `${current.label}는 총소득이 ${man(outcome.limit)} 미만이어야 합니다. 입력한 총소득은 ${man(outcome.totalIncome)}입니다.`}
            {outcome.reason === "property" &&
              "가구원 재산 합계가 2억4천만원 이상이면 신청할 수 없습니다."}
            {outcome.reason === "noEarned" &&
              "근로소득·사업소득·종교인소득 중 하나가 있어야 신청할 수 있습니다."}
          </p>
        </ResultCard>
      )}

      {outcome && outcome.eligible && (
        <ResultCard title={`예상 근로장려금 (${current.label})`}>
          <p className="text-3xl font-extrabold text-accent-strong">{formatWon(outcome.amount)}</p>
          <dl className="mt-4 space-y-1.5 border-t border-border-soft pt-4 text-[15px]">
            <Row label="가구 유형 최대 지급액" value={formatWon(SCHEDULES[household].max)} />
            <Row
              label="소득 구간"
              value={
                outcome.zone === "phaseIn"
                  ? "소득이 늘수록 증가"
                  : outcome.zone === "flat"
                    ? "최대 지급 구간"
                    : "소득이 늘수록 감소"
              }
            />
            {late && <Row label="기한 후 신청" value="산정액의 95%" />}
            {outcome.amount === 0 && <Row label="1만5천원 미만" value="지급하지 않음" />}
            {outcome.halved && (
              <Row label="재산 1억7천만원 이상 감액" value={`${formatWon(outcome.beforeProperty)} → 50%`} />
            )}
          </dl>
          <p className="mt-4 border-t border-border-soft pt-4 text-sm leading-relaxed text-muted">
            조세특례제한법 산정식으로 계산한 값입니다. 실제 지급액은 시행령 산정표의
            구간에 따라 수천 원 달라질 수 있고, 체납 세금이 있으면 먼저 충당됩니다.
            사업소득은 업종별 조정률을 곱한 금액을 넣어야 합니다.
          </p>
        </ResultCard>
      )}
    </section>
  );
}
