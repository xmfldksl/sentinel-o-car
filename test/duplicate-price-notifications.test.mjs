
import assert from "node:assert/strict";
import test from "node:test";
import { main, processProfile } from "../src/index.mjs";
import { mergeProfileEvents } from "../src/runtime.mjs";
import { formatTelegramMessage } from "../src/lib.mjs";

const A = "90000001";
const B = "90000002";
const vehicleNo = "12가3456";

const detailUrl = (id) =>
  `https://fem.encar.com/cars/detail/${id}`;

function priceEvent(id, overrides = {}) {
  const base = {
    kind: "price_decrease",
    type: "가격 인하 34,500,000원 → 33,500,000원",
    previousPriceKrw: 34500000,
    newPriceKrw: 33500000,
    detailSucceeded: true,
    profileId: "profile-a",
    profileName: "profile-a",
    observedAt: "2026-12-02T05:47:00.000Z",
    listing: {
      id,
      url: detailUrl(id),
      vehicleNo,
      title: "모델 3 롱 레인지 AWD",
      priceKrw: 33500000,
      saleType: "NORMAL",
      conditionStatus: "조건 충족",
      conditionReasons: []
    }
  };

  return {
    ...base,
    ...overrides,
    listing: {
      ...base.listing,
      ...overrides.listing
    }
  };
}

test("동일 차량의 동일 가격 인하는 한 건으로 병합한다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B)
  ]);

  assert.equal(events.length, 1);

  assert.deepEqual(
    events[0].stateTargets
      .map((target) => target.stateListingId)
      .sort(),
    [A, B]
  );
});

test("동일 차량의 동일 가격 인상도 한 건으로 병합한다", () => {
  const increase = {
    kind: "price_increase",
    type: "가격 인상 33,500,000원 → 34,500,000원",
    previousPriceKrw: 33500000,
    newPriceKrw: 34500000,
    listing: {
      priceKrw: 34500000
    }
  };

  const events = mergeProfileEvents([
    priceEvent(A, increase),
    priceEvent(B, increase)
  ]);

  assert.equal(events.length, 1);
  assert.equal(events[0].stateTargets.length, 2);
});

test("이전 가격이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, {
      previousPriceKrw: 35000000
    })
  ]);

  assert.equal(events.length, 2);
});

test("변경 가격이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, {
      newPriceKrw: 33000000,
      listing: { priceKrw: 33000000 }
    })
  ]);

  assert.equal(events.length, 2);
});

test("차량번호가 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, {
      listing: { vehicleNo: "34나5678" }
    })
  ]);

  assert.equal(events.length, 2);
});

test("차량번호 미확인 매물은 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A, {
      listing: { vehicleNo: null }
    }),
    priceEvent(B, {
      listing: { vehicleNo: null }
    })
  ]);

  assert.equal(events.length, 2);
});

test("판매방식이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, {
      listing: {
        saleType: "LEASE",
        monthlyFeeKrw: 800000
      }
    })
  ]);

  assert.equal(events.length, 2);
});

test("리스 월 납입금이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A, {
      listing: {
        saleType: "LEASE",
        monthlyFeeKrw: 800000
      }
    }),
    priceEvent(B, {
      listing: {
        saleType: "LEASE",
        monthlyFeeKrw: 900000
      }
    })
  ]);

  assert.equal(events.length, 2);
});

test("가격 조건 판정이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, {
      listing: {
        conditionStatus: "가격 초과",
        conditionReasons: ["가격 기준 초과"]
      }
    })
  ]);

  assert.equal(events.length, 2);
});

test("Tesla 옵션이 다르면 병합하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A, {
      showTeslaOption: true,
      listing: { option: "EAP" }
    }),
    priceEvent(B, {
      showTeslaOption: true,
      listing: { option: "FSD" }
    })
  ]);

  assert.equal(events.length, 2);
});

test("기존 동일 매물번호의 프로필 간 병합을 유지한다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(A, {
      profileId: "profile-b",
      profileName: "profile-b"
    })
  ]);

  assert.equal(events.length, 1);

  assert.deepEqual(
    events[0].profileNames.sort(),
    ["profile-a", "profile-b"]
  );

  assert.equal(events[0].stateTargets.length, 2);
});

const searchUrl = new URL(
  "https://car.encar.com/list/car"
);

searchUrl.searchParams.set("page", "1");
searchUrl.searchParams.set(
  "search",
  JSON.stringify({
    type: "car",
    action: "(And.Synthetic.Price)"
  })
);

const profile = {
  id: "duplicate-price-test",
  name: "duplicate-price-test",
  enabled: true,
  searchUrl: searchUrl.toString(),
  isTesla: false,
  titleFilter: {
    requiredAll: [],
    requiredAny: [],
    excludedAny: []
  },
  price: {
    maxPriceKrw: 35000000
  }
};

function listHtml(rows) {
  const anchors = rows.map(({ id, price }) => `
    <a href="${detailUrl(id)}">
      모델 3 롱 레인지 AWD
      22/09식 90,000 km 전기 경기 ${price} 만원
    </a>
  `).join("");

  const data = {
    cars: {
      list: rows.map(({ id }) => ({
        id: Number(id),
        modelName: "모델 3",
        gradeName: "롱 레인지",
        gradeDetailName: "AWD"
      }))
    }
  };

  return `
    <html><body>
      ${anchors}
      <script>
        __PRELOADED_STATE__ = ${JSON.stringify(data)};
      </script>
    </body></html>
  `;
}

function detailHtml(row) {
  return `
    <html><body><script>
      __PRELOADED_STATE__ = ${JSON.stringify({
        cars: {
          base: {
            vehicleNo,
            spec: { colorName: "흰색" },
            advertisement: { price: row.price }
          }
        }
      })};
    </script></body></html>
  `;
}

async function run(
  rows,
  rawState = {
    schemaVersion: 2,
    profiles: {
      [profile.id]: { listings: {} }
    }
  },
  { profiles = [profile], nowIso } = {}
) {
  const sent = [];
  let savedState;

  const logger = {
    log() {},
    warn() {}
  };

  const result = await main({
    nowIso,
    environment: {
      RUN_MODE: "normal"
    },
    rawConfig: {
      configVersion: 2,
      notifyPriceIncrease: true,
      maxPages: 1,
      requestDelayMs: 0,
      profiles
    },
    rawState,
    logger,
    saveJsonImpl: async (_path, state) => {
      savedState = structuredClone(state);
    },
    createTelegramSenderImpl: () => ({
      async send(text) {
        assert.ok(text.length <= 4096);
        sent.push(text);

        return {
          message_id: 100 + sent.length
        };
      }
    }),
    processProfileImpl: (args) =>
      processProfile({
        ...args,
        logger,
        requestPacer: {
          async wait() {}
        },
        fetchTextImpl: async (url) => {
          if (url.includes("car.encar.com/list/car")) {
            return listHtml(rows);
          }

          const row = rows.find(({ id }) =>
            url.includes(`/cars/detail/${id}`)
          );

          assert.ok(row);
          return detailHtml(row);
        }
      })
  });

  return {
    result,
    state: savedState,
    sent
  };
}

function rows(priceA, priceB) {
  return [
    { id: A, price: priceA },
    { id: B, price: priceB }
  ];
}

test("같은 회차의 동일 가격 인하는 링크 두 개를 포함한 알림 한 건을 전송한다", async () => {
  const baseline = await run(rows(3450, 3450));

  const changed = await run(
    rows(3350, 3350),
    baseline.state
  );

  assert.equal(changed.result.notificationCount, 1);
  assert.equal(changed.sent.length, 1);

  const message = changed.sent[0];

  assert.ok(message.includes(detailUrl(A)));
  assert.ok(message.includes(detailUrl(B)));
  assert.ok(message.includes("동일 가격변동 매물글 2건"));

  const listings =
    changed.state.profiles[profile.id].listings;

  assert.equal(listings[A].priceKrw, 33500000);
  assert.equal(listings[B].priceKrw, 33500000);

  assert.equal(listings[A].telegramMessageId, 101);
  assert.equal(listings[B].telegramMessageId, 101);

  const repeated = await run(
    rows(3350, 3350),
    changed.state
  );

  assert.equal(repeated.result.notificationCount, 0);
  assert.deepEqual(repeated.sent, []);
});

test("서로 다른 회차의 동일 가격변동은 각각 전송한다", async () => {
  const baseline = await run(rows(3450, 3450));

  const first = await run(
    rows(3350, 3450),
    baseline.state
  );

  assert.equal(first.sent.length, 1);
  assert.ok(first.sent[0].includes(detailUrl(A)));
  assert.ok(!first.sent[0].includes(detailUrl(B)));

  const second = await run(
    rows(3350, 3350),
    first.state
  );

  assert.equal(second.sent.length, 1);
  assert.ok(second.sent[0].includes(detailUrl(B)));
  assert.ok(!second.sent[0].includes(detailUrl(A)));
});

test("공백과 하이픈을 정규화한 차량번호로 가격변동을 병합한다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, { listing: { vehicleNo: " 12 가-3456 " } })
  ]);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].priceChangeListings.map(({ id }) => id), [A, B]);
});

test("판매방식이 없거나 미확인인 매물은 서로 병합하지 않는다", () => {
  for (const saleType of [undefined, null, "", "UNKNOWN"]) {
    const events = mergeProfileEvents([
      priceEvent(A, { listing: { saleType } }),
      priceEvent(B, { listing: { saleType } })
    ]);
    assert.equal(events.length, 2);
  }
});

test("같은 리스 또는 렌트 월 납입금 조건은 병합한다", () => {
  for (const saleType of ["LEASE", "RENT"]) {
    const listing = { saleType, monthlyFeeKrw: 800000 };
    assert.equal(mergeProfileEvents([
      priceEvent(A, { listing }),
      priceEvent(B, { listing })
    ]).length, 1);
  }
});

test("리스와 렌트 월 납입금이 미확인이거나 유효하지 않으면 분리한다", () => {
  for (const saleType of ["LEASE", "RENT"]) {
    for (const monthlyFeeKrw of [undefined, null, NaN, -1, "800000"]) {
      const listing = { saleType, monthlyFeeKrw };
      assert.equal(mergeProfileEvents([
        priceEvent(A, { listing }),
        priceEvent(B, { listing })
      ]).length, 2);
    }
  }
});

test("가격변동 유형 또는 렌트 월 납입금이 다르면 분리한다", () => {
  assert.equal(mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, { kind: "price_increase" })
  ]).length, 2);
  assert.equal(mergeProfileEvents([
    priceEvent(A, { listing: { saleType: "RENT", monthlyFeeKrw: 800000 } }),
    priceEvent(B, { listing: { saleType: "RENT", monthlyFeeKrw: 900000 } })
  ]).length, 2);
});

test("가격 조건 사유가 다르거나 판정이 없으면 분리한다", () => {
  assert.equal(mergeProfileEvents([
    priceEvent(A),
    priceEvent(B, { listing: { conditionReasons: ["가격 초과"] } })
  ]).length, 2);
  const listing = { conditionStatus: undefined, conditionReasons: [] };
  assert.equal(mergeProfileEvents([
    priceEvent(A, { listing }),
    priceEvent(B, { listing })
  ]).length, 2);
});

test("Tesla 옵션 표시 여부가 다르면 분리하고 같은 표시 문맥은 병합한다", () => {
  const tesla = { showTeslaOption: true, listing: { option: "EAP" } };
  assert.equal(mergeProfileEvents([
    priceEvent(A, tesla),
    priceEvent(B, { listing: { option: "EAP" } })
  ]).length, 2);
  const [merged] = mergeProfileEvents([priceEvent(A, tesla), priceEvent(B, tesla)]);
  assert.equal(merged.stateTargets.length, 2);
  const text = formatTelegramMessage(merged.type, merged.listing, merged);
  assert.ok(text.includes("EAP"));
  assert.ok(text.includes("동일 가격변동 매물글 2건"));
});

test("확정 가격이나 상세 표시가 충돌하는 이벤트는 차량 단위로 병합하지 않는다", () => {
  for (const overrides of [
    { previousPriceKrw: null },
    { newPriceKrw: null },
    { listing: { priceKrw: 33000000 } },
    { listing: { detailFailed: true } }
  ]) {
    assert.equal(mergeProfileEvents([
      priceEvent(A), priceEvent(B, overrides)
    ]).length, 2);
  }
});

test("프로필 병합 후 차량 병합에서도 모든 상태 대상을 보존하고 링크를 중복하지 않는다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B),
    priceEvent(A, { profileId: "profile-b", profileName: "profile-b" }),
    priceEvent(B, { profileId: "profile-b", profileName: "profile-b" })
  ]);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0].profileNames, ["profile-a", "profile-b"]);
  assert.equal(events[0].stateTargets.length, 4);
  const text = formatTelegramMessage(events[0].type, events[0].listing, events[0]);
  assert.equal(text.split(detailUrl(A)).length - 1, 1);
  assert.equal(text.split(detailUrl(B)).length - 1, 1);
});

test("복수 링크는 기존 URL 정규화를 재사용하며 단일 링크 형식을 보존한다", () => {
  const event = priceEvent(A);
  const single = formatTelegramMessage(event.type, event.listing);
  assert.equal(formatTelegramMessage(event.type, event.listing, {
    priceChangeListings: [{ url: `${detailUrl(A)}?test=value#anchor` }]
  }), single);
  const multiple = formatTelegramMessage(event.type, event.listing, {
    priceChangeListings: [
      event.listing,
      { url: `${detailUrl(B)}?test=value#anchor` },
      { id: B }
    ]
  });
  assert.equal(multiple, single.replace(detailUrl(A),
    `동일 가격변동 매물글 2건\n${detailUrl(A)}\n${detailUrl(B)}`));
});

test("신규 삭제 재등록 현재매물 이벤트는 차량 단위 추가 병합 대상이 아니다", () => {
  for (const kind of ["new", "deleted", "relisted", "current"]) {
    const events = mergeProfileEvents([
      priceEvent(A, { kind }), priceEvent(B, { kind })
    ]);
    assert.equal(events.length, 2);
    assert.ok(events.every((event) => event.priceChangeListings === undefined));
  }
});

test("복수 프로필의 모든 매물에 같은 전송 ID와 시각을 기록하고 다음 회차 이력을 유지한다", async () => {
  const profiles = [profile, { ...profile, id: "duplicate-price-second", name: "두 번째 조건" }];
  let tick = 0;
  const options = {
    profiles,
    nowIso: () => new Date(Date.UTC(2026, 11, 2, 6, 0, tick++)).toISOString()
  };
  const baseline = await run(rows(3450, 3450), undefined, options);
  const changed = await run(rows(3350, 3350), baseline.state, options);
  assert.equal(changed.sent.length, 1);
  const records = profiles.flatMap(({ id }) => Object.values(changed.state.profiles[id].listings));
  assert.equal(records.length, 4);
  assert.deepEqual([...new Set(records.map((record) => record.telegramMessageId))], [101]);
  assert.deepEqual([...new Set(records.map((record) => record.telegramSentAt))], ["2026-12-02T06:00:00.000Z"]);
  for (const { id } of profiles) {
    for (const listingId of [A, B]) {
      const previous = baseline.state.profiles[id].listings[listingId];
      const current = changed.state.profiles[id].listings[listingId];
      assert.equal(current.priceKrw, 33500000);
      assert.equal(current.firstSeenAt, previous.firstSeenAt);
      assert.equal(current.isRepresentative, previous.isRepresentative);
    }
  }
  const repeated = await run(rows(3350, 3350), changed.state, options);
  assert.deepEqual(repeated.sent, []);
  const increased = await run(rows(3450, 3450), repeated.state, options);
  assert.equal(increased.sent.length, 1);
  assert.ok(increased.sent[0].includes("가격 인상"));
});

test("병합 메시지가 정확히 4096자이면 유지하고 초과하면 링크 손실 없이 분리한다", () => {
  const initial = mergeProfileEvents([priceEvent(A), priceEvent(B)])[0];
  const length = formatTelegramMessage(initial.type, initial.listing, initial).length;
  const padding = "가".repeat(4096 - length);
  const title = initial.listing.title + padding;
  const exact = mergeProfileEvents([
    priceEvent(A, { listing: { title } }),
    priceEvent(B, { listing: { title } })
  ]);
  assert.equal(exact.length, 1);
  assert.equal(formatTelegramMessage(exact[0].type, exact[0].listing, exact[0]).length, 4096);
  const warnings = [];
  const overflow = mergeProfileEvents([
    priceEvent(A, { listing: { title: title + "가" } }),
    priceEvent(B, { listing: { title: title + "가" } })
  ], { warn: (message) => warnings.push(message) });
  assert.equal(overflow.length, 2);
  assert.equal(warnings.length, 1);
  for (const event of overflow) {
    const text = formatTelegramMessage(event.type, event.listing, event);
    assert.ok(text.length <= 4096);
    assert.ok(text.includes(detailUrl(event.listing.id)));
  }
});

test("다수 매물글은 길이 한도 안에서 나누고 모든 링크와 각 전송 이력을 보존한다", async () => {
  const manyRows = Array.from({ length: 100 }, (_, index) => ({
    id: String(91000000 + index), price: 3450
  }));
  const baseline = await run(manyRows);
  let tick = 0;
  const changed = await run(manyRows.map((row) => ({ ...row, price: 3350 })), baseline.state, {
    nowIso: () => new Date(Date.UTC(2026, 11, 2, 7, 0, tick++)).toISOString()
  });
  assert.ok(changed.sent.length > 1);
  assert.ok(changed.sent.length < manyRows.length);
  const urls = changed.sent.flatMap((text) => text.match(/https:\/\/fem\.encar\.com\/cars\/detail\/\d+/g));
  assert.equal(urls.length, manyRows.length);
  assert.equal(new Set(urls).size, manyRows.length);
  const records = changed.state.profiles[profile.id].listings;
  for (const row of manyRows) {
    const messageIndex = changed.sent.findIndex((text) => text.includes(detailUrl(row.id)));
    assert.ok(messageIndex >= 0);
    assert.equal(records[row.id].priceKrw, 33500000);
    assert.equal(records[row.id].telegramMessageId, 101 + messageIndex);
    assert.equal(records[row.id].telegramSentAt,
      new Date(Date.UTC(2026, 11, 2, 7, 0, messageIndex)).toISOString());
  }
  assert.deepEqual((await run(manyRows.map((row) => ({ ...row, price: 3350 })), changed.state)).sent, []);
});

function assertAmbiguousProfileGroup(confirmedListing, conflictingListing) {
  const confirmed = priceEvent(A, {
    profileId: "confirmed-profile",
    profileName: "확인 프로필",
    observedAt: "2026-12-02T05:47:02.000Z",
    listing: confirmedListing
  });
  const conflicting = priceEvent(A, {
    profileId: "conflicting-profile",
    profileName: "충돌 프로필",
    observedAt: "2026-12-02T05:47:01.000Z",
    listing: conflictingListing
  });
  const other = priceEvent(B, { listing: confirmedListing });

  // Cover every arrival order, including B appearing before A's conflict.
  for (const pair of [[confirmed, conflicting], [conflicting, confirmed]]) {
    for (const position of [0, 1, 2]) {
      const inputs = [...pair];
      inputs.splice(position, 0, other);
      const snapshot = structuredClone(inputs);
      const events = mergeProfileEvents(inputs);
      assert.equal(events.length, 2);
      const a = events.find((event) => event.listingId === A);
      const b = events.find((event) => event.listingId === B);
      assert.deepEqual(a.listing, confirmed.listing);
      assert.deepEqual(a.profileNames.toSorted(), ["충돌 프로필", "확인 프로필"].toSorted());
      assert.deepEqual(a.stateTargets.map((target) => target.profileId).toSorted(),
        ["confirmed-profile", "conflicting-profile"]);
      assert.ok(a.stateTargets.every((target) => target.stateListingId === A));
      assert.deepEqual(b.stateTargets, [{ profileId: "profile-a", stateListingId: B }]);
      const messages = events.map((event) => formatTelegramMessage(event.type, event.listing, event));
      for (const id of [A, B]) {
        assert.equal(messages.join("\n").split(detailUrl(id)).length - 1, 1);
      }
      assert.ok(messages.every((message) => !message.includes("동일 가격변동 매물글")));
      assert.deepEqual(inputs, snapshot);
    }
  }
}

test("프로필 판매방식 충돌은 일반 판매 대표가 선택돼도 차량 추가 병합을 막는다", () => {
  assertAmbiguousProfileGroup({}, { saleType: "LEASE", monthlyFeeKrw: 800000 });
});

test("프로필 월 납입금 충돌은 대표 선정 후에도 차량 추가 병합을 막는다", () => {
  assertAmbiguousProfileGroup(
    { saleType: "LEASE", monthlyFeeKrw: 800000 },
    { saleType: "LEASE", monthlyFeeKrw: 900000 }
  );
});

test("프로필 차량번호 충돌은 대표 선정 후에도 차량 추가 병합을 막는다", () => {
  assertAmbiguousProfileGroup({}, { vehicleNo: "34나5678" });
});

test("프로필 판매방식 확인과 미확인 혼재는 대표가 확인 정보여도 분리한다", () => {
  for (const saleType of [undefined, null, "UNKNOWN"]) {
    assertAmbiguousProfileGroup({}, { saleType });
  }
});

test("프로필 월 납입금 확인과 미확인 혼재는 대표가 확인 정보여도 분리한다", () => {
  for (const monthlyFeeKrw of [undefined, null]) {
    assertAmbiguousProfileGroup(
      { saleType: "LEASE", monthlyFeeKrw: 800000 },
      { saleType: "LEASE", monthlyFeeKrw }
    );
  }
});

test("프로필 차량번호 확인과 미확인 혼재는 대표가 확인 정보여도 분리한다", () => {
  for (const vehicleNo of [undefined, null, "미확인"]) {
    assertAmbiguousProfileGroup({}, { vehicleNo });
  }
});

test("세 프로필 병합 중 생긴 충돌은 이후 정상 정보로 대표가 교체돼도 유지된다", () => {
  for (const listing of [{ saleType: "LEASE", monthlyFeeKrw: 800000 }, { vehicleNo: null }]) {
    const events = mergeProfileEvents([
      priceEvent(A),
      priceEvent(A, { profileId: "second", listing }),
      priceEvent(A, { profileId: "third", observedAt: "2026-12-02T05:47:03.000Z" }),
      priceEvent(B)
    ]);
    assert.equal(events.length, 2);
    assert.equal(events[0].profileId, "third");
    assert.equal(events[0].stateTargets.length, 3);
    assert.ok(events[0].stateTargets.every((target) => target.stateListingId === A));
    assert.deepEqual(events[1].stateTargets, [{ profileId: "profile-a", stateListingId: B }]);
  }
});

test("원본 매물가격 충돌 경고와 대표 선택을 유지하며 차량 추가 병합만 막는다", () => {
  const warnings = [];
  const events = mergeProfileEvents([
    priceEvent(A, { profileId: "older", listing: { priceKrw: 33000000 } }),
    priceEvent(A, { observedAt: "2026-12-02T05:47:02.000Z" }),
    priceEvent(B)
  ], { warn: (message) => warnings.push(message) });
  assert.equal(events.length, 2);
  assert.equal(events[0].listing.priceKrw, 33500000);
  assert.equal(events[0].stateTargets.length, 2);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /Conflicting listing prices.*representative priority/);
});

test("원본 상세 실패 표시 충돌도 대표 선정으로 사라지지 않는다", () => {
  assertAmbiguousProfileGroup({}, { detailFailed: true });
});

test("원본 병합 조건이 같으면 정규화 차량번호와 복수 프로필의 모든 링크·대상을 병합한다", () => {
  const events = mergeProfileEvents([
    priceEvent(A),
    priceEvent(B),
    priceEvent(A, {
      profileId: "second",
      profileName: "second",
      observedAt: "2026-12-02T05:47:02.000Z",
      listing: { vehicleNo: " 12 가-3456 " }
    }),
    priceEvent(B, { profileId: "second", profileName: "second" })
  ]);
  assert.equal(events.length, 1);
  assert.equal(events[0].listing.id, A);
  assert.equal(events[0].observedAt, "2026-12-02T05:47:02.000Z");
  assert.deepEqual(events[0].profileNames.toSorted(), ["profile-a", "second"]);
  assert.deepEqual(events[0].stateTargets.map(({ profileId, stateListingId }) =>
    `${profileId}:${stateListingId}`).toSorted(),
    [`profile-a:${A}`, `profile-a:${B}`, `second:${A}`, `second:${B}`]);
  const text = formatTelegramMessage(events[0].type, events[0].listing, events[0]);
  assert.ok(text.includes("동일 가격변동 매물글 2건"));
  for (const id of [A, B]) {
    assert.equal(text.split(detailUrl(id)).length - 1, 1);
  }
});
