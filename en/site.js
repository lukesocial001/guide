const videoLessons = document.querySelectorAll('.lesson-video');

for (const lesson of videoLessons) {
  const trigger = lesson.querySelector('button');

  trigger.addEventListener('click', () => {
    lesson.querySelector('.video-error')?.remove();
    const player = document.createElement('video');
    player.controls = true;
    player.playsInline = true;
    player.preload = 'none';
    player.poster = trigger.querySelector('img').src;
    player.src = lesson.dataset.video;
    player.setAttribute('aria-label', lesson.dataset.title);

    player.addEventListener('play', () => {
      for (const otherPlayer of document.querySelectorAll('.lesson-video video')) {
        if (otherPlayer !== player) otherPlayer.pause();
      }
    });

    player.addEventListener('error', () => {
      player.replaceWith(trigger);
      const error = document.createElement('p');
      error.className = 'video-error';
      const link = document.createElement('a');
      link.href = lesson.dataset.video;
      link.textContent = 'Open the MP4';
      error.append('The video could not play here. ', link);
      lesson.append(error);
      trigger.focus({ preventScroll: true });
    }, { once: true });

    trigger.replaceWith(player);
    player.focus({ preventScroll: true });
    player.play().catch(() => {
      // If inline autoplay is restricted, the native play button remains available.
    });
  });
}

const screenshotTrigger = document.querySelector('.screenshot-trigger');
const screenshotDialog = document.querySelector('#screenshot-dialog');
const screenshot = screenshotTrigger.querySelector('img');
const largeScreenshot = screenshotDialog.querySelector('img');

screenshotTrigger.addEventListener('click', () => {
  if (typeof screenshotDialog.showModal !== 'function') {
    window.location.assign(screenshotDialog.querySelector('.dialog-actions a').href);
    return;
  }
  largeScreenshot.src = screenshot.src;
  screenshotDialog.showModal();
});

screenshotDialog.addEventListener('click', event => {
  if (event.target === screenshotDialog) screenshotDialog.close();
});

screenshotDialog.addEventListener('close', () => screenshotTrigger.focus({ preventScroll: true }));

const chapterNav = document.querySelector('.chapter-nav');
const tabList = chapterNav.querySelector('[role="tablist"]');
const chapterTabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
const chapters = chapterTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const stackedTabs = window.matchMedia('(min-width: 831px)');

function selectChapter(chapter) {
  chapterTabs.forEach((tab, index) => {
    const panel = chapters[index];
    const selected = panel === chapter;
    if (!selected && !panel.hidden) {
      for (const video of panel.querySelectorAll('video')) video.pause();
    }
    panel.hidden = !selected;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
}

function fragmentTarget(hash) {
  return document.getElementById(hash.slice(1));
}

function selectFromAddress() {
  const target = fragmentTarget(window.location.hash);
  const chapter = target?.closest('.chapter');
  selectChapter(chapter || chapters[0]);
  if (chapter) target.scrollIntoView({ block: 'start' });
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const target = fragmentTarget(link.hash);
  if (link.hash === '#page-title') {
    event.preventDefault();
    window.scrollTo(0, 0);
    return;
  }

  const chapter = target?.closest('.chapter');
  if (!chapter) return;

  event.preventDefault();
  if (link.hash !== window.location.hash) history.pushState(null, '', link.hash);
  selectChapter(chapter);

  const headingTop = chapter.querySelector('h2').getBoundingClientRect().top;
  const topInset = stackedTabs.matches ? 0 : chapterNav.getBoundingClientRect().bottom;
  if (link.getAttribute('role') !== 'tab' || headingTop < topInset || headingTop >= window.innerHeight) {
    target.scrollIntoView({ block: 'start' });
  }
});

tabList.addEventListener('keydown', event => {
  const index = chapterTabs.indexOf(event.target);
  if (index < 0) return;

  let next;
  switch (event.key) {
    case 'Home': next = 0; break;
    case 'End': next = chapterTabs.length - 1; break;
    case 'ArrowUp':
      if (!stackedTabs.matches) return;
    // A stacked tab list supports up and down as well as left and right.
    case 'ArrowLeft': next = (index + chapterTabs.length - 1) % chapterTabs.length; break;
    case 'ArrowDown':
      if (!stackedTabs.matches) return;
    case 'ArrowRight': next = (index + 1) % chapterTabs.length; break;
    case ' ':
      event.preventDefault();
      event.target.click();
      return;
    default: return;
  }

  event.preventDefault();
  chapterTabs[next].focus();
});

function updateTabOrientation() {
  tabList.setAttribute('aria-orientation', stackedTabs.matches ? 'vertical' : 'horizontal');
}

stackedTabs.addEventListener('change', updateTabOrientation);
window.addEventListener('hashchange', selectFromAddress);
updateTabOrientation();
selectFromAddress();
