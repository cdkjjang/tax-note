import type { Metadata } from "next";
import CalcGuides from "@/components/CalcGuides";
import NextStep from "@/components/NextStep";
import RelatedTools from "@/components/RelatedTools";
import Link from "@/components/AppLink";
import EitcCalculator from "@/components/EitcCalculator";
import AdSlot from "@/components/AdSlot";
import CalcNotes from "@/components/CalcNotes";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { jsonLdScript } from "@/lib/json-ld";
import { SCHEDULES } from "@/lib/eitc";

export const metadata: Metadata = {
  title: "근로장려금 계산기 — 가구 유형·소득·재산으로 예상 지급액",
  description:
    "단독·홑벌이·맞벌이 가구별로 2026년 소득에 대한 근로장려금(2027년 5월 신청분)을 조세특례제한법 산정식으로 계산합니다. 소득·재산 요건과 재산 1억7천만원 이상 감액, 기한 후 신청 95%까지 반영.",
  alternates: { canonical: "/calc/eitc" },
};

const man = (n: number) => `${(n / 10_000).toLocaleString("ko-KR")}만원`;

const ROWS: { label: string; key: keyof typeof SCHEDULES }[] = [
  { label: "단독가구", key: "single" },
  { label: "홑벌이", key: "oneEarner" },
  { label: "맞벌이", key: "dualEarner" },
];

const faq = [
  {
    q: "근로장려금은 언제 신청하나요?",
    a: "2026년 소득분은 2027년 5월 1일부터 31일까지 정기 신청합니다. 근로소득만 있으면 반기 신청도 할 수 있는데, 2026년 하반기 소득분은 2027년 3월 1일부터 15일까지입니다. 정기 신청을 놓치면 6월부터 11월 말까지 기한 후 신청이 가능하지만 산정액의 95%만 받습니다.",
  },
  {
    q: "소득이 너무 적어도 받을 수 있나요?",
    a: "받습니다. 소득이 적은 구간에서는 소득이 늘수록 장려금도 늘어나는 구조라 금액이 작을 뿐입니다. 이 구간에서 계산액이 1만5천원 이상 10만원 미만이면 10만원을 받고, 1만5천원 미만이면 지급하지 않습니다.",
  },
  {
    q: "재산에 전세보증금도 들어가나요?",
    a: "들어갑니다. 토지·건물·승용차·예금과 함께 전세금(임차보증금)도 가구원 재산에 포함되고, 대출 같은 부채는 빼지 않습니다. 재산은 소득이 난 해의 6월 1일 기준으로 봅니다. 주택 전세금은 국세청 고시액으로 평가하되 계약서 금액이 더 적으면 그 금액으로 봅니다. 합계가 2억4천만원 이상이면 신청할 수 없고, 1억7천만원 이상이면 산정액의 절반을 받습니다.",
  },
  {
    q: "맞벌이와 홑벌이는 어떻게 나누나요?",
    a: "배우자의 근로·사업·종교인소득이 연 300만원 이상이면 맞벌이, 300만원 미만이면 홑벌이입니다. 배우자가 없어도 18세 미만 부양자녀나 소득 요건을 갖춘 70세 이상 부모와 함께 살면 홑벌이 가구가 됩니다.",
  },
  {
    q: "2027년부터 금액이 오른다던데요?",
    a: "네. 2026년 12월 22일 공포된 조세특례제한법 개정으로 총소득 기준이 단독 2,600만원, 홑벌이 3,700만원, 맞벌이 5,200만원으로 오릅니다. 최대 지급액은 단독 180만원, 홑벌이 310만원, 맞벌이 360만원으로 보도됐습니다. 2027년 소득, 즉 2028년 5월 신청분부터 적용됩니다. 2027년 5월에 신청하는 2026년 소득분은 지금 기준 그대로입니다.",
  },
];

export default function EitcPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: faq.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "근로장려금 계산기" },
        ],
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }}
      />
      <h1 className="mb-2 text-2xl font-extrabold">근로장려금 계산기</h1>
      <p className="mb-6 text-muted">
        가구 유형과 1년 소득, 가구 재산을 넣으면 2026년 소득에 대한 근로장려금을 계산합니다.
        내년 5월에 신청할 금액을 미리 가늠해 보세요.
      </p>
      <EitcCalculator />

      <AdSlot slot="eitc-below-tool" />

      <NextStep calc="/calc/eitc" />

      <section className="mt-10 space-y-4 text-[15px] leading-relaxed">
        <h2 className="text-xl font-bold">가구별 소득 기준과 최대 지급액</h2>
        <p>
          근로장려금은 일하는 저소득 가구에 주는 환급형 지원금입니다. 소득이 어느 선까지는
          늘수록 장려금도 커지고, 일정 구간에서 최대 지급액을 받다가, 그 뒤로는 소득이
          늘수록 줄어 총소득 기준금액에서 0이 됩니다.
        </p>
        <div className="overflow-x-auto rounded-xl border border-border-soft">
          <table className="w-full text-left text-[15px]">
            <thead className="bg-border-soft/40">
              <tr>
                <th className="px-4 py-2 font-bold">가구</th>
                <th className="px-4 py-2 font-bold">총소득 기준</th>
                <th className="px-4 py-2 font-bold">최대 지급액 (소득 구간)</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ label, key }) => {
                const s = SCHEDULES[key];
                return (
                  <tr key={key} className="border-t border-border-soft">
                    <th className="px-4 py-2 font-bold">{label}</th>
                    <td className="px-4 py-2">{man(s.incomeLimit)} 미만</td>
                    <td className="px-4 py-2">
                      {man(s.max)} ({man(s.phaseInEnd)}~{man(s.flatEnd)})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-muted">
          조세특례제한법 제100조의3·제100조의5 기준, 2026년 소득분(2027년 신청). 재산
          요건은 모든 가구에 공통으로 2억4천만원 미만입니다.
        </p>

        <h2 className="mt-8 text-xl font-bold">신청은 언제, 어떻게</h2>
        <p>
          정기 신청은 종합소득세 신고 기간인 5월 한 달입니다. 국세청이 대상자로 보이는
          사람에게 안내문을 보내지만, 안내를 받지 못해도 요건을 갖추면 홈택스·손택스나
          세무서에서 직접 신청할 수 있습니다. 결정은 신청 기한이 지난 뒤 3개월 안에 나오고,
          결정일부터 30일 안에 환급됩니다.
        </p>
        <p>
          근로소득만 있는 사람은 반기 신청도 할 수 있습니다. 상반기 소득분은 그해 9월 1일부터
          15일까지, 하반기 소득분은 다음 해 3월 1일부터 15일까지입니다. 상반기분은 1년치
          산정액의 35%를 먼저 받고, 나머지는 다음 해 6월 말까지 정산해 더 주거나 돌려받습니다.
        </p>

        <h2 className="mt-8 text-xl font-bold">2027년 소득부터 바뀌는 것</h2>
        <p>
          2026년 12월 22일 공포된 조세특례제한법 개정(법률 제22152호)으로 총소득 기준이 단독
          2,600만원, 홑벌이 3,700만원, 맞벌이 5,200만원으로 오릅니다. 2027년 소득부터, 즉
          2028년 5월 정기 신청분부터입니다. 최대 지급액은 단독 180만원, 홑벌이 310만원,
          맞벌이 360만원으로 보도됐고, 구간별 산정표를 원문으로 확인하면 이 계산기에
          2027년 소득분을 따로 넣겠습니다.
        </p>

        {/* 두 번째 광고 자리 — 해설 끝, 자주 묻는 질문 앞 */}
        <AdSlot slot="calc-mid" />

        <h2 className="mt-8 text-xl font-bold">자주 묻는 질문</h2>
        <dl className="space-y-4">
          {faq.map(({ q, a }) => (
            <div
              key={q}
              className="rounded-xl border border-border-soft bg-card p-4 shadow-sm"
            >
              <dt className="font-bold">
                <span className="text-accent">Q.</span> {q}
              </dt>
              <dd className="mt-2 text-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CalcNotes
        updated="2026-12-29"
        basis={[
          {
            law: "조세특례제한법 제100조의3",
            detail:
              "근로·사업·종교인소득이 있고, 가구 총소득이 단독 2,200만원·홑벌이 3,200만원·맞벌이 4,400만원 미만이며, 가구원 재산 합계가 2억4천만원 미만이어야 신청할 수 있습니다. 맞벌이는 본인과 배우자의 총급여액 등이 각각 300만원 이상인 가구입니다.",
          },
          {
            law: "조세특례제한법 제100조의5",
            detail:
              "가구별 산정식으로 계산합니다. 단독가구는 400만원 미만이면 총급여액 등 × 165/400, 400만~900만원은 165만원, 900만~2,200만원은 165만원 − (총급여액 등 − 900만원) × 165/1,300. 배우자 소득은 합산하고, 재산이 1억7천만원 이상이면 50%입니다.",
          },
          {
            law: "조세특례제한법 제100조의7",
            detail:
              "기한 후 신청은 산정액의 95%입니다. 산정액이 1만5천원 미만이면 지급하지 않고, 소득이 늘수록 증가하는 구간에서 10만원 미만이면 10만원, 감소하는 구간에서 3만원 미만이면 3만원을 줍니다.",
          },
          {
            law: "조세특례제한법 시행령 제100조의4",
            detail:
              "재산은 토지·건축물·주택, 승용자동차, 전세금(임차보증금 포함), 현금·예금·적금 등 금융재산, 회원권, 유가증권, 부동산을 취득할 권리를 합합니다. 소유기준일은 해당 연도 6월 1일이고, 주택 전세금은 기준시가를 바탕으로 국세청장이 고시하는 금액(계약서 금액이 더 적으면 그 금액)으로 평가합니다.",
          },
          {
            law: "조세특례제한법 제100조의6",
            detail:
              "정기 신청은 5월 종합소득세 신고 기간, 반기 신청은 9월 1~15일(상반기분)과 다음 해 3월 1~15일(하반기분), 기한 후 신청은 정기 신청기간이 끝난 다음 날부터 6개월 안입니다.",
          },
        ]}
        note="실제 지급액은 대통령령 근로장려금산정표(구간별 금액)를 적용하므로 이 산정식 결과와 수천 원 차이가 날 수 있습니다. 사업소득은 업종별 조정률을 곱한 금액이 '총급여액 등'이 되며, 국세 체납이 있으면 환급액의 30% 한도에서 먼저 충당됩니다."
        examples={[
          {
            title: "단독가구 · 연 근로소득 1,500만원 · 재산 5,000만원",
            steps: [
              "총소득 1,500만원 < 2,200만원, 재산 2억4천만원 미만 → 신청 가능",
              "900만~2,200만원 구간 → 165만원 − (1,500만 − 900만) × 165/1,300",
              "= 1,650,000 − 761,538",
            ],
            result: "근로장려금 약 888,461원",
          },
          {
            title: "홑벌이 · 본인 2,000만원 · 배우자 소득 없음",
            steps: [
              "1,400만~3,200만원 구간 → 285만원 − (2,000만 − 1,400만) × 285/1,800",
              "= 2,850,000 − 950,000",
            ],
            result: "근로장려금 1,900,000원",
          },
          {
            title: "맞벌이 · 부부 합산 3,000만원 · 재산 1억8천만원",
            steps: [
              "1,700만~4,400만원 구간 → 330만원 − (3,000만 − 1,700만) × 330/2,700 = 1,711,111원",
              "재산 1억7천만원 이상 → 50% 감액",
            ],
            result: "근로장려금 약 855,555원",
          },
        ]}
        pitfalls={[
          {
            heading: "재산은 부채를 빼지 않고 셉니다",
            body:
              "전세금에 전세대출이 끼어 있어도 대출을 빼지 않고 전세금 평가액을 그대로 재산에 넣습니다. 대출을 빼고 계산해 대상이라고 생각했다가 탈락하는 경우가 많습니다. 재산은 그해 6월 1일 기준입니다.",
          },
          {
            heading: "부모님과 따로 사는 20대는 단독가구입니다",
            body:
              "주민등록상 따로 살면 부모 재산은 가구 재산에 들어가지 않습니다. 반대로 같은 세대이면 부모님 집과 예금도 가구원 재산에 합쳐져 요건을 넘기 쉽습니다.",
          },
          {
            heading: "기한 후 신청은 5%가 깎입니다",
            body:
              "5월에 안내문을 못 봤다면 11월 말까지 기한 후 신청을 할 수 있지만 95%만 받습니다. 5월 신청을 달력에 표시해 두세요.",
          },
        ]}
        sources={[
          {
            label: "조세특례제한법 제100조의5 (국가법령정보센터)",
            href: "https://www.law.go.kr/법령/조세특례제한법/제100조의5",
          },
          { label: "국세청 홈택스", href: "https://www.hometax.go.kr" },
        ]}
      />

      <section className="mt-10 rounded-2xl border border-border-soft bg-card p-5">
        <h2 className="mb-3 font-bold">함께 확인하세요</h2>
        <ul className="space-y-2 text-[15px]">
          <li>
            <Link href="/calc/income-tax" className="text-accent underline-offset-4 hover:underline">
              종합소득세 계산기 →
            </Link>
          </li>
          <li>
            <Link href="/calc/year-end" className="text-accent underline-offset-4 hover:underline">
              연말정산 계산기 →
            </Link>
          </li>
        </ul>
      </section>
      <CalcGuides calcHref="/calc/eitc" />
      <RelatedTools calc="/calc/eitc" />
    </div>
  );
}
