// 纯合成教学样本，无实际市场报价或投资建议。时标为小时起点，电价单位为元/MWh。
(() => {
  'use strict';
  let seed = 20260601;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  }
  const bell = (hour, center, width) => Math.exp(-0.5 * ((hour - center) / width) ** 2);
  const days = Array.from({ length: 30 }, (_, d) => {
    const weekend = d % 7 >= 5;
    const base = 342 + 23 * Math.sin(d * 0.56) + 32 * noise() - (weekend ? 30 : 0);
    const early = 112 + 43 * noise();
    const morning = 157 + 56 * noise() - (weekend ? 45 : 0);
    const solar = 148 + 89 * noise() + 22 * Math.cos(d * 0.78);
    const evening = 265 + 83 * noise() + (d >= 21 ? 34 : 0);
    const sunrise = 8.8 + 0.8 * noise();
    const noon = 13.1 + 1.1 * noise();
    const peak = 19 + 1.5 * noise();
    const prices = Array.from({ length: 24 }, (_, h) => {
      const quote = base - early * bell(h, 3.2, 2.1) + morning * bell(h, sunrise, 1.42)
        - solar * bell(h, noon, 1.7) + evening * bell(h, peak, 1.62) + 27 * noise();
      return Math.round(quote * 100) / 100;
    });
    return { date: '2026-06-' + String(d + 1).padStart(2, '0'), prices };
  });

  function run({ power = 100, duration = 2, efficiency = 0.88 } = {}) {
    if (!Number.isFinite(power) || power < 1 || power > 500 ||
        !Number.isInteger(duration) || duration < 1 || duration > 4 ||
        !Number.isFinite(efficiency) || efficiency < 0.7 || efficiency > 1) {
      throw new RangeError('功率须为 1–500 MW，时长须为 1–4 整小时，往返效率须为 0.7–1。');
    }
    // 以可放出的电量为容量。连续充电，末小时按剩余比例购电，随后整点开始连续放电。
    const inputHours = duration / efficiency;
    const weights = Array.from({ length: Math.ceil(inputHours) }, (_, i) => Math.min(1, inputHours - i));
    const sale = Array(duration).fill(1);
    const value = (prices, start, hours) => hours.reduce((sum, w, i) => sum + prices[start + i] * w, 0);

    // 每天从空仓开始，穷举一次完整循环或不交易。选时只看 signal，按 actual 结算，保留亏损。
    function settle(signal, actual) {
      let best = 0, startBuy = -1, startSell = -1;
      for (let c = 0; c + weights.length + duration <= 24; c++) {
        const cost = value(signal, c, weights);
        for (let s = c + weights.length; s + duration <= 24; s++) {
          const spread = value(signal, s, sale) - cost;
          if (spread > best) {
            best = spread;
            startBuy = c;
            startSell = s;
          }
        }
      }
      if (startBuy < 0) return { margin: 0, charge: [], discharge: [], buy: 0, sell: 0 };
      const cost = value(actual, startBuy, weights);
      const income = value(actual, startSell, sale);
      return {
        margin: power * (income - cost), // 元，仅计购售电差额，未扣折旧、税费等
        charge: weights.map((_, i) => startBuy + i),
        discharge: sale.map((_, i) => startSell + i),
        buy: cost / inputHours,
        sell: income / duration
      };
    }
    // 前 10 天预热。按过去 10 天逐小时算术平均预测，比较同一日的完美预见上限。
    return days.slice(10).map(({ date, prices }, i) => {
      const past = days.slice(i, i + 10);
      const expected = prices.map((_, h) => past.reduce((sum, day) => sum + day.prices[h], 0) / 10);
      return { date, perfect: settle(prices, prices), forecast: settle(expected, prices) };
    });
  }

  window.PowerSim = { days, run };
})();
