/* Гидрострой — калькулятор предварительной стоимости скважины.
   Использует window.HYDROSTROY_PRICING из pricing.js. Без зависимостей. */
(function () {
  'use strict';

  var form = document.getElementById('calculator-form');
  if (!form) return;

  var cfg = window.HYDROSTROY_PRICING || { isExample: true, currency: '₽', wellTypes: [], equipmentTypes: [], equipping: [], regions: [] };
  var cur = cfg.currency || '₽';

  var wellSel = document.getElementById('calc-well');
  var equipSel = document.getElementById('calc-equipment');
  var equippingSel = document.getElementById('calc-equipping');
  var regionSel = document.getElementById('calc-region');
  var depthInput = document.getElementById('calc-depth');

  var outTotal = document.getElementById('calc-total');
  var outBreakdown = document.getElementById('calc-breakdown');
  var outNote = document.getElementById('calc-note');
  var exampleBanner = document.getElementById('calc-example-banner');

  function fill(select, items) {
    if (!select) return;
    select.innerHTML = '';
    items.forEach(function (it) {
      var opt = document.createElement('option');
      opt.value = it.id;
      opt.textContent = it.label;
      select.appendChild(opt);
    });
  }

  fill(wellSel, cfg.wellTypes);
  fill(equipSel, cfg.equipmentTypes);
  fill(equippingSel, cfg.equipping);
  fill(regionSel, cfg.regions);

  if (exampleBanner) exampleBanner.hidden = !cfg.isExample;

  function find(list, id) { for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; } return null; }
  function money(n) { return Math.round(n).toLocaleString('ru-RU') + ' ' + cur; }

  function calc() {
    var well = find(cfg.wellTypes, wellSel && wellSel.value) || cfg.wellTypes[0] || { ratePerMeter: null };
    var equip = find(cfg.equipmentTypes, equipSel && equipSel.value) || { extraPerMeter: 0, extraFixed: 0 };
    var equipping = find(cfg.equipping, equippingSel && equippingSel.value) || { price: 0 };
    var region = find(cfg.regions, regionSel && regionSel.value) || { factor: 1 };

    var depth = parseFloat(depthInput && depthInput.value);
    if (isNaN(depth) || depth < 0) depth = 0;

    var rate = well.ratePerMeter;
    var hasRate = typeof rate === 'number' && !isNaN(rate);

    var lines = [];
    var subtotal = 0;

    // Бурение
    if (hasRate) {
      var extraPerM = (typeof equip.extraPerMeter === 'number') ? equip.extraPerMeter : 0;
      var drilling = depth * (rate + extraPerM);
      subtotal += drilling;
      lines.push({ label: 'Бурение ' + depth + ' м × ' + money(rate + extraPerM) + '/м', value: money(drilling) });
    } else {
      lines.push({ label: 'Бурение ' + depth + ' м', value: 'тариф не указан' });
    }

    // Доплата за оборудование (фиксированная)
    var extraFixed = (typeof equip.extraFixed === 'number') ? equip.extraFixed : 0;
    if (extraFixed) { subtotal += extraFixed; lines.push({ label: 'Оборудование', value: money(extraFixed) }); }

    // Обустройство
    var equippingPrice = (typeof equipping.price === 'number') ? equipping.price : 0;
    if (equippingPrice) { subtotal += equippingPrice; lines.push({ label: equipping.label || 'Обустройство', value: money(equippingPrice) }); }

    // Коэффициент региона
    var factor = (typeof region.factor === 'number') ? region.factor : 1;
    var total = subtotal * factor;
    if (factor !== 1 && hasRate) {
      lines.push({ label: 'Коэффициент района ×' + factor.toFixed(2), value: '' });
    }

    if (outBreakdown) {
      outBreakdown.innerHTML = '';
      lines.forEach(function (l) {
        var li = document.createElement('li');
        var name = document.createElement('span'); name.textContent = l.label;
        var val = document.createElement('strong'); val.textContent = l.value;
        li.appendChild(name); li.appendChild(val); outBreakdown.appendChild(li);
      });
    }

    if (outTotal) {
      outTotal.textContent = hasRate ? money(total) : 'по запросу';
    }
    if (outNote) {
      if (!hasRate) {
        outNote.textContent = 'Тариф для этого типа скважины не задан. Укажите реальные цены в assets/js/pricing.js или запросите расчёт у менеджера.';
      } else if (cfg.isExample) {
        outNote.textContent = 'Расчёт по примерным тарифам. Итоговая стоимость зависит от конструкции скважины, грунтов, оборудования и условий участка.';
      } else {
        outNote.textContent = 'Предварительный расчёт. Итоговая стоимость зависит от конструкции скважины, грунтов, оборудования и условий участка.';
      }
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
  form.addEventListener('input', calc);
  form.addEventListener('change', calc);

  // Префилл формы заявки из калькулятора
  var passBtn = document.getElementById('calc-to-form');
  if (passBtn) {
    passBtn.addEventListener('click', function () {
      var req = document.getElementById('request-form');
      if (!req) return;
      var well = find(cfg.wellTypes, wellSel && wellSel.value);
      var msg = req.querySelector('[name="message"]');
      if (msg) {
        var depth = depthInput ? depthInput.value : '';
        msg.value = 'Запрос расчёта. Тип скважины: ' + (well ? well.label : '—') +
          '. Глубина: ' + (depth || '—') + ' м. Итог (предварительно): ' +
          (outTotal ? outTotal.textContent : '—') + '.';
      }
    });
  }

  calc();
})();
