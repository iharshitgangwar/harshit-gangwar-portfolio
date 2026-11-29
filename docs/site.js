const projectDialog = document.querySelector('#project-dialog');
const dialogContent = document.querySelector('#dialog-content');
const closeProject = projectDialog.querySelector('.dialog-close');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let projectLink;

if (typeof projectDialog.showModal === 'function') {
  document.querySelectorAll('[data-project]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const project = document.getElementById(link.hash.slice(1));
      dialogContent.replaceChildren(...Array.from(project.children, child => child.cloneNode(true)));
      dialogContent.querySelector('h3').id = 'dialog-title';
      projectLink = link;
      projectDialog.showModal();
      closeProject.focus();
      if (!reducedMotion.matches) {
        window.gsap?.fromTo(projectDialog, { opacity: 0, y: 14 }, {
          opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', clearProps: 'opacity,transform', overwrite: true,
        });
      }
    });
  });
  closeProject.addEventListener('click', () => projectDialog.close());
  projectDialog.addEventListener('click', event => {
    if (event.target === projectDialog) projectDialog.close();
  });
  projectDialog.addEventListener('close', () => projectLink?.focus());
}

const bookingTabs = document.querySelector('#booking-tabs');
const bookingStage = document.querySelector('#booking-stage');
const tabs = Array.from(bookingTabs.querySelectorAll('[role="tab"]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const stops = bookingStage.querySelectorAll('.demo-stop');
let activeStep = 0;

function selectStep(step) {
  if (step === activeStep) return;
  activeStep = step;
  tabs.forEach((tab, index) => {
    const selected = index === step;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[index].hidden = !selected;
    stops[index].classList.toggle('is-current', selected);
    stops[index].classList.toggle('is-complete', index < step);
  });
  bookingStage.style.setProperty('--booking-progress', step / (tabs.length - 1));
  if (!reducedMotion.matches) {
    window.gsap?.fromTo(panels[step].children, { opacity: 0, y: 7 }, {
      opacity: 1, y: 0, duration: 0.31, stagger: 0.045, ease: 'power2.out', clearProps: 'opacity,transform', overwrite: true,
    });
  }
}

tabs.forEach((tab, index) => tab.addEventListener('click', () => selectStep(index)));
bookingTabs.addEventListener('keydown', event => {
  const destinations = { ArrowLeft: activeStep - 1, ArrowRight: activeStep + 1, Home: 0, End: tabs.length - 1 };
  if (!Object.hasOwn(destinations, event.key)) return;
  event.preventDefault();
  const step = (destinations[event.key] + tabs.length) % tabs.length;
  selectStep(step);
  tabs[step].focus();
});
bookingTabs.hidden = false;

const copyEmail = document.querySelector('#copy-email');
const emailLink = document.querySelector('.email');
const copyStatus = document.querySelector('#copy-status');
if (navigator.clipboard?.writeText) {
  copyEmail.hidden = false;
  copyEmail.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(emailLink.textContent.trim());
      copyStatus.textContent = 'Email address copied.';
    } catch {
      copyStatus.textContent = 'Select the email address to copy it manually.';
    }
  });
}

if (window.gsap && window.ScrollTrigger) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add('(prefers-reduced-motion: no-preference)', () => {
    gsap.from('.hero-item', { opacity: 0, y: 20, duration: 0.78, stagger: 0.1, ease: 'power3.out' });
    gsap.utils.toArray('[data-reveal]').forEach(element => {
      gsap.from(element, {
        y: 22,
        opacity: 0.55,
        duration: 0.65,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 94%', once: true },
      });
    });
  });
}

const canvas = document.querySelector('#hero-canvas');
if (window.WebGL2RenderingContext) {
  import('./scene.js')
    .then(({ mountScene }) => mountScene(canvas))
    .catch(() => { /* CSS artwork remains visible when WebGL is unavailable. */ });
}
