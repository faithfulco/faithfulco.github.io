/* Production URL mapping. Links are real HTML paths; fragment URLs identify
   sections only. The existing hash preview keeps its own URL helpers. */
const routeHref = route => {
  if (route === 'home') return '/';
  if (route.startsWith('project/')) return '/projects/' + route.slice(8) + '/';
  if (route.startsWith('article/')) return '/blog/' + route.slice(8) + '/';
  if (route === 'research/publications') return '/research/#pubSearch';
  if (route === 'teaching/supervision') return '/teaching/#research-supervision';
  if (/^(experience|news)\/[a-z0-9-]+$/.test(route)) {
    const [page,id] = route.split('/'); return '/' + page + '/#' + page + '-' + id;
  }
  return /^[a-z0-9/-]+$/.test(route) ? '/' + route + '/' : '/';
};
function currentRoute() { return document.documentElement.dataset.route || 'home'; }
function privacyPage() {
  return head('Privacy', 'How this personal website handles information.', {route:'privacy'})
    + section('Contact enquiries', '<div class="prose"><p>Use the contact page to enquire about professional opportunities, research collaborations, speaking engagements or a CV. Do not include sensitive personal information, credentials, payment details or confidential employer information.</p><p>' +
    (formEndpoint ? 'When you explicitly submit the form, Formspree processes your name, email and enquiry details on my behalf to deliver your message. See the <a href="https://formspree.io/legal/privacy-policy/" target="_blank" rel="noopener noreferrer">Formspree privacy policy</a>. You may instead contact me by email.' : 'The website prepares your message locally and does not submit it to a server. If you open an email draft, your email provider handles the message when you choose to send it.') +
    '</p><p>Enquiry information is used to respond to you and follow up on your request. Contact me directly to request correction or deletion of information related to your enquiry.</p></div>')
    + section('Website storage and external services', '<div class="prose"><p>Your selected colour theme is stored in your browser. No advertising or visitor analytics are enabled. GitHub Pages hosts this website and may process technical request information. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub privacy statement</a>.</p><p>The TEDx video player is loaded only when you choose to play it; YouTube may then process technical information. External links lead to services with their own privacy policies.</p><p>For privacy questions, <a href="mailto:' + esc(profile.email) + '">contact me by email</a>.</p></div>');
}
