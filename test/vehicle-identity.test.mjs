import assert from "node:assert/strict";
import fs from "node:fs/promises";
import test from "node:test";
import {
  analyzeDetail,
  applyRepresentativeState,
  createListingEvent,
  findPreviousListing,
  formatDuplicateListingLog,
  getListingInspection,
  normalizeVehicleNo,
  recordDetailFailure,
  recordDetailSuccess,
  selectRepresentativeCandidates
} from "../src/lib.mjs";

const rawConfig = JSON.parse(
  await fs.readFile(
    new URL("../config.json", import.meta.url),
    "utf8"
  )
);
const config = rawConfig.profiles[0];

const detailHtml = await fs.readFile(
  new URL(
    "./fixtures/detail-preloaded.html",
    import.meta.url
  ),
  "utf8"
);

const firstSeenAt =
  "2026-07-18T00:00:00.000Z";

const now =
  "2026-07-20T00:00:00.000Z";

function listing(overrides = {}) {
  return {
    id: "42023180",
    title: "모델 3 롱 레인지 AWD",
    url: "https://fem.encar.com/cars/detail/42023180",
    yearMonth: "2022-09",
    mileageKm: 92000,
    priceKrw: 38500000,
    region: "서울",
    contracted: false,
    vehicleNo: "12가3456",
    option: "FSD",
    saleType: "NORMAL",
    monthlyFeeKrw: null,
    rentalUsageHistory: null,
    totalLossHistory: null,
    ...overrides
  };
}

function previousState(overrides = {}) {
  return {
    ...listing(),
    firstSeenAt,
    lastSeenAt: firstSeenAt,
    lastEvaluatedAt: firstSeenAt,
    ...overrides
  };
}

function eventFor(
  previous,
  current,
  notifyPriceIncrease = true
) {
  const inspection = getListingInspection(
    previous,
    current
  );

  return createListingEvent({
    runMode: "normal",
    wasInitialized: true,
    inspection,
    previous,
    listing: current,
    detailSucceeded: true,
    notifyPriceIncrease
  });
}

test("상세 분석은 __PRELOADED_STATE__의 차량 식별자를 사용한다", () => {
  const analyzed = analyzeDetail(
    detailHtml,
    listing({
      vehicleNo: undefined
    }),
    config
  );

  assert.equal(
    analyzed.vehicleNo,
    "12가3456"
  );

  assert.equal(
    analyzed.vehicleId,
    "42023180"
  );

  assert.equal(
    analyzed.queryCarId,
    "42023180"
  );
});

test("구조화 색상과 옵션 및 판매자 설명을 함께 분석한다", () => {
  const analyzed = analyzeDetail(
    detailHtml,
    listing(),
    config
  );

  assert.equal(
    analyzed.colorName,
    "검정색"
  );

  assert.equal(
    analyzed.hasFsd,
    true
  );

  assert.equal(
    analyzed.hasEap,
    true
  );

  assert.equal(
    analyzed.option,
    "FSD"
  );

  assert.equal(
    analyzed.optionSource,
    "판매자 설명"
  );
});

test("차량번호의 공백과 하이픈을 제거해 정규화한다", () => {
  assert.equal(
    normalizeVehicleNo(" 12가 3456 "),
    "12가3456"
  );

  assert.equal(
    normalizeVehicleNo("123가-4567"),
    "123가4567"
  );
});

test("차량번호가 없거나 형식이 잘못되면 null을 반환한다", () => {
  const analyzed = analyzeDetail(
    "<html></html>",
    listing({
      vehicleNo: undefined
    }),
    config
  );

  assert.equal(
    analyzed.vehicleNo,
    null
  );

  assert.equal(
    normalizeVehicleNo("차량번호 없음"),
    null
  );

  assert.equal(
    normalizeVehicleNo("12가345"),
    null
  );
});

test("잘못된 __PRELOADED_STATE__ JSON이면 본문 문구만으로 옵션을 확정하지 않는다", () => {
  const html =
    "<html><body>FSD 포함, EAP, 빨간색</body><script>__PRELOADED_STATE__ = {잘못된 JSON}</script></html>";

  const analyzed = analyzeDetail(
    html,
    listing({
      vehicleNo: undefined
    }),
    config
  );

  assert.equal(
    analyzed.vehicleNo,
    null
  );

  assert.equal(
    analyzed.vehicleId,
    null
  );

  assert.equal(
    analyzed.queryCarId,
    null
  );

  assert.equal(
    analyzed.colorName,
    null
  );

  assert.equal(
    analyzed.hasFsd,
    false
  );

  assert.equal(
    analyzed.hasEap,
    false
  );

  assert.equal(
    analyzed.option,
    "미확인"
  );
});

test("현재 매물 ID와 일치하는 상태를 차량번호보다 먼저 연결한다", () => {
  const exact = previousState({
    vehicleNo: "34나5678"
  });

  const other = previousState({
    id: "41000000",
    vehicleNo: "12가3456"
  });

  const match = findPreviousListing(
    {
      "42023180": exact,
      "41000000": other
    },
    listing({
      vehicleNo: "12가3456"
    })
  );

  assert.equal(
    match.matchedBy,
    "listingId"
  );

  assert.equal(
    match.previous,
    exact
  );
});

test("다른 매물 ID라도 차량번호가 같으면 기존 상태로 연결한다", () => {
  const previous = previousState();

  const current = listing({
    id: "43000000",
    url: "https://fem.encar.com/cars/detail/43000000"
  });

  const match = findPreviousListing(
    {
      "42023180": previous
    },
    current
  );

  const inspection = getListingInspection(
    match.previous,
    current
  );

  assert.equal(
    match.matchedBy,
    "vehicleNo"
  );

  assert.equal(
    match.previousListingId,
    "42023180"
  );

  assert.equal(
    inspection.isNew,
    false
  );
});

test("새 매물번호의 미확정 기록은 다른 매물번호의 확정 가격으로 대체하지 않는다", () => {
  const previous = previousState({ priceKrw: 39000000 });
  const current = listing({
    id: "43000000",
    url: "https://fem.encar.com/cars/detail/43000000",
    priceKrw: 38500000
  });
  const failed = recordDetailFailure(
    undefined,
    { ...current, vehicleNo: null },
    "2026-07-19T00:00:00.000Z",
    "timeout",
    true
  );

  const match = findPreviousListing({
    [previous.id]: previous,
    [current.id]: failed
  }, current);
  const inspection = getListingInspection(match.previous, current);
  const record = recordDetailSuccess(match.previous, current, current, now, true);

  assert.equal(match.matchedBy, "listingId");
  assert.equal(match.previousListingId, current.id);
  assert.equal(match.previous, failed);
  assert.equal(inspection.isNew, true);
  assert.equal(inspection.shouldInspect, true);
  assert.equal(inspection.priceDropped, false);
  assert.equal(inspection.priceIncreased, false);
  // Candidate-level new is suppressed by processProfile for an already known vehicle.
  assert.equal(eventFor(match.previous, current).kind, "new");
  assert.equal(record.firstSeenAt, "2026-07-19T00:00:00.000Z");
  assert.equal(record.previousListingId, undefined);
  assert.equal(record.priceKrw, current.priceKrw);
  assert.equal(previous.priceKrw, 39000000);
});

test("같은 차량번호 재등록의 가격이 같으면 알림을 만들지 않는다", () => {
  const previous = previousState();

  const current = listing({
    id: "43000000"
  });

  assert.equal(
    eventFor(previous, current),
    null
  );
});

test("같은 차량의 다른 매물번호가 더 저렴해도 가격 인하 알림을 만들지 않는다", () => {
  const previous = previousState({ priceKrw: 39000000 });
  const current = listing({
    id: "43000000",
    url: "https://fem.encar.com/cars/detail/43000000",
    priceKrw: 38500000
  });
  assert.equal(eventFor(previous, current), null);
  const record = recordDetailSuccess(previous, current, current, now, true);
  assert.equal(record.id, current.id);
  assert.equal(record.url, current.url);
  assert.equal(record.previousListingId, previous.id);
  assert.equal(record.firstSeenAt, firstSeenAt);
  assert.equal(record.priceKrw, current.priceKrw);
  assert.equal(previous.priceKrw, 39000000);
  // The same listing ID must still emit a real decrease.
  const sameId = { ...current, id: previous.id, url: previous.url };
  const event = eventFor(previous, sameId);
  assert.equal(event.kind, "price_decrease");
  assert.equal(event.previousPriceKrw, 39000000);
  assert.equal(event.newPriceKrw, 38500000);
});

test("같은 차량의 다른 매물번호는 인상을 알리지 않고 같은 매물번호는 설정에 따른다", () => {
  const previous = previousState({ priceKrw: 38000000 });
  const current = listing({ id: "43000000", priceKrw: 38500000 });
  assert.equal(eventFor(previous, current, true), null);
  assert.equal(eventFor(previous, current, false), null);
  const sameId = { ...current, id: previous.id, url: previous.url };
  const event = eventFor(previous, sameId, true);
  assert.equal(event.kind, "price_increase");
  assert.equal(event.previousPriceKrw, 38000000);
  assert.equal(event.newPriceKrw, 38500000);
  assert.equal(eventFor(previous, sameId, false), null);
});

test("같은 실행의 동일 차량은 상세 성공과 검색 순서로 대표 한 건만 남긴다", () => {
  const failed = {
    order: 0,
    listing: listing({
      id: "1"
    }),
    detailSucceeded: false,
    event: {
      type: "신규"
    }
  };

  const contracted = {
    order: 1,
    listing: listing({
      id: "2",
      contracted: true
    }),
    detailSucceeded: true,
    event: {
      type: "신규"
    }
  };

  const representative = {
    order: 2,
    listing: listing({
      id: "3"
    }),
    detailSucceeded: true,
    event: {
      type: "신규"
    }
  };

  const selected =
    selectRepresentativeCandidates([
      failed,
      contracted,
      representative
    ]);

  assert.equal(
    selected.representatives.length,
    1
  );

  assert.equal(
    selected.representatives[0]
      .listing.id,
    "2"
  );

  assert.equal(
    selected.representatives.filter(
      (item) => item.event
    ).length,
    1
  );

  assert.equal(
    selected.duplicates.length,
    2
  );
});

test("동일 우선순위의 중복은 검색 결과에서 먼저 나온 매물을 대표로 선택한다", () => {
  const first = {
    listing: listing({
      id: "1"
    }),
    detailSucceeded: true
  };

  const second = {
    listing: listing({
      id: "2"
    }),
    detailSucceeded: true
  };

  const selected =
    selectRepresentativeCandidates([
      first,
      second
    ]);

  assert.equal(
    selected.representatives[0]
      .listing.id,
    "1"
  );
});

test("차량번호 미확인 매물은 서로 다른 매물 ID 기준으로 각각 처리한다", () => {
  const selected =
    selectRepresentativeCandidates([
      {
        listing: listing({
          id: "1",
          vehicleNo: null
        }),
        detailSucceeded: true
      },
      {
        listing: listing({
          id: "2",
          vehicleNo: null
        }),
        detailSucceeded: true
      }
    ]);

  assert.equal(
    selected.representatives.length,
    2
  );

  assert.equal(
    selected.duplicates.length,
    0
  );
});

test("중복 로그에는 차량번호 전체를 노출하지 않는다", () => {
  const representative = {
    listing: listing({
      id: "1"
    })
  };

  const duplicate = {
    listing: listing({
      id: "2"
    })
  };

  const log =
    formatDuplicateListingLog(
      representative,
      duplicate
    );

  assert.match(
    log,
    /12가\*{4}/
  );

  assert.doesNotMatch(
    log,
    /12가3456/
  );
});

test("같은 차량의 다른 매물번호가 대표가 되어도 이전 가격 이력을 유지한다", () => {
  const previous = previousState();
  const listings = { [previous.id]: previous };
  const current = listing({ id: "43000000", priceKrw: 32000000 });
  const result = applyRepresentativeState(listings, {
    listing: current,
    stateRecord: previousState({ ...current, previousListingId: previous.id })
  });
  assert.deepEqual(Object.keys(listings).sort(), [previous.id, current.id]);
  assert.deepEqual(result.removedListingIds, []);
  assert.deepEqual(listings[previous.id], { ...previous, isRepresentative: false });
  assert.equal(listings[current.id].priceKrw, 32000000);
  assert.equal(listings[current.id].isRepresentative, true);
  assert.equal(listings[current.id].previousListingId, previous.id);
});

test("이전 대표 매물번호는 previousListingId와 독립 가격 이력으로 함께 보존한다", () => {
  const previous = previousState();
  const listings = { [previous.id]: previous };
  const current = listing({ id: "43000000", priceKrw: 32000000 });
  const result = applyRepresentativeState(listings, {
    listing: current,
    stateRecord: previousState(current)
  });
  assert.deepEqual(result.removedListingIds, []);
  assert.equal(result.stateRecord.previousListingId, previous.id);
  assert.equal(listings[current.id].previousListingId, previous.id);
  assert.deepEqual(listings[previous.id], { ...previous, isRepresentative: false });
  assert.equal(listings[current.id].priceKrw, 32000000);
  assert.equal(listings[current.id].isRepresentative, true);
});

test("동일 차량의 과거 매물가격을 모두 보존하면서 대표는 한 건만 지정한다", () => {
  const first = previousState({
    id: "41000000", priceKrw: 40000000,
    lastSeenAt: "2026-07-18T00:00:00.000Z"
  });
  const second = previousState({
    priceKrw: 39000000,
    lastSeenAt: "2026-07-19T00:00:00.000Z"
  });
  const listings = { [first.id]: first, [second.id]: second };
  const current = listing({ id: "43000000", priceKrw: 32000000 });
  applyRepresentativeState(listings, { listing: current, stateRecord: previousState(current) });
  assert.deepEqual(Object.keys(listings).sort(), [first.id, second.id, current.id]);
  assert.deepEqual(listings[first.id], { ...first, isRepresentative: false });
  assert.deepEqual(listings[second.id], { ...second, isRepresentative: false });
  assert.equal(listings[current.id].priceKrw, 32000000);
  assert.equal(listings[current.id].previousListingId, second.id);
  assert.deepEqual(Object.values(listings).filter(r => r.isRepresentative).map(r => r.id), [current.id]);
});

test("대표가 바뀌어도 같은 차량의 가격 이력과 다른 차량의 상태를 유지한다", () => {
  const previous = previousState();
  const other = previousState({ id: "44000000", vehicleNo: "34나5678" });
  const listings = { [previous.id]: previous, [other.id]: other };
  const current = listing({ id: "43000000", priceKrw: 32000000 });
  applyRepresentativeState(listings, { listing: current, stateRecord: previousState(current) });
  assert.deepEqual(listings[previous.id], { ...previous, isRepresentative: false });
  assert.equal(listings[other.id], other);
  assert.equal(listings[current.id].priceKrw, 32000000);
  assert.equal(listings[current.id].isRepresentative, true);
});

test("vehicleNo가 null인 서로 다른 매물 ID는 모두 유지한다", () => {
  const first = listing({
    id: "1",
    vehicleNo: null
  });

  const second = listing({
    id: "2",
    vehicleNo: null
  });

  const listings = {};

  applyRepresentativeState(
    listings,
    {
      listing: first,
      stateRecord: first
    }
  );

  applyRepresentativeState(
    listings,
    {
      listing: second,
      stateRecord: second
    }
  );

  assert.deepEqual(
    Object.keys(listings),
    ["1", "2"]
  );
});

test("같은 실행의 중복 후보는 모두 저장하고 선택된 대표만 표시한다", () => {
  const first = listing({ id: "1", priceKrw: 39000000 });
  const representative = listing({ id: "2", priceKrw: 32000000 });
  const selected = selectRepresentativeCandidates([
    { listing: first, stateRecord: first, detailSucceeded: false },
    { listing: representative, stateRecord: representative, detailSucceeded: true }
  ]);
  const listings = {};
  for (const { duplicate } of selected.duplicates) {
    applyRepresentativeState(listings, { ...duplicate, isRepresentative: false });
  }
  for (const candidate of selected.representatives) {
    applyRepresentativeState(listings, { ...candidate, isRepresentative: true });
  }
  assert.deepEqual(Object.keys(listings).sort(), ["1", "2"]);
  assert.equal(listings["1"].priceKrw, 39000000);
  assert.equal(listings["1"].isRepresentative, false);
  assert.equal(listings["2"].priceKrw, 32000000);
  assert.equal(listings["2"].isRepresentative, true);
  assert.equal(listings["2"].previousListingId, undefined);
});
