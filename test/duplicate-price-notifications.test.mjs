
import assert from "node:assert/strict";
import test from "node:test";
import { main, processProfile } from "../src/index.mjs";
import { mergeProfileEvents } from "../src/runtime.mjs";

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
  }
) {
  const sent = [];
  let savedState;

  const logger = {
    log() {},
    warn() {}
  };

  const result = await main({
    environment: {
      RUN_MODE: "normal"
    },
    rawConfig: {
      configVersion: 2,
      notifyPriceIncrease: true,
      maxPages: 1,
      requestDelayMs: 0,
      profiles: [profile]
    },
    rawState,
    logger,
    saveJsonImpl: async (_path, state) => {
      savedState = structuredClone(state);
    },
    createTelegramSenderImpl: () => ({
      async send(text) {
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
