/* Guides: simple step-by-step coach for selling or buying. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => (window.App && App.esc ? App.esc(String(s == null ? '' : s)) : String(s == null ? '' : s));
  const STORE = 'wa_guide_choice';
  const DONE = 'wa_guide_done';

  const DATA = {
    selling: {
      title: 'Selling',
      steps: [
        { id:'papers', title:'Get your papers ready', goal:'Have the papers you need before you meet anyone.', do:['Find your title (the paper that proves you own the car).','Find your ID and any loan payoff papers.','Make a simple folder for service records.'], watch:'Rules and fees are different in each state. Check your state DMV before you sign or pay fees.', say:'Hi, I am selling my car. I have the title and my ID ready. When would you like to see it?', action:{label:'Open My Cars', screen:'cars'} },
        { id:'clean', title:'Clean the car', goal:'Make the car easy to trust.', do:['Throw out trash and vacuum inside.','Wash the outside and clean windows.','Wipe the dashboard and screens.'], watch:'Do not hide damage. Buyers trust clear photos and honest notes more.', say:'I cleaned the car and I can show you any marks in person.', action:null },
        { id:'photos', title:'Take the photos', goal:'Show the whole car, inside and out.', do:['Take outside photos in good light (front, sides, rear).','Take inside photos (seats, dashboard, odometer).','Take close photos of damage or wear.'], watch:'Do not use dark or blurry photos. Never crop out damage.', say:'I can send more photos of any part you want to see.', action:{label:'Take photos', screen:'capture'} },
        { id:'price', title:'Set a price', goal:'Pick a fair price you can explain.', do:['Look up 3 similar cars near you (same year, model, miles).','Pick a middle price, not the highest one.','Leave a little room if you expect offers.'], watch:'Do not guess a price from memory. Check real listings first.', say:'I based my price on similar cars nearby. I can show you the listings.', action:null, tool:'price' },
        { id:'post', title:'Post it', goal:'Put your listing where buyers can see it.', do:['Write a clear title: year, make, model.','Add miles, price, city, and honest condition.','Add your best photos first.'], watch:'Do not post until the important facts are filled in.', say:'My listing is up. If you want, I can send you the link.', action:{label:'Make listing', screen:'listing'} },
        { id:'meet', title:'Meet the buyer', goal:'Stay safe and let them check the car.', do:['Meet in a public place in daylight.','Bring a friend if you can.','Let the buyer look around and test drive with you.'], watch:'Do not let someone rush you. If it feels wrong, leave.', say:'Let’s meet in a public place. Please bring your driver’s license for the test drive.', action:null },
        { id:'paid', title:'Get paid and sign over', goal:'Finish the sale safely.', do:['Get paid first (safe method you both agree on).','Sign the title and bill of sale.','Remove your plates and personal things.'], watch:'Do not hand over the car or title before payment is safe. Check your state DMV for the exact steps.', say:'I can sign the papers after payment is confirmed.', action:null }
      ]
    },
    buying: {
      title: 'Buying',
      steps: [
        { id:'budget', title:'Know your budget', goal:'Know what you can pay each month.', do:['Pick a price you can afford.','Plan for insurance, fuel, and repairs.','Do not spend every dollar on the car.'], watch:'A low car price can still cost a lot each month. Plan for the full cost.', say:'My budget is $___ and I need to keep monthly costs comfortable.', action:null, tool:'budget' },
        { id:'pick', title:'Pick the right car', goal:'Choose a car that fits your life.', do:['Decide what you need: size, seats, gas, space.','Look at a few cars, not just one.','Compare miles, year, and condition.'], watch:'Do not pick only by looks. Check miles and history.', say:'I am looking for a ___ with about ___ miles. Is it still available?', action:{label:'Find cars', screen:'find'} },
        { id:'read', title:'Read the listing', goal:'Spot missing or worrying details.', do:['Read the full listing slowly.','Check price, miles, title, and damage notes.','Ask for missing info.'], watch:'If important facts are missing, ask before you go see it.', say:'Can you confirm the miles, title status, and any damage?', action:{label:'Find cars', screen:'find'} },
        { id:'history', title:'Check the history', goal:'Learn the car’s story.', do:['Ask for the VIN.','Check for accidents, title problems, and recalls.','Ask for service records.'], watch:'Do not skip the VIN. “No accidents” should be checked, not guessed.', say:'Can you send the VIN so I can check the history?', action:null },
        { id:'drive', title:'Test drive', goal:'Make sure it feels safe.', do:['Drive slow and fast if safe.','Test brakes, lights, A/C, and sounds.','Look for warning lights.'], watch:'If something feels wrong, stop and ask a mechanic.', say:'Can I test drive it and also have a mechanic look at it?', action:null, tool:'testdrive' },
        { id:'price2', title:'Agree the price', goal:'Make a fair offer.', do:['Use real prices from similar cars.','Point out real problems calmly.','Be ready to walk away.'], watch:'Do not pay in a rush. Never send money before you see the car and title.', say:'I can offer $___ today if everything checks out.', action:null, tool:'price' },
        { id:'pay', title:'Pay and take it home', goal:'Finish safely.', do:['Meet in a safe public place.','Check the VIN on the car matches the title.','Pay safely, then get the signed title/bill of sale.'], watch:'Do not pay before you see the car and title. Check your state DMV for fees and steps.', say:'I will pay after I see the title and we sign the bill of sale.', action:null }
      ]
    }
  };

  let mode = 'selling';
  let done = loadDone();

  function loadDone() { try { return JSON.parse(localStorage.getItem(DONE) || '{}'); } catch (e) { return {}; } }
  function saveDone() { try { localStorage.setItem(DONE, JSON.stringify(done)); } catch (e) {} }
  function isDone(modeKey, id) { return !!(done[modeKey] && done[modeKey][id]); }
  function setDone(modeKey, id, val) { if (!done[modeKey]) done[modeKey] = {}; done[modeKey][id] = !!val; saveDone(); render(); }
  function countDone(modeKey) { const steps = DATA[modeKey].steps; return steps.filter(s => isDone(modeKey, s.id)).length; }

  function render() {
    const host = $('guidesCoach');
    if (!host) return;
    const data = DATA[mode];
    const total = data.steps.length;
    const doneCount = countDone(mode);
    host.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <p class="panel-step">Guide</p>
          <h2 class="panel-title">I am...</h2>
          <p class="panel-sub">Pick one. You can change it any time.</p>
        </div>
        <div class="guide-choice-row">
          <button class="btn ${mode==='selling'?'btn-primary':'btn-ghost'}" type="button" id="guidePickSelling"><span class="btn-text">Selling</span></button>
          <button class="btn ${mode==='buying'?'btn-primary':'btn-ghost'}" type="button" id="guidePickBuying"><span class="btn-text">Buying</span></button>
        </div>
        <p class="field-hint" style="margin-top:14px;">${esc(String(doneCount))} of ${esc(String(total))} done.</p>
      </div>
      ${data.steps.map((s, i) => renderStep(s, i, mode)).join('')}
      ${renderTool(data)}
    `;
    bind(host);
  }

  function renderStep(s, i, modeKey) {
    const checked = isDone(modeKey, s.id);
    return `
      <div class="panel guide-step ${checked ? 'is-done' : ''}">
        <div class="panel-head panel-head-row">
          <div>
            <p class="panel-step">Step ${i+1}</p>
            <h2 class="panel-title">${esc(s.title)}</h2>
            <p class="panel-sub">${esc(s.goal)}</p>
          </div>
          <label class="guide-done-toggle"><input type="checkbox" data-done-step="${esc(s.id)}" ${checked?'checked':''}> <span>Done</span></label>
        </div>
        <div class="guide-block"><p class="field-label">What to do</p><ul class="guide-list">${s.do.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>
        <div class="guide-block"><p class="field-label">Watch out</p><p class="about-text">${esc(s.watch)}</p></div>
        <div class="guide-block"><p class="field-label">What to say</p><div class="guide-say"><p class="about-text" id="say-${esc(s.id)}">${esc(s.say)}</p><button class="btn btn-compact btn-ghost" type="button" data-copy-say="${esc(s.id)}"><span class="btn-text">Copy</span></button></div></div>
        ${s.action ? `<div class="form-actions"><button class="btn btn-compact btn-primary" type="button" data-go-screen="${esc(s.action.screen)}"><span class="btn-text">${esc(s.action.label)}</span></button></div>` : ''}
      </div>`;
  }

  function renderTool(data) {
    // show a budget tool for buying, price tool for selling/buying
    if (mode === 'buying') {
      return `
      <div class="panel" id="guideBudgetTool">
        <div class="panel-head"><p class="panel-step">Tool</p><h2 class="panel-title">Budget tool</h2><p class="panel-sub">Type your numbers. This is only math, not a loan offer.</p></div>
        <div class="form-grid">
          <label class="field"><span class="field-label">Car price ($)</span><input class="input" id="gbPrice" type="number" min="0" value="12000"></label>
          <label class="field"><span class="field-label">Down payment ($)</span><input class="input" id="gbDown" type="number" min="0" value="1000"></label>
          <label class="field"><span class="field-label">Months</span><input class="input" id="gbMonths" type="number" min="1" value="48"></label>
          <label class="field"><span class="field-label">Rate (%)</span><input class="input" id="gbRate" type="number" min="0" step="0.1" value="8"></label>
          <label class="field"><span class="field-label">Insurance / month ($)</span><input class="input" id="gbIns" type="number" min="0" value="150"></label>
          <label class="field"><span class="field-label">Fuel / month ($)</span><input class="input" id="gbFuel" type="number" min="0" value="120"></label>
        </div>
        <div class="form-actions"><button class="btn btn-primary btn-compact" type="button" id="gbCalc"><span class="btn-text">Calculate</span></button></div>
        <p class="field-hint" id="gbOut" style="margin-top:12px;">Monthly payment: —</p>
      </div>
      <div class="panel">
        <div class="panel-head"><p class="panel-step">Tool</p><h2 class="panel-title">Test drive check</h2><p class="panel-sub">Check one thing at a time. Add a note if something is wrong.</p></div>
        <div class="checklist">
          ${['Cold start sounds okay','Brakes feel good','Steering feels straight','Lights and A/C work','No warning lights','No leaks or strange smells'].map((t,i)=>`<label class="check-row"><input type="checkbox" class="check-input" data-td="${i}"><span class="check-box" aria-hidden="true"></span><span class="check-text">${esc(t)}</span></label>`).join('')}
        </div>
        <label class="field" style="margin-top:12px;"><span class="field-label">Notes</span><textarea class="input input-area" id="guideTdNotes" rows="3" placeholder="Write any problem you saw..."></textarea></label>
      </div>
      <div class="panel">
        <div class="panel-head"><p class="panel-step">Paper</p><h2 class="panel-title">Simple bill of sale</h2><p class="panel-sub">Fill this in and print/save it. Rules are different by state, so check your state DMV.</p></div>
        <div class="form-grid">
          <label class="field"><span class="field-label">Seller name</span><input class="input" id="bosSeller"></label>
          <label class="field"><span class="field-label">Buyer name</span><input class="input" id="bosBuyer"></label>
          <label class="field"><span class="field-label">Car (year make model)</span><input class="input" id="bosCar"></label>
          <label class="field"><span class="field-label">VIN</span><input class="input" id="bosVin"></label>
          <label class="field"><span class="field-label">Price ($)</span><input class="input" id="bosPrice" type="number" min="0"></label>
          <label class="field"><span class="field-label">Date</span><input class="input" id="bosDate" type="date"></label>
        </div>
        <div class="form-actions"><button class="btn btn-ghost btn-compact" type="button" id="bosPrint"><span class="btn-text">Print</span></button></div>
        <p class="field-hint">This is a simple helper, not legal advice. Check your state DMV for the exact form and fees.</p>
      </div>`;
    }
    return `
      <div class="panel" id="guidePriceTool">
        <div class="panel-head"><p class="panel-step">Tool</p><h2 class="panel-title">Price tool</h2><p class="panel-sub">Type 3 prices you saw for similar cars. This shows the middle and a range.</p></div>
        <div class="form-grid">
          <label class="field"><span class="field-label">Price 1 ($)</span><input class="input" id="gp1" type="number" min="0"></label>
          <label class="field"><span class="field-label">Price 2 ($)</span><input class="input" id="gp2" type="number" min="0"></label>
          <label class="field"><span class="field-label">Price 3 ($)</span><input class="input" id="gp3" type="number" min="0"></label>
        </div>
        <div class="form-actions"><button class="btn btn-primary btn-compact" type="button" id="gpCalc"><span class="btn-text">Find middle price</span></button></div>
        <p class="field-hint" id="gpOut" style="margin-top:12px;">Middle price: —</p>
      </div>`;
  }

  function bind(host) {
    const sell = $('guidePickSelling');
    const buy = $('guidePickBuying');
    if (sell) sell.addEventListener('click', () => { mode = 'selling'; localStorage.setItem(STORE, mode); render(); });
    if (buy) buy.addEventListener('click', () => { mode = 'buying'; localStorage.setItem(STORE, mode); render(); });
    host.querySelectorAll('[data-done-step]').forEach(cb => {
      cb.addEventListener('change', () => setDone(mode, cb.getAttribute('data-done-step'), cb.checked));
    });
    host.querySelectorAll('[data-copy-say]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-copy-say');
        const el = document.getElementById('say-' + id);
        const text = el ? el.textContent : '';
        try { await navigator.clipboard.writeText(text); App.toast('Copied.'); } catch (e) { App.toast('Could not copy.'); }
      });
    });
    host.querySelectorAll('[data-go-screen]').forEach(btn => {
      btn.addEventListener('click', () => { if (window.Router) Router.show(btn.getAttribute('data-go-screen')); });
    });
    const gb = $('gbCalc');
    if (gb) gb.addEventListener('click', () => {
      const price = Number(($('gbPrice')||{}).value || 0);
      const down = Number(($('gbDown')||{}).value || 0);
      const months = Math.max(1, Number(($('gbMonths')||{}).value || 1));
      const rate = Number(($('gbRate')||{}).value || 0) / 100 / 12;
      const ins = Number(($('gbIns')||{}).value || 0);
      const fuel = Number(($('gbFuel')||{}).value || 0);
      const loan = Math.max(0, price - down);
      let pmt = 0;
      if (rate === 0) pmt = loan / months;
      else pmt = loan * (rate * Math.pow(1 + rate, months)) / (Math.pow(1 + rate, months) - 1);
      const total = pmt + ins + fuel;
      const out = $('gbOut');
      if (out) out.textContent = 'Car payment: $' + pmt.toFixed(0) + ' / month. With insurance and fuel: $' + total.toFixed(0) + ' / month. This is only math.';
    });
    const gp = $('gpCalc');
    if (gp) gp.addEventListener('click', () => {
      const vals = [Number(($('gp1')||{}).value||0), Number(($('gp2')||{}).value||0), Number(($('gp3')||{}).value||0)].filter(v => v > 0).sort((a,b)=>a-b);
      const out = $('gpOut');
      if (!vals.length) { if (out) out.textContent = 'Type at least one price.'; return; }
      const mid = vals[Math.floor((vals.length - 1) / 2)];
      const min = vals[0], max = vals[vals.length - 1];
      if (out) out.textContent = 'Middle price: $' + mid.toLocaleString('en-US') + '. Range: $' + min.toLocaleString('en-US') + ' to $' + max.toLocaleString('en-US') + '. (From numbers you typed.)';
    });
    const bos = $('bosPrint');
    if (bos) bos.addEventListener('click', () => {
      const v = (id) => { const el=$(id); return el?el.value:''; };
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>Bill of Sale</title>
      <style>body{font-family:Arial,sans-serif;padding:24px;color:#111}h1{font-size:24px}p{line-height:1.7} .line{margin:10px 0}</style></head><body>
      <h1>Bill of Sale</h1>
      <p class="line">Seller: ${esc(v('bosSeller'))}</p>
      <p class="line">Buyer: ${esc(v('bosBuyer'))}</p>
      <p class="line">Car: ${esc(v('bosCar'))}</p>
      <p class="line">VIN: ${esc(v('bosVin'))}</p>
      <p class="line">Price: $${esc(v('bosPrice'))}</p>
      <p class="line">Date: ${esc(v('bosDate'))}</p>
      <p class="line">Seller signature: ______________________________</p>
      <p class="line">Buyer signature: ______________________________</p>
      <p>Rules are different by state. Check your state DMV for the exact form and fees.</p>
      </body></html>`;
      const w = window.open('', '_blank');
      if (w) { w.document.write(html); w.document.close(); w.focus(); w.print(); }
    });
  }

  function init() {
    const saved = localStorage.getItem(STORE);
    if (saved === 'buying' || saved === 'selling') mode = saved;
    // Add container if missing
    const screen = $('screen-guides');
    if (screen && !$('guidesCoach')) {
      const wrap = document.createElement('div');
      wrap.id = 'guidesCoach';
      wrap.className = 'guides-coach';
      // insert after existing children (keeps old panels but coach appears at top)
      screen.insertBefore(wrap, screen.firstChild);
    }
    render();
  }

  window.Guides = { init, render };
})();