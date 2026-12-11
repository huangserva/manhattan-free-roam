// The interface's language. Chinese where the browser is set to Chinese, English everywhere else;
// ?lang=en or ?lang=zh in the address says so outright.
const asked = new URLSearchParams(location.search).get('lang');
export const EN = asked ? asked.toLowerCase().startsWith('en') : !(navigator.language || 'zh').toLowerCase().startsWith('zh');
// one of two wordings
export const L = (zh, en) => (EN ? en : zh);
// The page's own text: an element with data-en takes that wording (this module is the first that
// main.js imports, so it is done before anything looks an element up).
if (EN) {
  document.documentElement.lang = 'en';
  document.title = 'Manhattan Free Roam';
  for (const el of document.querySelectorAll('[data-en]')) el.innerHTML = el.dataset.en;
  for (const el of document.querySelectorAll('[data-en-placeholder]')) el.placeholder = el.dataset.enPlaceholder;
}
