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

// Workflow planner. Only this page needs the catalog. No storage or external requests.
(() => {
  const root = document.getElementById('wf-builder');
  if (!root) return;
// Local advice shared by the Team builder and the public checklist. Only the
// business and systems the user names are inputs. No account access or AI call.
const advice = (() => {
  'use strict';

  const industries = Object.freeze([
    'Pest control', 'Field services', 'Retail & e-commerce', 'Software',
    'Professional services', 'Healthcare administration', 'Other'
  ]);
  const systems = Object.freeze([
    'FieldRoutes', 'PestPac', 'ServiceTitan', 'Jobber', 'QuickBooks', 'Stripe',
    'Shopify', 'Square', 'Outlook', 'Gmail', 'Google Calendar', 'Google Sheets',
    'Excel', 'Slack', 'Microsoft Teams', 'Salesforce', 'HubSpot', 'Zendesk',
    'GitHub', 'Jira', 'Railway'
  ]);

  // Store the review beside the example it describes. A custom action uses
  // these same review rules even if the customer never selected an example.
  const catalog = {};
  function add(key, pattern, name, task, reviewer, mode, risk, check, recovery) {
    catalog[key] = {key, pattern, name, task, reviewer, mode, risk, check, recovery};
  }

  add('refund', /\b(refunds?|refunding|reimburse\w*|money back|chargebacks?)\b/,
    'Review a refund request',
    'Summarize the requested refund, the original payment and any earlier adjustments for a human decision.',
    'Support manager', 'summary',
    'A refund can go to the wrong order or be issued twice.',
    'Match the order, amount and original payment. Check prior refunds and the remaining balance.',
    'Check the payment record for a completed or pending refund before anyone tries again.');
  // Match a billing credit before the generic account-access pattern.
  add('credit', /\b(account credit|apply credit|credit memo|customer credit)\b/,
    'Review an account credit',
    'Check the account credit against the original invoice and earlier adjustments.',
    'Billing supervisor','summary',
    'A duplicate credit or incorrect amount can change the balance owed.',
    'Compare the account, amount and reason with the original invoice and earlier credits.',
    'Verify the credit in the ledger before submitting another adjustment.');
  add('access', /\b(access|permissions?|accounts?|passwords?|credentials?|logins?|privileges?|user roles?|reset user|invite user)\b/,
    'Review an access change',
    'Summarize the requested access change, who needs it, why and for how long.',
    'System owner', 'summary',
    'Changing the wrong account can expose private records or lock out a team member.',
    'Verify the requester separately. Match the account, minimum role, scope and end date.',
    'Have the system owner inspect current permissions and recent changes before repeating or reversing anything.');
  add('export', /\b(export\w*|downloads?|csv|spreadsheets?|share data|send (a |the )?(file|list|report)|bulk data|extract data)\b/,
    'Review a data export',
    'Summarize the purpose, requested fields, date range and intended audience of a data export.',
    'Data owner', 'summary',
    'An export can include extra records or expose private fields to the wrong audience.',
    'Confirm the recipient, allowed fields, row count, sharing method and expiry using a fictional sample.',
    'Check the sharing history and destination. Ask the data owner to restrict any unexpected copies.');
  add('deploy', /\b(deploy\w*|software releases?|release (a |the )?(build|version|update)|rollouts?|rollbacks?|production|merge (a |the )?(pull request|branch|code)|publish (a |the )?(release|build|version)|push code)\b/,
    'Review a deployment',
    'Summarize the proposed deployment, test results, affected service and rollback plan.',
    'Release manager', 'summary',
    'A release to the wrong environment can interrupt service or replace a working version.',
    'Confirm the target, exact revision, test results and the person responsible for rollback.',
    'Check the running revision and service health. Have the release manager decide whether to roll back.');
  add('callback', /\b(revisits?|re service|reservice|callbacks?|call backs?|retreatments?|repeat pest|repeat service|return visit|pest sighting)\b/,
    'Review a repeat pest service request',
    'Summarize a callback request against the original visit, service coverage and any open follow-up ticket.',
    'Service manager', 'summary',
    'A repeat visit could be missed, booked twice or billed despite existing service coverage.',
    'Match the service address, prior visit, coverage terms and any open follow-up ticket.',
    'Check the service history and assigned route before creating another visit or charge.');
  add('order', /\b(work orders?|job tickets?|service tickets?|job completion|close (a |the )?job|job closeout)\b/,
    'Check a work order before closing',
    'Summarize work order notes, missing completion details and outstanding follow-up.',
    'Operations manager', 'summary',
    'Closing a work order too early can hide unfinished work or trigger incorrect billing.',
    'Match the ticket, location, technician notes and outstanding tasks against the completion requirements.',
    'Review the ticket history and billing status. Ask operations to reconcile any missing work.');
  add('route', /\b(route[sd]?|routing|dispatch\w*|technician assignment|assign\w* (a |the )?technician)\b/,
    'Review technician route changes',
    'Summarize proposed route changes and identify visits with no assigned technician or a time conflict.',
    'Dispatch lead', 'summary',
    'Moving a route can strand a visit or assign two jobs to one technician at the same time.',
    'Compare the original and proposed stops, technician availability, travel time and unassigned visits.',
    'Reconcile the dispatch board with the original stop list before sending another route update.');
  add('appointment', /\b(appointment reminder|patient reminder|clinic reminder|patient outreach)\b/,
    'Draft an appointment reminder',
    'Draft an appointment reminder with placeholders for the date and office. Leave out clinical and identifying details.',
    'Office manager', 'draft',
    'A reminder can reveal private information or send someone to the wrong location.',
    'Confirm the contact preference, office and time in the scheduling system. Use only the minimum information needed.',
    'Check the delivery record and ask the office manager to review any misdirected reminder.');
  add('schedule', /\b(schedul\w*|reschedul\w*|book(s|ed|ings?)?|calendar|appointments?|time slots?|move (a |the )?visit|service visits?|cancel\w* visit)\b/,
    'Draft a service visit change',
    'Draft a proposed schedule change with a time window and a request for confirmation.',
    'Scheduling lead', 'draft',
    'A change can double-book a time slot or leave the customer expecting the old appointment.',
    'Check the original appointment, time zone, availability and customer confirmation.',
    'Compare the calendar with the latest confirmation before changing or booking the appointment again.');
  add('reminder', /\b(invoice reminders?|payment reminders?|past due notices?)\b/,
    'Review an invoice reminder',
    'Check whether an invoice reminder is appropriate before drafting a message.',
    'Billing supervisor','draft',
    'A reminder could reach a customer who already paid or disputed the balance.',
    'Check payments, open disputes, the delivery address and prior reminders.',
    'Check delivery status and reconcile the balance before anyone sends another reminder.');
  add('invoice', /\b(invoices?|billing|bill\w*|payments?|charg\w*|receipts?|payouts?|payroll|expenses?|pay (a |the )?vendor)\b/,
    'Check an invoice adjustment',
    'Summarize the proposed invoice adjustment, supporting records and remaining balance.',
    'Billing manager', 'summary',
    'A duplicate adjustment or incorrect total can change what a customer owes.',
    'Match the invoice, customer, line items, prior payments and authorized amount.',
    'Reconcile pending and posted entries against the ledger before making another adjustment.');
  add('shipment', /\b(ship\w*|delivery address|fulfill\w*|orders?|tracking number)\b/,
    'Draft a shipping update',
    'Draft a shipping update that distinguishes confirmed tracking details from estimated delivery.',
    'Fulfillment lead', 'draft',
    'A shipping update can disclose another order or promise an unconfirmed delivery date.',
    'Match the order, recipient, carrier status and most recent scan. Label estimates clearly.',
    'Check the order timeline and sent messages before issuing a correction.');
  add('inventory', /\b(stock|inventory|replenish\w*|reorder\w*)\b/,
    'Review an inventory adjustment',
    'Summarize the proposed inventory change and any difference between counted and recorded units.',
    'Inventory lead', 'summary',
    'An incorrect adjustment can make unavailable items appear ready for sale.',
    'Confirm the product, location, unit size, count time and any pending transfers.',
    'Check the adjustment history and recount affected items before changing the balance again.');
  add('quote', /\b(quotes?|proposals?|estimates?|contracts?|discounts?|pricing)\b/,
    'Draft a quote follow-up',
    'Draft a follow-up about an existing quote using approved terms. Leave unconfirmed details as placeholders.',
    'Sales lead', 'draft',
    'An outdated quote can commit the team to the wrong price, scope or deadline.',
    'Verify the recipient, latest quote version, approved terms, expiry and exceptions.',
    'Check the most recent quote and correspondence before issuing a corrected version.');
  add('lead', /\b(leads?|sales pipeline|crm|opportunit\w*|client records?|contacts?|customer records?)\b/,
    'Review a customer record update',
    'Summarize proposed changes to a customer record and flag conflicting details or potential duplicates.',
    'Customer operations lead', 'summary',
    'An update can replace verified contact details or merge two different customers.',
    'Compare the record ID, source, changed fields and any existing matching records.',
    'Inspect the change history. Ask the record owner to reconcile conflicting versions.');
  add('handoff', /\b(handoff\w*|hand off|shift|meeting|recap|team update|project status|incident|support ticket|meeting notes?)\b/,
    'Prepare a team handoff',
    'Summarize open work, owners, deadlines and unresolved questions for the next person.',
    'Team lead', 'summary',
    'An omitted task or incorrect owner can cause a missed deadline.',
    'Match each open item to a named owner, source record and due date. Flag unassigned work.',
    'Reconcile the handoff with current task status and confirm changes with the receiving lead.');
  add('message', /\b(e ?mails?|messages?|reply|replies|respond\w*|text\w*|sms|client update|notifications?|customer update|outreach|send\w*)\b/,
    'Draft a customer email',
    'Draft a customer email for review, marking any missing facts or unresolved commitments.',
    'Support lead', 'draft',
    'A message can reach the wrong recipient or promise an outcome the team has not agreed to.',
    'Check the recipients, attachments, private details, stated commitments and any previous reply.',
    'Review sent items and delivery status before resending. Ask the reviewer to handle any incorrect disclosure.');
  add('general', null,
    'Review a proposed change',
    'Summarize a proposed change, who it affects and what still needs a human decision.',
    'Business owner', 'summary',
    'A mistaken target, missing detail or repeated action can create an unintended change.',
    'Confirm the requested result, affected records, responsible person and how to verify success.',
    'Pause further changes. Review the latest record with its owner before repeating the action.');

  // The ordering within each list breaks ties. An exact business and tool
  // match ranks above a business-only or a tool-only suggestion.
  const sectors = [
    [/\b(pests?|termite\w*|exterminat\w*|mosquito\w*|wildlife|rodents?)\b/, ['callback','route','order','schedule','message','invoice']],
    [/\b(field services?|hvac|plumb\w*|electric\w*|roofing|landscap\w*|repair\w*|cleaning|lawn\w*|construction|contractor\w*|dispatch\w*|trucking|logistics|auto service)\b/, ['order','schedule','route','quote','invoice','message']],
    [/\b(retail\w*|e ?commerce|shop\w*|store\w*|boutique|wholesale\w*|merch\w*|sell\w*|orders?)\b/, ['refund','shipment','inventory','message','invoice','export']],
    [/\b(software|saas|it|app development|engineer\w*|developers?|technology|hosting|cloud|devops)\b/, ['deploy','access','handoff','export','message']],
    [/\b(professional services|consult\w*|accounting|bookkeeping|finance|agency|agencies|marketing|legal|law|attorney\w*|insurance|real estate|property management|architect\w*)\b/, ['quote','lead','invoice','handoff','message','export']],
    [/\b(health\w*|medical|clinic\w*|hospitals?|dental|dentist\w*|physician\w*|patients?|therapy|veterinar\w*|pharmac\w*)\b/, ['appointment','schedule','access','export','handoff']]
  ];
  const tools = [
    [/\b(field ?routes|pest ?pac|pest ?routes|gorilla ?desk)\b/, ['callback','route','order','schedule','invoice']],
    [/\b(service ?titan|jobber|housecall pro|field service|dispatch\w*|work orders?)\b/, ['order','schedule','route','quote','invoice']],
    [/\b(stripe|paypal|square|payments?|checkout)\b/, ['refund','invoice']],
    [/\b(quick ?books|xero|accounting|ledger|invoic\w*|billing)\b/, ['invoice','quote','refund','export']],
    [/\b(shopify|woo ?commerce|bigcommerce|orders?|storefront|online store|point of sale|pos)\b/, ['shipment','refund','inventory','invoice']],
    [/\b(google calendar|calend\w*|scheduling|scheduler|bookings|appointments?)\b/, ['schedule','appointment','route']],
    [/\b(outlook|microsoft 365|office 365|gmail|e ?mail|google workspace|mailchimp|sendgrid|smtp|sms|twilio)\b/, ['message','quote','appointment','schedule','shipment']],
    [/\b(sales ?force|hub ?spot|crm|pipedrive|zoho)\b/, ['lead','quote','message','export']],
    [/\b(zendesk|intercom|helpscout|support desk|help ?desk)\b/, ['message','handoff','refund','callback']],
    [/\b(git ?hub|gitlab|railway|azure|aws|digital ?ocean|vercel|deploy\w*)\b/, ['deploy','access','handoff']],
    [/\b(google sheets|excel|spreadsheets?|drive|dropbox|onedrive|sharepoint|airtable|database|sql|warehouse|inventory)\b/, ['export','inventory','lead','handoff']],
    [/\b(slack|microsoft teams|teams|jira|asana|notion|trello|monday|task manager)\b/, ['handoff','message','access']],
    [/\b(epic|ehr|emr|patient portal|dental software|athenahealth)\b/, ['appointment','schedule','access','export']],
    [/\b(okta|entra|identity|active directory|permissions?|logins?)\b/, ['access','handoff']]
  ];
  function clean(value,max) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\p{Cc}\p{Bidi_Control}\u200b<>]/gu,' ').replace(/\s+/g,' ').trim().slice(0,max)
      .replace(/[\ud800-\udbff]$/,'').trim();
  }
  const normalize = s => s.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  function suggest(profile = {}) {
    const business = clean(profile.business,80);
    const choices = new Map();
    for (const value of Array.isArray(profile.systems) ? profile.systems : []) {
      const label = clean(value,60);
      if (label && !choices.has(normalize(label))) choices.set(normalize(label),label);
    }
    if (!business && !choices.size) return [];
    const sector = normalize(business);
    const preferences = sectors.find(([pattern])=>pattern.test(sector))?.[1] || [];
    const candidates = new Map();
    function offer(key,system,score) {
      if (!candidates.has(key) || candidates.get(key).score < score) candidates.set(key,{key,system,score});
    }
    preferences.forEach((key,i)=>offer(key,'',30-i*3));
    for (const [term,label] of choices) {
      const keys = tools.find(([pattern])=>pattern.test(term))?.[1];
      if (!keys) {
        // Two business-specific suggestions take priority over an
        // unknown system. Never guess which tasks it supports.
        offer('general',label,25);
        continue;
      }
      keys.forEach((key,i)=>{
        const index = preferences.indexOf(key);
        // Avoid guessing the use of a general tool. An email address alone
        // does not imply that the team handles patients, quotes or shipping.
        if (index<0 && i>0 && (preferences.length || ['appointment','callback','shipment','route'].includes(key))) return;
        offer(key,label, (index>=0 ? 90-index*5 : 32) - i*4);
      });
    }
    for (const key of ['general','message','handoff']) {
      if (candidates.size>=3) break;
      if (!candidates.has(key)) offer(key,'',1);
    }
    const ranked = [...candidates.values()].sort((a,b)=>b.score-a.score);
    // Surface at least one match for each selected tool before more ideas
    // for that same tool. Never attach an unrelated product to a suggestion.
    const seen = new Set(), first = [], more = [];
    for (const item of ranked) {
      if (item.system && item.key!=='general' && !seen.has(item.system)) {
        seen.add(item.system);
        first.push(item);
      } else more.push(item);
    }
    return first.concat(more).slice(0,5).map(({key,system})=>{
      const {name,task,reviewer,mode,risk} = catalog[key];
      const evidence = [preferences.includes(key)?business:'',system].filter(Boolean);
      const why = (evidence.length ? evidence.join(' · ') + ' — ' : '') + risk;
      return {key,why,name,task,system,permission:'unknown',reviewer,mode};
    });
  }

  function review(flow = {}) {
    const task=clean(flow.task,320), name=clean(flow.name,70);
    const system=clean(flow.system,60), reviewer=clean(flow.reviewer,60);
    const rows=Object.values(catalog);
    const match=text=>{
      const action=normalize(text);
      return rows.find(row=>row.pattern?.test(action));
    };
    const reference=rows.find(row=>task===row.task) || match(task) || match(name) ||
      (flow.mode==='draft'?catalog.message:catalog.general);
    const unassigned = !reviewer || /^(unassigned|nobody|none|unknown|not sure|tbd|no one)$/i.test(reviewer);
    const who = unassigned ? 'a designated reviewer' : reviewer;
    const where = system ? ' in ' + system : '';
    const rules = {
      automatic: ['Add an approval step', 'Require approval from '+who+' before the action can go ahead'+where+'.'],
      approval: ['Check the approval step', 'Confirm that '+who+' reviews the exact change before it takes effect'+where+'.'],
      draft: ['Keep a human in control', 'Keep this workflow in draft mode. Have '+who+' review the draft before anyone uses it'+where+'.'],
      unknown: ['Confirm current permissions', 'Ask '+who+' to check current permissions'+where+'. Keep the action on hold until the review is complete.']
    };
    const [headline,recommendation]=Object.hasOwn(rules,flow.permission)?rules[flow.permission]:rules.unknown;
    const {risk,check,recovery}=reference;
    if (unassigned) return {headline:'Assign a reviewer',risk,check,recovery,
      recommendation:'Choose a person with authority to review this action before it goes ahead.'};
    return {headline,risk,recommendation,check,recovery};
  }

  return Object.freeze({industries,systems,suggest,review});
})();

(() => {
  'use strict';
  const modes = {ask:'Answer a question', summary:'Summarize text', draft:'Draft a reply', action:'Other action'};
  const permissions = {unknown:'Not sure yet', automatic:'Can act on its own', approval:'Needs approval first', draft:'Drafts only'};
  const clean = text => text.trim().replace(/\s+/g, ' ');
  const fold = text => clean(text).normalize('NFKC').toLowerCase();
  const matches = (a,b) => fold(a) === fold(b);
  const element = (tag, cls = '', text = '') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  function box(cls, ...children) {
    const node = element('div', cls);
    node.append(...children);
    return node;
  }
  const hint = text => element('p', 'wb-hint', text);
  const title = text => element('h3', '', text);
  const row = (...children) => box('wb-row', ...children);
  function button(text, fn, kind = 'link') {
    const node = element('button', 'wb-' + kind, text);
    node.type = 'button';
    node.addEventListener('click', fn);
    return node;
  }
  function field(caption, input) {
    const node = element('label', '', caption);
    node.append(input);
    return node;
  }
  function entry(value, placeholder, length, oninput, multiline = false) {
    const node = element(multiline ? 'textarea' : 'input');
    node.placeholder = placeholder;
    node.value = value;
    node.maxLength = length;
    node.autocomplete = 'off';
    node.spellcheck = false;
    node.addEventListener('input', () => oninput(node.value));
    return node;
  }
  function select(options, value, change) {
    const node = element('select');
    for (const [key, label] of Object.entries(options)) {
      const opt = element('option', '', label);
      opt.value = key;
      node.append(opt);
    }
    node.value = value;
    node.addEventListener('change', () => change(node.value));
    return node;
  }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    return Array.from(b, (byte,i) => ([4,6,8,10].includes(i) ? '-' : '') + byte.toString(16).padStart(2,'0')).join('');
  }

  function mount(root, original) {
    const planner = advice;
    root.tabIndex = -1;
    let plan = original, profile, draft, status, body;
    let example = false;
    const dismissed = new Set();
    const full = () => plan.items.length >= 3;
    const editing = () => plan.items.some(item => item.id === draft?.id);
    const manual = 'Planning only. No system is connected and no action is approved or executed here.';
    const privacy = 'Use fictional examples only. Reloading or resetting clears your entries.';
    function reset() {
      plan = original;
      example = true;
      draft = {...plan.items[0]};
      profile = null;
      dismissed.clear();
      render();
    }
    function warn(text, input) {
      status.textContent = text;
      input?.focus();
    }
    function save(items, message, includeProfile = true) {
      const next = {...plan, items};
      if (includeProfile && profile) {
        if (profile.extra.trim()) return warn('Add the typed system or clear its field before saving.');
        next.business = clean(profile.business);
        next.systems = [...profile.systems];
      }
      plan = next;
      profile = draft = null;
      example = false;
      render(message + ' Changes stay in this tab.');
    }
    function resetExample() {
      if (confirm('Reset to the refund example and discard changes in this tab?')) reset();
    }
    function start(item) {
      example = false;
      const source = item || {name:'',task:'',system:plan.systems[0] || '',permission:'unknown',reviewer:'',mode:'action'};
      const {name,task,system,permission,reviewer,mode} = source;
      draft = {id:source.id || uuid(), name, task, system, permission, reviewer, mode};
      render();
    }
    function home() {
      example = false;
      draft = profile = null;
      render();
    }
    function setup() {
      profile = {business:plan.business, systems:[...plan.systems], extra:''};
      render();
    }
    function dashboard() {
      const actions = row(button('Suggestions', setup, 'outline'));
      if (!full()) actions.append(button('+ Add a workflow', () => start(), 'primary'));
      const intro = box('wb-intro', row(element('h2','','Your workflows'),
        element('span','wb-count',plan.items.length + ' of 3')));
      intro.append(hint(full() ? 'All three slots are filled. Edit or remove a workflow to make room.' :
        'Create a workflow or get suggestions based on your business and systems.'));
      body.append(box('wb-top', intro, actions));
      if (plan.items.length) {
        const list = box('wb-list');
        for (const item of plan.items) {
          const controls = row(button('Edit & review', () => start(item)));
          const card = box('wb-card', element('span','wb-kicker',item.system),
            title(item.name), hint(modes[item.mode] + ' · ' + permissions[item.permission]), controls);
          card.setAttribute('role','group');
          card.setAttribute('aria-label',item.name);
          list.append(card);
        }
        body.append(list);
      }
      {
        const tools = row();
        if (plan.items.length) tools.append(...exportsFor(plan.items));
        tools.append(button('Reset example',resetExample));
        body.append(box('wb-foot', hint(privacy), tools));
      }
    }

    function suggestions() {
      const chips = box('wb-row wb-chips');
      const results = box('wb-side');
      const other = '__custom';
      const industries = Object.fromEntries(planner.industries.filter(i => i !== 'Other').map(i => [i,i]));
      const choice = profile.business && !Object.hasOwn(industries, profile.business) ? other : profile.business;
      const custom = entry(choice === other ? profile.business : '', 'e.g. Bicycle repair', 80, value => {
        profile.business = value;
        refresh();
      });
      const customField = field('Your business type',custom);
      customField.hidden = choice !== other;
      const industry = select({'':'Select a business type', ...industries, [other]:'Other business…'}, choice, v => {
        customField.hidden = v !== other;
        profile.business = v === other ? custom.value : v;
        if (v === other) custom.focus();
        refresh();
      });
      const extra = entry(profile.extra, 'Another system', 60, v => { profile.extra = v; });
      extra.setAttribute('aria-label','Another system');
      function toggle(name, add = false) {
        status.textContent = '';
        const index = profile.systems.findIndex(s => matches(s, name));
        if (!name) return warn('Enter a system name.',extra);
        if (index >= 0 && add) return warn('This system is already selected.',extra);
        if (index < 0 && profile.systems.length >= 10) return warn('Select up to 10 systems.');
        if (index < 0) profile.systems.push(name);
        else profile.systems.splice(index,1);
        if (add) profile.extra = extra.value = '';
        refresh();
        if (add) extra.focus();
        else Array.from(chips.children).find(node => matches(node.textContent,name))?.focus();
      }
      const add = () => toggle(clean(extra.value),true);
      extra.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      function refresh() {
        chips.replaceChildren();
        const all = [...planner.systems, ...profile.systems.filter(s => !planner.systems.some(k => matches(k,s)))];
        for (const name of all) {
          const chip = button(name, () => toggle(name), 'chip');
          chip.setAttribute('aria-pressed', String(profile.systems.some(s => matches(s,name))));
          chips.append(chip);
        }
        const ideas = planner.suggest({business:clean(profile.business), systems:[...profile.systems]});
        results.replaceChildren(title('Suggested workflows'));
        if (full()) results.append(hint('Remove a saved workflow to add a suggestion.'));
        if (!ideas.length) results.append(hint('Choose a business type or select a system to see suggestions.'));
        for (const idea of ideas) {
          if (dismissed.has(idea.key)) continue;
          const controls = row();
          const existing = plan.items.some(i => matches(i.name,idea.name));
          if (existing) controls.append(element('span','wb-kicker','Already saved'));
          else if (!full()) controls.append(button('Customize', () => {
            if (profile.extra.trim()) return warn('Add the typed system or clear its field first.',extra);
            start(idea);
          },'outline'));
          controls.append(button('Dismiss', () => { dismissed.add(idea.key); refresh(); }));
          results.append(box('wb-idea', title(idea.name), hint(idea.why), controls));
        }
        if (ideas.some(idea => dismissed.has(idea.key))) results.append(button('Show dismissed suggestions', () => {
          dismissed.clear();
          refresh();
        }));
      }
      const editor = box('wb-editor', title('Business & systems'), hint(privacy),
        field('Business type', industry), customField,
        box('wb-stack', element('strong','','Systems you use'), chips,
          box('wb-add', extra, button('Add',add,'outline'))),
        hint('Pick up to 10 systems. Suggestions use rules in your browser. You don’t need an account or an AI model.'),
        row(button('Save profile', () => save(plan.items,'Profile updated.'), 'primary'), button('Cancel', home)));
      body.append(box('wb-grid', editor, results));
      refresh();
    }

    function editor() {
      const side = box('wb-side');
      const existing = editing();
      const index = existing ? plan.items.findIndex(i => i.id === draft.id) : plan.items.length;
      const inputs = {};
      function live() {
        const r = planner.review(draft);
        const details = Object.entries({'Risk. ':r.risk, 'Recommendation. ':r.recommendation, 'Before approval. ':r.check, 'If the result is unclear. ':r.recovery});
        side.replaceChildren(box('wb-between',title('Review checklist'),element('span','wb-count',(index+1) + ' of 3')),
          box('wb-review', element('span', ['automatic','unknown'].includes(draft.permission) ? 'wb-kicker wb-warn' : 'wb-kicker',r.headline),
          title(clean(draft.name) || 'Your workflow'), ...details.map(([label,value]) => {
            const p = element('p');
            p.append(element('strong','',label),element('span','',value));
            return p;
          })), hint(manual));
        if (example) side.append(row(...exportsFor([draft])));
      }
      function input(key,label,placeholder,length,multi = false) {
        inputs[key] = entry(draft[key],placeholder,length,v => {draft[key] = v; live();},multi);
        return field(label,inputs[key]);
      }
      function choose(key,label,options) {
        return field(label,select(options,draft[key],v => {draft[key] = v; live();}));
      }
      function commit() {
        const item = {...draft};
        for (const key of Object.keys(inputs)) {
          item[key] = key === 'task' ? item[key].trim() : clean(item[key]);
          if (!item[key] || item[key].length > inputs[key].maxLength) return warn('Complete each workflow field before saving.',inputs[key]);
        }
        if (plan.items.some(i => i.id !== item.id && matches(i.name,item.name))) {
          return warn('Choose a different workflow name. This one is already saved.',inputs.name);
        }
        const items = [...plan.items];
        items[index] = item;
        return save(items,existing ? 'Workflow updated.' : 'Workflow added.');
      }
      const actions = row(button(existing ? 'Save changes' : 'Save workflow', commit, 'primary'),
        button(profile ? 'Back to suggestions' : 'Cancel', () => {
          if (profile) { draft = null; render(); }
          else home();
        }));
      if (existing) actions.append(button('Remove', () => {
        if (confirm('Remove this saved workflow and discard its edits?')) {
          return save(plan.items.filter(i => i.id !== draft.id), 'Workflow removed.', false);
        }
      }, 'remove'));
      if (example) {
        const leave = fn => () => {
          if (Object.keys(draft).some(key => draft[key] !== plan.items[0][key]) &&
              !confirm('Discard the unsaved edits to this example?')) return;
          draft = null;
          // The untouched example is a starting point, not a reserved slot.
          plan = {items:[],business:'',systems:[]};
          dismissed.clear();
          example = false;
          fn();
        };
        body.append(box('wb-top',box('wb-intro',element('h2','','Your workflows'),
          hint('Edit the refund example or start with a task from your business.')),
          row(button('Reset example',resetExample),button('Suggestions',leave(setup),'outline'),
            button('+ Add a workflow',leave(() => start()),'primary'))));
      }
      const left = box('wb-editor', element('span','wb-kicker wb-rule','Workflow ' + (index+1)),
        hint(privacy), input('name','Workflow name','e.g. Review a refund',70),
        input('task','What should the AI do?','Describe the task and the result you expect.',320,true),
        box('wb-pair', input('system','System','e.g. Shopify',60),choose('mode','AI task type',modes)),
        box('wb-pair',choose('permission','Current permissions',permissions),
          input('reviewer','Proposed reviewer','e.g. Support manager',60)),
        hint(profile ? 'Saving also updates your business and systems.' : 'Permissions describe your current setup. Saving does not change access.'),
        actions);
      body.append(box('wb-grid',left,side));
      live();
    }

    function exportsFor(items) {
      const lines = ['GVAI Safety Systems · Workflow review', 'Self-guided checklist · Fictional examples only', manual];
      for (const i of items) {
        const r = planner.review(i);
        lines.push('', i.name, i.task, i.system + ' · ' + modes[i.mode], permissions[i.permission],
          'Proposed reviewer · ' + i.reviewer, r.headline, 'Risk. ' + r.risk, 'Recommendation. ' + r.recommendation,
          'Before approval. ' + r.check, 'If the result is unclear. ' + r.recovery);
      }
      const text = lines.join('\n');
      return [button('Save checklist', () => {
        const a = element('a');
        a.href = URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
        a.download = 'GVAI-workflow-checklist.txt';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href),30000);
      },'outline'), button('Print', () => {
        const print = element('div','wb-print',text);
        root.append(print);
        root.classList.add('wb-printing');
        try { window.print(); } finally { print.remove(); root.classList.remove('wb-printing'); }
      })];
    }
    function render(message = '') {
      const wasActive = root.contains?.(document.activeElement);
      body = box('wb-body');
      status = element('p','wb-status',message);
      status.setAttribute('role','status');
      if (draft) editor();
      else if (profile) suggestions();
      else dashboard();
      root.replaceChildren(body, status);
      // Returning from a suggestion deep in a mobile list should reveal the editor.
      if (wasActive) {
        root.focus({preventScroll:true});
        if (root.getBoundingClientRect().top < 90) root.scrollIntoView({block:'start'});
      }
    }
    reset();
  }
  mount(root, {
    business:'Retail & e-commerce', systems:['Stripe'],
    items:[{id:'example', name:'Issue a refund', task:'Review a request to issue a $500 refund on the original payment. Flag any prior refund on the order.',
      system:'Stripe', permission:'automatic', reviewer:'Support manager', mode:'action'}]
  });
})();

})();
