/* One contact form; the optional service is activated only by verified public
   configuration. No keys or private CVs are included. Browser validation helps
   visitors; the service must apply its own validation, spam controls and limits.
   Native fetch implements Formspree's vanilla JavaScript/AJAX transport. The
   two-step review/send flow is intentional; no third-party SDK or API key is
   needed. Never initialise a second submit handler on the same form. */

// Do not render untrusted provider response text. Translate known status codes
// into friendly, fixed messages. A successful HTTP response acknowledges the
// submission; it does not prove that an email arrived in the owner's inbox.
async function formspreeOutcome(response) {
  if (response.status === 429) return {ok:false,
    message:'The enquiry service is busy or has reached its submission limit. Please wait, or use the email draft below.'};
  if ([400,422].includes(response.status)) return {ok:false,
    message:'The service rejected this enquiry. Please check the email address and required fields, or use the email draft below.'};
  if ([401,403,404].includes(response.status)) return {ok:false,
    message:'The enquiry service is currently unavailable. Please use the email draft below.'};
  if (!response.ok || response.redirected) return {ok:false,
    message:'Delivery could not be confirmed. Please use the email draft or try again. If the request reached the service, it may have been submitted.'};
  // Formspree's AJAX examples treat a 2xx status as acceptance. Require a
  // JSON acknowledgement (or an explicit 204 with no body), and never treat
  // an unexpected challenge page or a provider-reported error as success.
  if (response.status !== 204) {
    let body;
    try { body = await response.json(); } catch { body = null; }
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        body.ok === false || body.error || (body.errors && (!Array.isArray(body.errors) || body.errors.length))) {
      return {ok:false,message:'Delivery could not be confirmed. Please use the email draft or try again. Your enquiry may have reached the service.'};
    }
  }
  return {ok:true};
}
// Render a receipt only after Formspree acknowledges acceptance. Its monthly
// allowance can delay email notifications even when the provider accepts the
// enquiry. Keep a direct email option visible without claiming inbox delivery.
// The only interpolated value is the escaped, site-configured email address;
// no user-entered details are retained in the receipt or put into its link.
function enquiryReceipt() {
  return `<div class="callout"><strong>Thank you for getting in touch.</strong><p>Your enquiry has been submitted successfully.</p><p class="small">If your enquiry is urgent or you have not received a response within a few days, please <a href="mailto:${esc(profile.email)}">contact me directly by email</a>.</p></div>`;
}

function bindForms(isCV) {
  const form = $('#contactForm'), out = $('#contactResult'), type = $('#enquiryType');
  const submit = $('#prepareContact');
  let sending = false;
  type.value = isCV ? 'cv' : 'general';
  function toggle() {
    const cv = type.value === 'cv';
    for (const [id, show] of [['generalFields', !cv], ['cvFields', cv]]) {
      const el = $('#'+id); el.hidden = !show;
      el.querySelectorAll('input, textarea, select').forEach(field => field.disabled = !show);
    }
    submit.textContent = formEndpoint ? 'Review enquiry' : cv ? 'Prepare CV request' : 'Prepare email';
    out.innerHTML = '';
  }
  type.addEventListener('change', toggle); toggle();
  form.addEventListener('input', () => { if (!sending) out.innerHTML = ''; });
  // Mark the first invalid field and move keyboard focus to it. The error
  // summary is announced and associated with that field until corrected.
  const clearError = () => form.querySelectorAll('[aria-invalid="true"]').forEach(field => {
    field.removeAttribute('aria-invalid'); field.removeAttribute('aria-describedby');
  });
  form.addEventListener('input', clearError);
  type.addEventListener('change', clearError);
  const fail = (msg, name) => {
    clearError();
    out.textContent = msg;
    const field = [...form.querySelectorAll('input, textarea, select')].find(el=>el.name===name && !el.disabled);
    if (field) {
      field.setAttribute('aria-invalid','true'); field.setAttribute('aria-describedby','contactResult');
      field.focus();
    }
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (sending) return;
    const f = Object.fromEntries(new FormData(form));
    const cv = f.type === 'cv', speaking = f.type === 'speaking';
    if (!['general','cv','speaking'].includes(f.type)) return fail('Please choose a valid enquiry type.', 'type');
    const required = cv ? ['name','organisation','email','cvtype','reason'] : ['name','email','subject','message'];
    const missing = required.find(k => !String(f[k] || '').trim());
    if (missing) return fail('Please complete all required fields.', missing);
    const tooLong = Object.entries({name:120,organisation:180,email:254,subject:180,message:3000,reason:3000}).find(([k,max]) => String(f[k] || '').length > max);
    if (tooLong) return fail('Please shorten the highlighted field.', tooLong[0]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(f.email).trim())) return fail('Please enter a valid email address.', 'email');
    if (cv && !['Academic CV','Industry CV','Either / unsure'].includes(f.cvtype)) return fail('Please select a CV type.', 'cvtype');
    clearError();
    const subject = cv ? 'CV request — '+f.cvtype : (speaking ? 'Speaking engagement — ' : '')+f.subject.trim().replace(/[\r\n]+/g, ' ');
    const message = cv
      ? `Name: ${f.name.trim()}\nOrganisation: ${f.organisation.trim()}\nEmail: ${f.email.trim()}\nCV type: ${f.cvtype}\n\nReason for requesting the CV:\n${f.reason.trim()}`
      : `Name: ${f.name.trim()}\nEmail: ${f.email.trim()}\n\n${f.message.trim()}`;
    const mailto = 'mailto:' + profile.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(message);
    out.innerHTML = `<div class="callout"><strong>Your enquiry is ready to review.</strong><p class="small submission-state">Nothing has been sent.</p><p class="small" style="white-space:pre-wrap;overflow-wrap:anywhere">${esc('Subject: '+subject+'\n\n'+message)}</p><div class="actions">${formEndpoint ? '<button type="button" class="btn primary send-enquiry">Send enquiry</button>' : ''}<a class="btn${formEndpoint?'':' primary'}" href="${esc(mailto)}">Open email draft</a><button type="button" class="btn copy-email">Copy email</button></div><p class="small" id="deliveryStatus" role="status" tabindex="-1"></p></div>`;
    out.querySelector('.copy-email').onclick = function () {
      const button = this, txt = 'To: '+profile.email+'\nSubject: '+subject+'\n\n'+message;
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(txt).then(() => button.textContent = 'Copied').catch(() => copyFallback(txt, button));
      else copyFallback(txt, button);
    };
    const send = out.querySelector('.send-enquiry');
    if (!send) return;
    send.onclick = async () => {
      if (sending) return;
      const status = out.querySelector('#deliveryStatus');
      const submissionState = out.querySelector('.submission-state');
      if (String(f._gotcha || '').trim()) { status.textContent = 'Please contact me directly by email.'; return; }
      sending = true; submit.disabled = send.disabled = true;
      const fields = [...form.querySelectorAll('input, textarea, select')].filter(el=>!el.disabled);
      fields.forEach(el => el.disabled = true);
      submissionState.textContent = 'Submitting your enquiry…';
      status.textContent = 'Sending…';
      const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 15000);
      try {
        // Only the fields shown in the review are submitted. CVs are never
        // attached or publicly downloadable. 'email' and 'subject' are
        // Formspree special fields used for reply-to and notification subject.
        const payload = {name:f.name.trim(),email:f.email.trim(),type:f.type,subject,message,_gotcha:String(f._gotcha || '')};
        if (cv) { payload.organisation=f.organisation.trim(); payload.cvtype=f.cvtype; }
        const response = await fetch(formEndpoint, {
          method:'POST',
          headers:{'Accept':'application/json','Content-Type':'application/json'},
          body:JSON.stringify(payload),
          credentials:'omit',
          // Needed if the owner enables Formspree's domain restriction.
          referrerPolicy:'strict-origin-when-cross-origin',
          redirect:'error',
          signal:controller.signal
        });
        const outcome = await formspreeOutcome(response);
        if (!outcome.ok) { status.textContent = outcome.message; return; }
        status.textContent = 'Your enquiry has been submitted successfully.';
        send.remove(); form.reset(); type.value = isCV?'cv':'general';
        // The form is cleared only after the provider accepts the request.
      } catch {
        status.textContent = 'Delivery could not be confirmed. Please use the email draft or try again. If the request timed out, it may have been submitted.';
        send.disabled = false;
      } finally {
        clearTimeout(timeout);
        sending = false;
        submit.disabled = false;
        fields.forEach(el=>el.disabled=false);
        if (!send.isConnected) {
          toggle();
          out.innerHTML = enquiryReceipt();
          out.focus();
        } else {
          // Leave the review and email fallback available after any failure.
          // Never automatically resubmit: a timeout may follow acceptance.
          send.disabled = false;
          submissionState.textContent = 'Submission not confirmed.';
          status.focus();
        }
      }
    };
  });
}
