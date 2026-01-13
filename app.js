/* Circuito Riservato — Demo Pilota Napoli
   - Salva dati in localStorage
   - Stepper per buyer/seller
   - Form partner/invest
   - KPI dashboard in roadmap
*/

const LS = {
  buyer: "circuito_napoli_buyer",
  seller: "circuito_napoli_seller",
  partner: "circuito_napoli_partner",
  invest: "circuito_napoli_invest",
};

function loadArr(key){ try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } }
function saveArr(key, arr){ localStorage.setItem(key, JSON.stringify(arr)); }

function el(q, root=document){ return root.querySelector(q); }
function els(q, root=document){ return Array.from(root.querySelectorAll(q)); }

function showResult(container, html){
  if(!container) return;
  container.innerHTML = html;
  container.classList.add("show");
}

function clamp(n, min, max){
  const x = Number(n);
  if(Number.isNaN(x)) return min;
  return Math.max(min, Math.min(max, x));
}

/* ---------- STEPPER ---------- */
function initStepper(stepper){
  const flow = stepper.dataset.flow;
  const panels = els("[data-step-panel]", stepper).sort((a,b)=>Number(a.dataset.stepPanel)-Number(b.dataset.stepPanel));
  const total = panels.length;
  let step = 1;
  const data = {};

  const progressBar = el("[data-progress]", stepper);
  const stepText = el("[data-step]", stepper);

  function updateUI(){
    panels.forEach(p => p.classList.toggle("is-active", Number(p.dataset.stepPanel) === step));
    if(progressBar) progressBar.style.width = `${Math.round((step-1)/(total-1)*100)}%`;
    if(stepText) stepText.textContent = String(step);
  }

  function pickHandler(btn){
    const pick = btn.dataset.pick;
    const val = btn.dataset.val || btn.textContent.trim();
    if(!pick) return;
    // allow multi-pick for "avoid" in seller (toggle)
    if(pick === "avoid"){
      data.avoid = data.avoid || [];
      if(data.avoid.includes(val)){
        data.avoid = data.avoid.filter(v => v !== val);
        btn.classList.remove("is-selected");
      } else {
        data.avoid.push(val);
        btn.classList.add("is-selected");
      }
    } else {
      data[pick] = val;
      // Visual select within group
      const group = els(`[data-pick="${pick}"]`, btn.closest(".step"));
      group.forEach(x => x.classList.remove("is-selected"));
      btn.classList.add("is-selected");
    }
  }

  els(".choice", stepper).forEach(btn=>{
    btn.addEventListener("click", ()=> pickHandler(btn));
  });

  els("[data-input]", stepper).forEach(inp=>{
    inp.addEventListener("input", ()=>{
      data[inp.dataset.input] = inp.type === "checkbox" ? inp.checked : inp.value;
    });
    // seed initial values
    data[inp.dataset.input] = inp.type === "checkbox" ? inp.checked : inp.value;
  });

  els("[data-next]", stepper).forEach(b=>{
    b.addEventListener("click", ()=>{
      step = Math.min(total, step+1);
      if(flow === "seller" && step === 4){
        // compute compat result when entering step 4
        renderSellerCompat(stepper, data);
      }
      updateUI();
    });
  });

  els("[data-prev]", stepper).forEach(b=>{
    b.addEventListener("click", ()=>{
      step = Math.max(1, step-1);
      updateUI();
    });
  });

  const submitBtn = el("[data-submit]", stepper);
  if(submitBtn){
    submitBtn.addEventListener("click", ()=>{
      const result = el("[data-result]", stepper);
      if(flow === "buyer"){
        const budget = clamp(data.budgetMax || 200000, 100000, 300000);
        if(!data.email || !data.consent){
          showResult(result, `<span class="error">Inserisci email e consenso per completare l'iscrizione (demo).</span>`);
          return;
        }
        const payload = {
          city: "Napoli",
          range: "100k-300k",
          createdAt: new Date().toISOString(),
          reason: data.reason || null,
          timing: data.timing || null,
          budgetMax: budget,
          zone: (data.zone || "").trim(),
          expectation: data.expectation || null,
          email: data.email.trim(),
          phone: (data.phone || "").trim(),
          consent: !!data.consent
        };
        const arr = loadArr(LS.buyer);
        arr.push(payload);
        saveArr(LS.buyer, arr);

        showResult(result, `<strong>Sei dentro!</strong> Profilo salvato (demo).<br><br>
          <b>Napoli</b> &bull; Budget max <b>&euro;${budget.toLocaleString("it-IT")}</b> &bull; Zona: <b>${payload.zone || "—"}</b><br>
          Ti avviseremo quando emerge un'opportunità compatibile.`);
      }

      if(flow === "seller"){
        const price = clamp(data.price || 200000, 100000, 300000);
        if(!data.email || !data.consent){
          showResult(result, `<span class="error">Inserisci email e consenso per inviare la richiesta (demo).</span>`);
          return;
        }
        const payload = {
          city: "Napoli",
          range: "100k-300k",
          createdAt: new Date().toISOString(),
          sellReason: data.sellReason || null,
          avoid: data.avoid || [],
          zone: (data.zone || "").trim(),
          type: data.type || null,
          price,
          timing: data.timing || null,
          email: data.email.trim(),
          phone: (data.phone || "").trim(),
          consent: !!data.consent
        };
        const arr = loadArr(LS.seller);
        arr.push(payload);
        saveArr(LS.seller, arr);

        showResult(result, `<strong>Richiesta salvata!</strong> (demo)<br><br>
          Zona: <b>${payload.zone || "—"}</b> &bull; Tipo: <b>${payload.type || "—"}</b> &bull; Prezzo: <b>&euro;${price.toLocaleString("it-IT")}</b><br>
          Nel modello reale: sblocco contatti a step (Starter/Plus/Pro).`);
      }
    });
  }

  updateUI();
}

function renderSellerCompat(stepper, data){
  const box = el("[data-compat-result]", stepper);
  if(!box) return;

  const buyers = loadArr(LS.buyer);
  const zone = (data.zone || "").trim().toLowerCase();
  const price = clamp(data.price || 200000, 100000, 300000);

  // compat rules (demo):
  // - match if buyer budgetMax >= price
  // - zone contains or empty zone
  let compatible = buyers.filter(b=>{
    const bZone = (b.zone || "").toLowerCase();
    const zoneOk = !zone || !bZone || bZone.includes(zone) || zone.includes(bZone);
    const budgetOk = Number(b.budgetMax || 0) >= price;
    return zoneOk && budgetOk;
  });

  // Soft boost for timing
  const t = data.timing;
  if(t === "subito") compatible = compatible.slice(0, Math.min(compatible.length, 12));

  const count = compatible.length;
  const score = Math.min(100, Math.round((count/20)*100));

  box.innerHTML = `
    <div class="grid2">
      <div class="box">
        <h3>Compatibili stimati</h3>
        <div class="big">${count}</div>
        <div class="muted">Buyer nel circuito con budget &ge; prezzo e zona compatibile (demo)</div>
      </div>
      <div class="box">
        <h3>Indice compatibilità</h3>
        <div class="big">${score}</div>
        <div class="muted">Scala 0–100 (demo). In produzione: scoring più sofisticato.</div>
      </div>
    </div>
    <div class="note mt-12">
      <b>Messaggio al venditore:</b> "Prima di pubblicare, hai già domanda potenziale".
      Nel modello reale: sblocco contatti a step, sempre con consenso.
    </div>
  `;
}

/* ---------- FORMS partner/invest ---------- */
function initForms(){
  els("form[data-form]").forEach(form=>{
    const kind = form.dataset.form;
    form.addEventListener("submit", (e)=>{
      e.preventDefault();
      const result = el("[data-result]", form);

      const payload = { createdAt: new Date().toISOString(), city: "Napoli" };
      els("[data-input]", form).forEach(inp=>{
        payload[inp.dataset.input] = inp.type === "checkbox" ? inp.checked : (inp.value || "").trim();
      });

      // minimal validation
      if(kind === "invest" && (!payload.name || !payload.email || !payload.ticket || !payload.consent)){
        showResult(result, `<span class="error">Compila nome, email, ticket e consenso (demo).</span>`);
        return;
      }
      if(kind === "partner" && (!payload.name || !payload.email || !payload.role || !payload.zone)){
        showResult(result, `<span class="error">Compila nome, email, ruolo e zona (demo).</span>`);
        return;
      }

      const key = kind === "partner" ? LS.partner : LS.invest;
      const arr = loadArr(key);
      arr.push(payload);
      saveArr(key, arr);

      showResult(result, `<strong>Richiesta salvata!</strong> (demo)<br><br><b>${payload.name}</b> &bull; Napoli &bull; ${kind === "invest" ? "Investitore" : "Partner"}<br>Ti contatteremo per approfondire.`);
      form.reset();
    });
  });

  // demo dump buttons
  els("[data-demo-dump]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const kind = btn.dataset.demoDump;
      const key = kind === "partner" ? LS.partner : LS.invest;
      const arr = loadArr(key);
      alert(JSON.stringify(arr, null, 2));
    });
  });
}

/* ---------- KPI in roadmap ---------- */
function refreshKPI(){
  const map = {
    buyerCount: loadArr(LS.buyer).length,
    sellerCount: loadArr(LS.seller).length,
    partnerCount: loadArr(LS.partner).length,
    investCount: loadArr(LS.invest).length,
  };
  Object.entries(map).forEach(([k,v])=>{
    const node = document.querySelector(`[data-kpi="${k}"]`);
    if(node) node.textContent = String(v);
  });
}

function initUtilities(){
  els("[data-reset]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const target = btn.dataset.reset;
      if(target === "all"){
        Object.values(LS).forEach(k=> localStorage.removeItem(k));
      } else if(target in LS){
        localStorage.removeItem(LS[target]);
      }
      alert("Dati demo resettati.");
      refreshKPI();
    });
  });

  const refreshBtn = document.querySelector("[data-refresh-kpi]");
  if(refreshBtn){
    refreshBtn.addEventListener("click", refreshKPI);
  }
}

/* ---------- BOOT ---------- */
document.addEventListener("DOMContentLoaded", ()=>{
  els(".stepper").forEach(initStepper);
  initForms();
  initUtilities();
  refreshKPI();
});
