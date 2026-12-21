"use strict";

(() => {
  const menu = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");
  if (menu && nav) {
    menu.addEventListener("click", () => {
      const open = menu.getAttribute("aria-expanded") !== "true";
      menu.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      menu.querySelector(".sr-only").textContent = open ? "Close navigation" : "Open navigation";
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menu.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        menu.querySelector(".sr-only").textContent = "Open navigation";
      }
    });
  }

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

})();

(() => {
  const demo = document.querySelector("[data-watch-demo]");
  if (!demo) return;

  const stages = [...demo.querySelectorAll(".watch-stages li")];
  const controls = demo.querySelector("[data-demo-controls]");
  const status = demo.querySelector("[data-demo-status]");
  const play = demo.querySelector("[data-demo-play]");
  const skip = demo.querySelector("[data-demo-skip]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stepDuration = 6000;
  let timers = [];

  function showStage(index) {
    stages.forEach((stage, number) => {
      if (number === index) stage.setAttribute("aria-current", "step");
      else stage.removeAttribute("aria-current");
    });
    return stages[index].querySelector("strong").textContent;
  }

  function finish(message) {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
    showStage(stages.length - 1);
    status.textContent = message;
    play.disabled = false;
    play.textContent = reducedMotion.matches ? "Show outcome" : "Replay simulation";
    if (document.activeElement === skip) play.focus();
    skip.disabled = true;
  }

  play.addEventListener("click", () => {
    if (reducedMotion.matches) {
      finish("Simulation outcome: stop requested by a human operator.");
      return;
    }
    skip.disabled = false;
    if (document.activeElement === play) skip.focus();
    play.disabled = true;
    status.textContent = "Simulation: " + showStage(0);
    stages.slice(1).forEach((_, index) => {
      const step = index + 1;
      timers.push(window.setTimeout(() => {
        status.textContent = "Simulation: " + showStage(step);
      }, stepDuration * step));
    });
    timers.push(window.setTimeout(() => {
      finish("Simulation complete. No stop was issued to a live system.");
    }, stepDuration * stages.length));
  });

  skip.addEventListener("click", () => {
    finish("Simulation skipped to the outcome: stop requested by a human operator.");
  });

  function updateMotionPreference() {
    if (timers.length) finish("Timed playback ended. All three simulation steps are shown.");
    play.textContent = reducedMotion.matches ? "Show outcome" : "Play simulation (18 seconds)";
    status.textContent = reducedMotion.matches
      ? "Read the three steps above or show the outcome."
      : "Play the 18-second sequence or read the three steps above.";
  }

  reducedMotion.addEventListener("change", updateMotionPreference);
  updateMotionPreference();
  controls.hidden = false;
  status.hidden = false;
})();

// Local checklist only. No storage, data collection, or authorization.
(() => {
  const form = document.getElementById("review-checks");
  if (!form) return;
  const items = [...form.querySelectorAll('input[type="checkbox"]')];
  const status = form.querySelector('output');
  function update() {
    const count = items.filter(item => item.checked).length;
    status.textContent = count === items.length
      ? 'Review complete. You still decide whether to proceed.'
      : count + ' of ' + items.length + ' reviewed';
  }
  function reset() {
    items.forEach(item => { item.checked = false; });
    update();
  }
  form.querySelector('button').hidden = false;
  form.addEventListener('change', update);
  form.addEventListener('reset', reset);
  form.addEventListener('submit', event => event.preventDefault());
  window.addEventListener('pageshow', reset);
  reset();
})();

// No network calls, stored answers or customer data. Only the fixed
// selections below can appear in the download and email draft.
(() => {
  const get = name => document.getElementById('setup-' + name);
  const root = get('live');
  if (!root) return;
  const menu = [
    {
      label: 'Issue a refund',
      role: 'Support manager',
      risk: 'A $500 refund could go to the wrong order or be issued twice.',
      check: 'Match the order, amount and original payment. Check for a previous refund before approving.',
      next: 'If confirmation is missing, check the payment record before trying again.'
    },
    {
      label: 'Send a customer email',
      role: 'Support manager',
      risk: 'The email could expose another customer’s details or make an unauthorized promise.',
      check: 'Review the recipient, commitments and attachments against the original request.',
      next: 'Check the sent folder and delivery status before resending.'
    },
    {
      label: 'Send an invoice reminder',
      role: 'Billing supervisor',
      risk: 'A reminder might go out after the customer paid or disputed the balance.',
      check: 'Check the current balance, open disputes and billing contact before sending.',
      next: 'Reconcile the delivery record before allowing another reminder.'
    },
    {
      label: 'Apply an account credit',
      role: 'Billing supervisor',
      risk: 'A duplicate credit or incorrect amount could change the balance owed.',
      check: 'Compare the account, amount and reason with the original invoice and prior credits.',
      next: 'Verify the credit in the ledger before submitting another adjustment.'
    },
    {
      label: 'Export customer data',
      role: 'Data owner',
      risk: 'A report could include unnecessary identifiers or reach an unintended recipient.',
      check: 'Confirm the recipient and permitted fields. Use totals when individual records are unnecessary.',
      next: 'Verify the destination and access settings before sharing another copy.'
    }
  ];
  const roles = ['Support manager','Billing supervisor','Data owner','Team lead','Unassigned'];
  const modes = ['Can act on its own','Needs human approval','Can only draft'];
  const choice = n => ({kind:n,role:roles.indexOf(menu[n].role),mode:0});
  let rows = [choice(0)];
  function element(tag,text,cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function edit() {
    const box = get('rows');
    box.replaceChildren();
    rows.forEach((row, i) => {
      const field = element('fieldset');
      field.append(element('legend','WORKFLOW ' + (i+1)));
      const control = (label,options,key) => {
        const wrap = element('label',label);
        const select = element('select');
        options.forEach((text,n) => {
          const option = element('option',text);
          option.value=String(n);
          option.selected = row[key] === n;
          if(key==='kind') option.disabled=rows.some(other=>other!==row && other.kind===n);
          select.append(option);
        });
        select.addEventListener('change', () => {
          row[key] = select.selectedIndex;
          if (key==='kind') {
            row.role=roles.indexOf(menu[row.kind].role);
            field.querySelector('.reviewer select').selectedIndex=row.role;
            for(const dropdown of box.querySelectorAll('.action select')) {
              [...dropdown.options].forEach((opt,n) => {
                opt.disabled=dropdown.selectedIndex!==n && rows.some(other=>other.kind===n);
              });
            }
          }
          review();
        });
        wrap.className = key==='kind'?'action':key==='role'?'reviewer':'permission';
        wrap.append(select);
        field.append(wrap);
      };
      control('AI action',menu.map(m=>m.label),'kind');
      control('Current permissions',modes,'mode');
      control('Proposed reviewer',roles,'role');
      if(rows.length>1) {
        const remove=element('button','Remove workflow '+(i+1),'setup-link');
        remove.type='button';
        remove.addEventListener('click',()=>{
          rows.splice(i,1);
          edit();
          get('add').focus();
        });
        field.append(remove);
      }
      box.append(field);
    });
    get('add').hidden=rows.length===3;
    review();
  }
  function review() {
    const report=['GVAI Team | Review checklist','Self-guided example. No human review, monitoring or enforcement has occurred.'];
    const draft=['Hello GVAI,','I’d like to arrange guided setup for these example workflows. Please check compatibility.'];
    const result=get('output');
    result.replaceChildren();
    let gaps=0;
    rows.forEach(({kind,role,mode},i) => {
      const item=menu[kind], who=roles[role], unassigned=who==='Unassigned';
      const label=unassigned?'Assign a reviewer':mode===0?'Add an approval step':mode===1?'Check the approval step':'Keep draft access limited';
      const action=unassigned?'Choose someone with the authority to review this action before it goes ahead.':
        mode===0?'Require approval from the '+who.toLowerCase()+' before the AI acts.':
        mode===1?'Confirm the '+who.toLowerCase()+' sees the exact action and can reject it before it runs.':
        'Keep the final action with the '+who.toLowerCase()+'. Check that the AI cannot carry it out directly.';
      const caution=unassigned||mode===0;
      if (caution) gaps++;
      const line=(i+1)+'. '+item.label+' — '+modes[mode]+' · Proposed reviewer — '+who;
      report.push(line,label);
      draft.push(line);
      const card=element('article',null,'setup-result');
      const tag=element('span',label,'setup-tag');
      if(caution) tag.dataset.tone='check';
      card.append(tag,element('h4',item.label));
      for(const [heading,copy] of [['Risk',item.risk],['Recommendation',action],['Before approval',item.check],['If the result is unclear',item.next]]) {
        const p=element('p');
        p.append(element('strong',heading+'. '),document.createTextNode(copy));
        card.append(p);
        report.push(heading+'. '+copy);
      }
      result.append(card);
    });
    get('count').textContent=rows.length+' of 3';
    get('status').textContent=gaps===0?'Verify the limits with your reviewer.':gaps===1?'1 workflow needs an approval decision.':gaps+' workflows need an approval decision.';
    draft.push('My two available times\n1. [date and time]\n2. [date and time]\nTime zone [enter here]','Please confirm a time by email.');
    const body=draft.join('\n\n');
    get('draft').textContent=body;
    get('email').href='mailto:contact@gvaisafety.com?subject=GVAI%20Team%20guided%20setup&body='+encodeURIComponent(body.replaceAll('\n','\r\n'));
    get('save').href='data:text/plain;charset=utf-8,'+encodeURIComponent(report.join('\n\n')+'\n');
  }
  get('add').addEventListener('click',()=>{
    if(rows.length>=3)return;
    const kind=menu.findIndex((_,n)=>!rows.some(row=>row.kind===n));
    rows.push(choice(kind));
    edit();
    get('rows').lastElementChild.querySelector('select').focus();
  });
  get('reset').addEventListener('click',()=>{
    rows=[choice(0)];
    get('details').open=false;
    edit();
    get('rows').querySelector('select').focus();
  });
  get('print').addEventListener('click',()=>window.print());
  edit();
  root.hidden=false;
})();
