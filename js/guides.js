/* WALKAROUND guides.js */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => App.esc(s);

  const SELL = [
    'Find your title. If there is a lien, talk to your lender about payoff.',
    'Check that the VIN on the car matches the title.',
    'Write down the mileage (odometer reading).',
    'Clean the car and remove personal items.',
    'Take clear photos in good light.',
    'Be honest about condition and problems.',
    'Meet buyers in a safe public place.',
    'Get paid safely. Watch for fake checks and overpayment scams.',
    'Fill out a bill of sale and keep a copy.',
    'Sign the title and follow your state DMV steps for transfer, plates, and insurance.'
  ];
  const BUY = [
    'Set your budget, including tax, title, registration, and insurance.',
    'Check the listing for missing or unclear information.',
    'Ask the seller questions before you go.',
    'Meet in a safe public place and bring someone with you.',
    'Check the VIN on the car matches the title.',
    'Look at the car in daylight and test everything.',
    'Take a test drive on slow and fast roads.',
    'Get a pre-purchase inspection by a mechanic if you can.',
    'Do not pay before you see the car and the title.',
    'Check your state DMV rules for title transfer, plates, and insurance.'
  ];
  const QUESTIONS = [
    'Why are you selling the car?',
    'How many owners has it had?',
    'Do you have the title in hand? Is there a lien?',
    'Has it been in any accidents?',
    'Do you have service records?',
    'What problems does it have right now?',
    'Can I see the VIN and odometer in person?',
    'Can I take it to a mechanic for an inspection?'
  ];

  function renderList(hostId, key, items) {
    const host = $(hostId); if (!host) return;
    DB.getChecklist(key).then((saved) => {
      host.innerHTML = items.map((text, i) => {
        const checked = !!saved[i];
        return '<label class="check-row"><input type="checkbox" class="check-input" data-check-key="' + esc(key) + '" data-check-idx="' + i + '" ' + (checked?'checked':'') + '><span class="check-box" aria-hidden="true"></span><span class="check-text">' + esc(text) + '</span></label>';
      }).join('');
      host.querySelectorAll('[data-check-key]').forEach(inp => {
        inp.addEventListener('change', async () => {
          const k = inp.getAttribute('data-check-key');
          const idx = inp.getAttribute('data-check-idx');
          const cur = await DB.getChecklist(k);
          cur[idx] = inp.checked;
          await DB.setChecklist(k, cur);
        });
      });
    }).catch(console.error);
  }

  function renderQuestions() {
    const host = $('sellerQuestions'); if (!host) return;
    host.innerHTML = QUESTIONS.map((q, i) => '<button class="question-item" type="button" data-question="' + i + '"><span class="question-text">' + esc(q) + '</span><span class="question-copy">Copy</span></button>').join('');
    host.querySelectorAll('[data-question]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const text = QUESTIONS[Number(btn.getAttribute('data-question'))];
        try { await navigator.clipboard.writeText(text); App.toast('Question copied.'); } catch(e) { App.toast('Could not copy.', {type:'error'}); }
      });
    });
  }

  function bindCalculator() {
    const ids = ['calcPrice','calcDown','calcRate','calcMonths'];
    function calc() {
      const price = Number($('calcPrice').value) || 0;
      const down = Number($('calcDown').value) || 0;
      const rate = Number($('calcRate').value) || 0;
      const months = Number($('calcMonths').value) || 0;
      const principal = Math.max(0, price - down);
      let monthly = 0;
      if (principal > 0 && months > 0) {
        if (rate > 0) {
          const r = (rate/100)/12;
          monthly = principal * (r * Math.pow(1+r, months)) / (Math.pow(1+r, months) - 1);
        } else {
          monthly = principal / months;
        }
      }
      $('calcMonthly').textContent = App.formatMoney(monthly.toFixed(0)) + ' / month';
    }
    ids.forEach(id => { const el=$(id); if(el){ el.addEventListener('input', calc); el.addEventListener('change', calc); } });
    calc();
  }

  function bindBillOfSale() {
    const btn = $('printBillOfSale');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const w = window.open('', '_blank');
      if (!w) { App.toast('Pop-up blocked. Allow pop-ups to print.'); return; }
      const html = '<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Bill of Sale</title>' +
        '<style>body{font-family:Georgia,serif;margin:40px;color:#111;line-height:1.6}h1{font-size:28px;margin-bottom:8px}p{margin:8px 0}.line{border-bottom:1px solid #555;min-width:180px;display:inline-block}.box{margin:18px 0}.sig{margin-top:50px;display:flex;gap:60px}.sig div{flex:1}.sig .line{display:block;margin-top:40px}.note{margin-top:30px;font-size:13px;color:#444}</style></head><body>' +
        '<h1>Bill of Sale</h1><p>This is a simple bill of sale template. Rules differ by state. Check your DMV for what your state requires.</p>' +
        '<div class="box"><p>Date: <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>Seller name: <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>Buyer name: <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>Vehicle (year, make, model): <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>VIN: <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>Odometer reading: <span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p>' +
        '<p>Sale price: $<span class="line">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span></p></div>' +
        '<p>The seller states they are the owner of this vehicle and have the right to sell it. The vehicle is sold "as is" unless written otherwise.</p>' +
        '<div class="sig"><div>Seller signature<span class="line"></span><p>Date</p></div><div>Buyer signature<span class="line"></span><p>Date</p></div></div>' +
        '<p class="note">Not legal advice. Check your state DMV for required forms and steps.</p>' +
        '<script>window.print();<\/script></body></html>';
      w.document.write(html);
      w.document.close();
    });
  }

  function render() {
    renderList('checklistSell', 'sell', SELL);
    renderList('checklistBuy', 'buy', BUY);
    renderQuestions();
  }

  function init() { bindCalculator(); bindBillOfSale(); render(); }
  window.Guides = { init, render };
})();