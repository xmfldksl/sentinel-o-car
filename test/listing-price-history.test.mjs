
import assert from "node:assert/strict";
import test from "node:test";
import { processProfile } from "../src/index.mjs";

const A = "90000001";
const B = "90000002";
const C = "90000003";

const profile = {
  id: "listing-price-test",
  name: "listing-price-test",
  enabled: true,
  searchUrl: "https://car.encar.com/list/car?page=1",
  searchUrlSource: "config",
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

function listing(id, price, vehicleNo = "12가3456") {
  return { id, price, vehicleNo };
}

function listHtml(rows) {
  const anchors = rows.map(({ id, price }) => `
    <a href="https://fem.encar.com/cars/detail/${id}">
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
            vehicleNo: row.vehicleNo,
            spec: {
              colorName: "흰색"
            },
            advertisement: {
              price: row.price
            }
          }
        }
      })};
    </script></body></html>
  `;
}

async function collect(rows, state = { listings: {} }) {
  return processProfile({
    profile,
    profileState: state,
    runMode: "normal",
    maxPages: 1,
    requestDelayMs: 0,
    notifyPriceIncrease: true,
    requestPacer: {
      async wait() {}
    },
    logger: {
      log() {},
      warn() {}
    },
    fetchTextImpl: async (url) => {
      if (url.includes("car.encar.com/list/car")) {
        return listHtml(rows);
      }

      const row = rows.find(({ id }) =>
        url.includes(`/cars/detail/${id}`)
      );

      assert.ok(row, `Unexpected URL: ${url}`);
      return detailHtml(row);
    }
  });
}

test("동일 차량의 서로 다른 매물가격을 5회 수집해도 오알림 없음", async () => {
  const rows = [
    listing(A, 3600),
    listing(B, 900)
  ];

  let state = { listings: {} };
  const events = [];

  for (let i = 0; i < 5; i++) {
    const result = await collect(rows, state);
    state = result.state;
    events.push(...result.events);
  }

  assert.deepEqual(
    events.map(({ kind }) => kind),
    []
  );
});

test("검색 순서 변경과 교대 노출은 오알림을 만들지 않음", async () => {
  const a = listing(A, 3600);
  const b = listing(B, 900);

  let state = { listings: {} };
  const events = [];

  for (const rows of [
    [a, b],
    [b, a],
    [a],
    [b],
    [a, b]
  ]) {
    const result = await collect(rows, state);
    state = result.state;
    events.push(...result.events);
  }

  assert.deepEqual(
    events.map(({ kind }) => kind),
    []
  );
});

test("비대표 매물글의 실제 가격 인하는 해당 링크로 한 번만 알림", async () => {
  const a = listing(A, 3600);
  const b = listing(B, 900);
  const reduced = listing(B, 880);

  const baseline = await collect([a, b]);
  const changed = await collect(
    [a, reduced],
    baseline.state
  );

  assert.equal(changed.events.length, 1);

  const event = changed.events[0];

  assert.equal(event.kind, "price_decrease");
  assert.equal(event.listing.id, B);
  assert.equal(event.previousPriceKrw, 9000000);
  assert.equal(event.newPriceKrw, 8800000);
  assert.equal(
    event.listing.url,
    `https://fem.encar.com/cars/detail/${B}`
  );

  const repeated = await collect(
    [a, reduced],
    changed.state
  );

  assert.deepEqual(repeated.events, []);
});

test("추적 중인 차량의 새 매물번호는 최초 가격만 저장", async () => {
  const a = listing(A, 3600);
  const b = listing(B, 900);

  const baseline = await collect([a]);
  const result = await collect(
    [a, b],
    baseline.state
  );

  assert.deepEqual(result.events, []);

  const reduced = await collect(
    [a, listing(B, 880)],
    result.state
  );

  assert.equal(reduced.events.length, 1);
  assert.equal(reduced.events[0].kind, "price_decrease");
  assert.equal(reduced.events[0].listing.id, B);
  assert.equal(reduced.events[0].previousPriceKrw, 9000000);
});

test("동일 차량의 모든 매물글이 사라진 뒤 복귀하면 삭제와 재등록 각각 한 건", async () => {
  const a = listing(A, 3600);
  const b = listing(B, 900);
  const c = listing(C, 2500, "34나5678");

  const baseline = await collect([a, b, c]);

  const deleted = await collect(
    [c],
    baseline.state
  );

  assert.deepEqual(
    deleted.events.map(({ kind }) => kind),
    ["deleted"]
  );

  const relisted = await collect(
    [a, b, c],
    deleted.state
  );

  assert.deepEqual(
    relisted.events.map(({ kind }) => kind),
    ["relisted"]
  );
});
