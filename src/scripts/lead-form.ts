import { buildMailto, validateLead, type LeadInput } from '../lib/lead';

const TIMEOUT_MS = 12000; // R-F2: covers the site service's 10 s retry budget (crm-lead-intake)

export function initLeadForms(root: ParentNode = document): void {
  root.querySelectorAll<HTMLFormElement>('form[data-lead-form]').forEach((form) => {
    const openedAt = Date.now();
    const status = form.querySelector<HTMLElement>('.status')!;
    const fallback = form.querySelector<HTMLElement>('.fallback')!;
    const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const d = form.dataset;

    form.addEventListener('input', (ev) => (ev.target as Element).removeAttribute('aria-invalid'));

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const input: LeadInput = {
        name: String(fd.get('name') ?? ''),
        email: String(fd.get('email') ?? ''),
        phone: String(fd.get('phone') ?? ''),
        companyName: String(fd.get('companyName') ?? ''),
        message: String(fd.get('message') ?? ''),
      };
      const problem = validateLead(input);
      if (problem) {
        status.dataset.state = 'error';
        status.textContent = problem === 'email' ? d.msgEmail! : d.msgRequired!;
        // mark the fields that need attention and go to the first one
        const wrong = (problem === 'email' ? ['email'] : ['name', 'email'])
          .map((n) => form.querySelector<HTMLInputElement>(`[name="${n}"]`)!)
          .filter((el) => problem === 'email' || !el.value.trim());
        wrong.forEach((el) => el.setAttribute('aria-invalid', 'true'));
        wrong[0]?.focus();
        return;
      }
      button.disabled = true; // edge case: no double send
      status.dataset.state = '';
      status.textContent = d.msgSending!;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      try {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...input,
            website: String(fd.get('website') ?? ''),
            openMs: Date.now() - openedAt,
            lang: d.lang,
          }),
          signal: ctrl.signal,
        });
        form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
        if (res.status === 400 || res.status === 413) {
          const j = (await res.json().catch(() => ({}))) as { error?: { fields?: { field: string }[] } };
          const fields = j.error?.fields ?? [];
          fields.forEach((f) =>
            form.querySelector(`[name="${f.field}"]`)?.setAttribute('aria-invalid', 'true'),
          );
          status.dataset.state = 'error';
          status.textContent =
            res.status === 413 || fields.some((f) => f.field === 'message')
              ? d.msgToolong!
              : fields.length === 1 && fields[0].field === 'email'
                ? d.msgEmail!
                : d.msgCheck!;
          button.disabled = false;
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        status.dataset.state = 'ok';
        status.textContent = d.msgThanks!;
        form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((el) => {
          el.disabled = true;
        });
      } catch {
        status.dataset.state = 'error';
        status.textContent = d.msgFailed!;
        const mailto = fallback.querySelector<HTMLAnchorElement>('[data-mailto]')!;
        mailto.href = buildMailto(d.email!, d.kind === 'quote' ? 'quote' : 'freelancer', input);
        fallback.hidden = false;
        button.disabled = false;
      } finally {
        clearTimeout(timer);
      }
    });
  });
}
