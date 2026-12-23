import { initializeBackgroundAnimation } from './background';
import { initializeTheme } from '../../../shared/theme';
import { storageAllowed, CONSENT_KEY } from '../lib/storage';
import { type ColorScheme } from '../lib/appearance';
initializeTheme(() => persistAppearance());
initializeBackgroundAnimation(document.body.dataset.quietBackground === 'true');
const dialog = document.querySelector<HTMLDialogElement>('#privacy-dialog')!;
document.querySelector('#privacy-open')?.addEventListener('click', () => dialog.showModal());
document.querySelector('#clear-storage')?.addEventListener('click', e => {
  try {
    localStorage.removeItem(CONSENT_KEY);
    remember.checked = false;
    localStorage.removeItem(APPEARANCE_KEY);
    document.querySelector('#privacy-status')!.textContent = (e.currentTarget as HTMLElement).dataset.message!;
    document.dispatchEvent(new Event('preferences-cleared'));
  } catch {
    document.querySelector('#privacy-status')!.textContent = (e.currentTarget as HTMLElement).dataset.error!;
  }
});

// Native details + radios retain keyboard and screen-reader support.
const paletteDropdown = document.querySelector<HTMLDetailsElement>('#palette-dropdown')!;
const paletteTrigger = paletteDropdown.querySelector('summary')!;
const paletteInputs = paletteDropdown.querySelectorAll<HTMLInputElement>('[name=colorScheme]');
function syncPalette() {
  const selected = document.documentElement.dataset.palette || 'green';
  paletteInputs.forEach(input => { input.checked = input.value === selected; });
}
syncPalette();
paletteInputs.forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    const color = input.value as ColorScheme;
    document.documentElement.dataset.palette = color;
    syncPalette();
    document.dispatchEvent(new CustomEvent('palette-change', { detail: color }));
    persistAppearance();
  });
});
document.addEventListener('click', event => {
  if (!paletteDropdown.contains(event.target as Node)) paletteDropdown.open = false;
});
paletteDropdown.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    paletteDropdown.open = false;
    paletteTrigger.focus();
    event.preventDefault();
  }
  if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
    paletteDropdown.open = false;
    paletteTrigger.focus();
    event.preventDefault();
  }
});
paletteDropdown.addEventListener('focusout', event => {
  // A pointer press on non-focusable menu space has relatedTarget=null.
  // Keep the panel mounted so the following click cannot hit a link below it.
  if (event.relatedTarget instanceof Node && !paletteDropdown.contains(event.relatedTarget)) {
    paletteDropdown.open = false;
  }
});

const languageLinks = [...document.querySelectorAll<HTMLAnchorElement>('.language-menu a')];
function syncLanguageLinks() { languageLinks.forEach(link => {
  const target = new URL(link.href);
  target.search = location.search;
  target.hash = document.getElementById(location.hash.slice(1)) ? location.hash : '';
  link.href = target.href;
}); }
syncLanguageLinks();
window.addEventListener('hashchange',syncLanguageLinks);
document.addEventListener('catalogue-change',syncLanguageLinks);
document.querySelector('#preferences-close')?.addEventListener('click', () => {
  paletteDropdown.open = false;
  paletteTrigger.focus();
});

const APPEARANCE_KEY = 'jacktools.company.appearance.v1';
function persistAppearance(language?: string) {
  if (!storageAllowed()) return;
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify({
      language: language || document.documentElement.lang,
      themeMode: document.documentElement.dataset.themeMode || 'auto',
      dark: document.documentElement.dataset.theme === 'dark',
      colorScheme: document.documentElement.dataset.palette || 'green',
      style: document.documentElement.dataset.style || 'technical',
      fontSize: Number(document.documentElement.dataset.fontSize || 0),
    }));
  } catch {
    const status = document.querySelector('#settings-status') || document.querySelector('#privacy-status');
    if (status) status.textContent = document.querySelector<HTMLElement>('#clear-storage')?.dataset.error || '';
  }
}
languageLinks.forEach(link => link.addEventListener('click', () => persistAppearance(link.lang)));
const styleInputs = paletteDropdown.querySelectorAll<HTMLInputElement>('[name=visualStyle]');
styleInputs.forEach(input => {
  input.checked = input.value === document.documentElement.dataset.style;
  input.addEventListener('change', () => {
    if (!input.checked) return;
    document.documentElement.dataset.style = input.value;
    persistAppearance();
  });
});

const fontSize = document.querySelector<HTMLInputElement>('#font-size')!;
const fontSizeValue = document.querySelector<HTMLOutputElement>('#font-size-value')!;
function syncFontSize() {
  const level = Number(document.documentElement.dataset.fontSize || 0);
  fontSize.value = String(level);
  const label = (100 + level * 10) + ' %';
  fontSizeValue.value = label;
  fontSize.setAttribute('aria-valuetext', label);
}
syncFontSize();
fontSize.addEventListener('input', () => {
  document.documentElement.dataset.fontSize = fontSize.value;
  syncFontSize();
  persistAppearance();
});

const remember = document.querySelector<HTMLInputElement>('#remember-preferences')!;
remember.checked = storageAllowed();
remember.addEventListener('change', () => {
  try {
    if (remember.checked) {
      localStorage.setItem(CONSENT_KEY, 'yes');
      persistAppearance();
      document.dispatchEvent(new Event('storage-enabled'));
    } else {
      localStorage.removeItem(CONSENT_KEY);
        localStorage.removeItem(APPEARANCE_KEY);
      document.dispatchEvent(new Event('preferences-cleared'));
    }
  } catch {
    remember.checked = storageAllowed();
    document.querySelector('#storage-status')!.textContent = document.querySelector<HTMLElement>('#clear-storage')!.dataset.error!;
  }
});

// Keep section anchors and preferences clear of the sticky masthead.
const masthead = document.querySelector<HTMLElement>('.site-header');
const sectionLinks = [...document.querySelectorAll<HTMLAnchorElement>('.header-nav a[href*="#"]')];
const sections = sectionLinks.map(link => ({link, section:document.getElementById(new URL(link.href).hash.slice(1))}));
function syncSectionNavigation() {
  const boundary = (masthead?.getBoundingClientRect().height || 0) + 40;
  const availableSections = sections.filter(item => item.section && !item.section.hidden);
  let current = availableSections.filter(item => {
    const box = (item.section!.closest('[data-home-catalogue]') || item.section!).getBoundingClientRect();
    return box.top <= boundary && box.bottom > boundary;
  }).at(-1);
  // On tall desktop viewports the final section cannot reach the masthead.
  // At the document bottom, select it when it is actually visible instead.
  const last = availableSections.at(-1);
  const atBottom = window.scrollY > 0
    && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom && last && last.section!.getBoundingClientRect().top < window.innerHeight
    && last.section!.getBoundingClientRect().bottom > boundary) {
    current = last;
  }
  // The hero now reflects the active catalogue even above its card list.
  const activeCatalogue=document.getElementById('company-spotlight')?.dataset.catalogue;
  current ??= availableSections.find(item=>item.section?.id===activeCatalogue);
  sections.filter(item=>item.section).forEach(({link}) => {
    if (current?.link === link) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
if (masthead) {
  const measureMasthead = () => {
    document.documentElement.style.setProperty('--masthead-height', `${masthead.getBoundingClientRect().height}px`);
    syncSectionNavigation();
  };
  new ResizeObserver(measureMasthead).observe(masthead);
  measureMasthead();
}
let navigationFrame = 0;
window.addEventListener('scroll', () => {
  if (navigationFrame) return;
  navigationFrame = requestAnimationFrame(() => { navigationFrame = 0; syncSectionNavigation(); });
}, {passive:true});

window.addEventListener('resize', syncSectionNavigation);

document.addEventListener('catalogue-change',syncSectionNavigation);
