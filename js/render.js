(function () {
  'use strict';

  const TX = window.TX = window.TX || {};
  const U = TX.util;
  const R = TX.render = {};

  const DEFAULT_LOGO = '<img class="deck-logo deck-logo-default" src="assets/logo-mark.svg" alt="">';

  R.defaultLogo = DEFAULT_LOGO;

  function esc(value) {
    return U.escapeHtml(value);
  }

  function attr(value) {
    return U.escapeAttr(value);
  }

  function assetMap(project) {
    return new Map((project.assets || []).map((asset) => [asset.id, asset]));
  }

  function logoMarkup(meta) {
    if (meta.logo && U.isImageData(meta.logo)) {
      return `<img class="deck-logo" src="${attr(meta.logo)}" alt="">`;
    }
    return DEFAULT_LOGO;
  }

  function pageProblem(project, page) {
    if (!page || !page.problemId) return null;
    return TX.model.problemById(project, page.problemId);
  }

  function headerMarkup(project, page) {
    const meta = project.meta;
    const activeIndex = page && page.problemId ? TX.model.problemIndex(project, page.problemId) : -1;
    const problemCount = (project.problems || []).length;
    const density = problemCount > 22 ? ' dense' : (problemCount > 14 ? ' many' : '');
    const dots = meta.showDots !== false
      ? `<div class="deck-dots${density}"${canvasAttrs(page, 'dots')} aria-hidden="true">${(project.problems || []).map((problem, index) => {
        const state = index < activeIndex ? 'done' : (index === activeIndex ? 'active' : '');
        return `<span class="deck-dot${state ? ` ${state}` : ''}" title="${attr(problem.code)}"></span>`;
      }).join('')}</div>`
      : `<div class="deck-dots deck-dots-empty"${canvasAttrs(page, 'dots')} aria-hidden="true"></div>`;
    return `<header class="deck-header"${canvasAttrs(page, 'header')}>
      <div class="deck-brand"${canvasAttrs(page, 'logo')}>${logoMarkup(meta)}</div>
      ${dots}
      <div class="deck-conference"${canvasAttrs(page, 'conference', 'meta.conference', true)}>${esc(meta.conference || 'Contest Tutorials')}</div>
    </header>`;
  }

  function footerMarkup(project, page, pageNo) {
    const meta = project.meta;
    return `<footer class="deck-footer">
      <span class="deck-organizer"${canvasAttrs(page, 'organizer', 'meta.organizer', true)}>${esc(meta.organizer || '')}</span>
      ${meta.footerNote ? `<span class="deck-footer-note"${canvasAttrs(page, 'footerNote', 'meta.footerNote', true)}>${esc(meta.footerNote)}</span>` : ''}
      <span class="deck-page"${canvasAttrs(page, 'pageNumber')}>${pageNo}</span>
    </footer>`;
  }

  function kickerMarkup(text, problem, sequence, page = null, bind = '') {
    const label = String(text ?? '').trim();
    return `<div class="kicker-row">
      <span class="kicker${label ? '' : ' kicker-empty'}"${canvasAttrs(page, 'kicker', bind, Boolean(bind))}>${label ? esc(label) : ''}</span>
      <span class="kicker-right"${canvasAttrs(page, 'kickerRight')}>${problem ? `<span class="problem-ref">${esc(problem.code)} · ${esc(problem.name)}</span>` : ''}${sequence ? `<span class="problem-seq">${sequence}</span>` : ''}</span>
    </div>`;
  }

  function titleMarkup(title, page = null, key = 'title', bind = '') {
    return `<div class="title-row"${canvasAttrs(page, key, bind, Boolean(bind))}><h1 class="slide-title">${esc(title || '')}</h1></div>`;
  }

  function canvasAttrs(page, key, bind = '', editable = false) {
    if (!page || !key) return '';
    const position = page.positions && page.positions[key];
    const x = Number(position && position.x) || 0;
    const y = Number(position && position.y) || 0;
    const bindAttr = bind ? ` data-canvas-bind="${attr(bind)}"` : '';
    const editAttr = editable ? ' contenteditable="true" spellcheck="false"' : '';
    return ` data-canvas-element="${attr(key)}"${bindAttr}${editAttr} style="--drag-x:${U.clamp(x, -30, 30)};--drag-y:${U.clamp(y, -30, 30)}"`;
  }

  function prose(source, project, className = '', page = null, key = '', bind = '') {
    const html = String(source || '').trim() ? TX.markdown.render(source, project) : '';
    return `<div class="prose ${className}"${canvasAttrs(page, key, bind)}>${html}</div>`;
  }

  function emptyCopy(text) {
    return `<p class="empty-copy">${esc(text)}</p>`;
  }

  function statValue(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    if (/^\d[\d,]*$/.test(text)) return `<span class="stat-value c-red">${esc(text)}</span>`;
    return `<span class="stat-value c-red">${esc(text)}</span>`;
  }

  function difficultyClass(value) {
    const text = String(value || '').toLowerCase();
    if (/^(basic|easy|入门|简单)/.test(text)) return 'c-green';
    if (/^(medium|mid|中等)/.test(text)) return 'c-amber';
    if (/^(hard|difficult|困难)/.test(text)) return 'c-red';
    return 'c-blue';
  }

  function asideMarkup(project, problem, preview, page = null) {
    if (!problem) return '';
    const lines = [];
    if (problem.ideaBy.trim()) lines.push(`<p class="aside-line"${canvasAttrs(page, 'ideaBy', 'problem.ideaBy')}>Idea by <strong>${esc(problem.ideaBy)}</strong></p>`);
    if (problem.preparedBy.trim()) lines.push(`<p class="aside-line"${canvasAttrs(page, 'preparedBy', 'problem.preparedBy')}>Prepared by <strong>${esc(problem.preparedBy)}</strong></p>`);
    if (lines.length) lines.push('<div class="aside-gap"></div>');

    const stats = [];
    if (problem.attempted.trim()) stats.push(`<p class="stat-line"${canvasAttrs(page, 'attempted', 'problem.attempted')}>${statValue(problem.attempted)} Teams <span class="c-blue">Attempted</span></p>`);
    if (problem.solved.trim()) stats.push(`<p class="stat-line"${canvasAttrs(page, 'solved', 'problem.solved')}>${statValue(problem.solved)} Teams <span class="c-green">Solved</span></p>`);
    if (problem.firstBlood.trim()) stats.push(`<p class="stat-line"${canvasAttrs(page, 'firstBlood', 'problem.firstBlood')}>First Blood: <span class="c-red">${esc(problem.firstBlood)}</span></p>`);
    if (problem.difficulty.trim()) stats.push(`<p class="stat-line"${canvasAttrs(page, 'difficulty', 'problem.difficulty')}>Expected Difficulty: <span class="${difficultyClass(problem.difficulty)}">${esc(problem.difficulty)}</span></p>`);
    if (problem.judgeSolution.trim()) stats.push(`<p class="stat-line"${canvasAttrs(page, 'judgeSolution', 'problem.judgeSolution')}>Judge Solution: <span class="aside-strong">${esc(problem.judgeSolution)}</span></p>`);

    if (stats.length) lines.push(`<div class="stat-list">${stats.join('')}</div>`);
    if (problem.tags.trim()) lines.push(`<p class="aside-tags"${canvasAttrs(page, 'tags', 'problem.tags')}>${esc(problem.tags)}</p>`);
    if (!lines.length && preview) lines.push(`<p class="aside-placeholder"${canvasAttrs(page, 'asidePlaceholder')}>比赛数据 / 出题人信息会显示在这里。</p>`);
    return `<aside class="problem-aside"${canvasAttrs(page, 'aside')}>${lines.join('')}</aside>`;
  }

  function coverMarkup(project, page, pageNo, preview) {
    const meta = project.meta;
    const title = String(meta.title || '').trim();
    const subtitle = String(meta.subtitle || '').trim();
    const authors = String(meta.authors || '').trim();
    return `<article class="slide-page cover-page" style="--accent:${attr(meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="cover-body">
        <div class="cover-kicker"${canvasAttrs(page, 'coverKicker', 'meta.coverKicker', true)}>${esc(meta.coverKicker || 'CONTEST TUTORIALS')}</div>
        <h1 class="cover-title"${canvasAttrs(page, 'coverTitle', 'meta.title', true)}>${title ? esc(title) : (preview ? '竞赛题解' : '')}</h1>
        ${subtitle ? `<p class="cover-subtitle"${canvasAttrs(page, 'coverSubtitle', 'meta.subtitle', true)}>${esc(subtitle)}</p>` : ''}
        ${authors ? `<div class="cover-authors"${canvasAttrs(page, 'coverAuthors', 'meta.authors', true)}>${esc(authors)}</div>` : (preview ? `<div class="cover-authors empty-copy"${canvasAttrs(page, 'coverAuthors', 'meta.authors', true)}>作者 / 题解团队</div>` : '')}
        <div class="cover-rule" aria-hidden="true"><i></i><i></i><i></i></div>
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  function agendaMarkup(project, page, pageNo, preview) {
    const items = (project.problems || []).map((problem, index) => {
      const pages = TX.model.pagesOfProblem(project, problem.id);
      const solutions = pages.filter((item) => item.type === 'solution').length;
      const meta = [problem.difficulty, problem.tags, `${Math.max(1, solutions)} 页题解`].filter(Boolean).join(' · ');
      return `<div class="agenda-item"${canvasAttrs(page, `agenda-${index}`)}>
        <span class="agenda-code"${canvasAttrs(page, `agenda-${index}-code`)} style="--item-index:${index}">${esc(problem.code)}</span>
        <div class="agenda-copy"${canvasAttrs(page, `agenda-${index}-copy`)}><h3${canvasAttrs(page, `agenda-${index}-name`, 'problem.name', true)}>${esc(problem.name)}</h3><p${canvasAttrs(page, `agenda-${index}-meta`)}>${esc(meta)}</p></div>
      </div>`;
    }).join('');
    const problemCount = (project.problems || []).length;
    const columns = problemCount > 12 ? ' cols-4' : (problemCount > 8 ? ' cols-3' : '');
    return `<article class="slide-page agenda-page" style="--accent:${attr(project.meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="slide-body">
        ${kickerMarkup(page.kicker || 'CONTEST OVERVIEW', null, 0, page, 'page.kicker')}
        ${titleMarkup(page.title || '题目一览', page, 'title', 'page.title')}
        ${String(page.intro || '').trim() ? `<div class="agenda-intro"${canvasAttrs(page, 'intro', 'page.intro')}>${TX.markdown.render(page.intro, project)}</div>` : (preview ? `<p class="empty-copy"${canvasAttrs(page, 'intro', 'page.intro')}>可以在这里写一段题解集说明。</p>` : '')}
        <div class="agenda-grid${columns}">${items || (preview ? '<p class="empty-copy">还没有题目。</p>' : '')}</div>
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  function thanksMarkup(project, page, pageNo, preview) {
    const groups = TX.model.THANKS_GROUPS.map((group, index) => {
      const value = String((page.thanks || {})[group.key] || '').trim();
      const content = value
        ? TX.markdown.render(value, project)
        : (preview ? '<p class="empty-copy">填写名单或感谢语</p>' : '<p class="thanks-blank">—</p>');
      return `<section class="thanks-item${group.key === 'special' ? ' thanks-special' : ''}"${canvasAttrs(page, `thanks-${group.key}`, `page.thanks.${group.key}`)}>
        <div class="thanks-head"><span class="thanks-no"${canvasAttrs(page, `thanks-${group.key}-number`)}>0${index + 1}</span><h3${canvasAttrs(page, `thanks-${group.key}-label`)}>${esc(group.label)}</h3><span class="thanks-en"${canvasAttrs(page, `thanks-${group.key}-en`)}>${esc(group.en)}</span></div>
        <div class="prose thanks-copy">${content}</div>
      </section>`;
    }).join('');
    const intro = String(page.intro || '').trim()
      ? TX.markdown.render(page.intro, project)
      : (preview ? '<p class="empty-copy">写一句总起，感谢所有让比赛发生的人。</p>' : '');
    const outro = String(page.outro || '').trim()
      ? TX.markdown.render(page.outro, project)
      : '';
    return `<article class="slide-page thanks-page" style="--accent:${attr(project.meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="slide-body thanks-body">
        ${kickerMarkup(page.kicker || '', null, 0, page, 'page.kicker')}
        ${titleMarkup(page.title || '致谢', page, 'title', 'page.title')}
        <div class="prose thanks-intro"${canvasAttrs(page, 'intro', 'page.intro')}>${intro}</div>
        ${String(page.thanksNote || '').trim() ? `<div class="thanks-order-note"${canvasAttrs(page, 'thanksNote', 'page.thanksNote', true)}><i></i>${esc(page.thanksNote)}</div>` : ''}
        <div class="thanks-grid">${groups}</div>
        ${outro ? `<div class="prose thanks-outro"${canvasAttrs(page, 'outro', 'page.outro')}>${outro}</div>` : ''}
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  function closingMarkup(project, page, pageNo, preview) {
    const body = String(page.body || '').trim()
      ? TX.markdown.render(page.body, project)
      : (preview ? '<p class="empty-copy">写一点赛后想说的话：可以是对失利的安慰，也可以是对下一程的祝愿。</p>' : '');
    const signoff = String(page.signoff || '').trim();
    return `<article class="slide-page closing-page" style="--accent:${attr(project.meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="slide-body closing-body">
        ${kickerMarkup(page.kicker || '', null, 0, page, 'page.kicker')}
        ${titleMarkup(page.title || '写在最后', page, 'title', 'page.title')}
        <div class="prose closing-copy"${canvasAttrs(page, 'body', 'page.body')}>${body}</div>
        ${signoff ? `<div class="closing-signoff"${canvasAttrs(page, 'signoff', 'page.signoff', true)}>${esc(signoff)}</div>` : ''}
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  function problemMarkup(project, page, pageNo, preview) {
    const problem = pageProblem(project, page);
    if (!problem) return coverMarkup(project, page, pageNo, preview);
    const statement = String(problem.statement || '').trim()
      ? TX.markdown.render(problem.statement, project)
      : (preview ? emptyCopy('在编辑器中写下题面摘要、输入输出或关键转化。') : '');
    const constraints = String(problem.constraints || '').trim()
      ? `<div class="constraint-block"${canvasAttrs(page, 'constraints', 'problem.constraints')}><div class="constraint-label">Constraints</div>${TX.markdown.render(problem.constraints, project)}</div>`
      : (preview ? `<div class="constraint-block placeholder-block"${canvasAttrs(page, 'constraints', 'problem.constraints')}><div class="constraint-label">Constraints</div><p>补充数据范围与关键限制。</p></div>` : '');
    return `<article class="slide-page problem-page" style="--accent:${attr(project.meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="slide-body problem-body">
        ${kickerMarkup('PROBLEM', null, 0, page)}
        ${titleMarkup(problem.name, page, 'title', 'problem.name')}
        <div class="problem-layout">
          <div class="problem-main">
            <div class="prose problem-statement"${canvasAttrs(page, 'left', 'problem.statement')}>${statement}</div>
            ${constraints}
          </div>
          ${asideMarkup(project, problem, preview, page)}
        </div>
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  function figureMarkup(project, page, className = '') {
    const map = assetMap(project);
    const asset = page.imageId ? map.get(page.imageId) : null;
    if (!asset) return '';
    const caption = String(page.imageCaption || '').trim();
    const width = U.clamp(Number(page.imageWidth) || 100, 25, 100);
    const height = U.clamp(Number(page.imageHeight) || 100, 20, 200);
    const naturalWidth = Number(asset.width) || 0;
    const naturalHeight = Number(asset.height) || 0;
    const aspect = naturalWidth > 0 && naturalHeight > 0 ? `;aspect-ratio:${(naturalWidth / naturalHeight) / (height / 100)}` : '';
    const stretch = height === 100 ? '' : ';max-height:none;object-fit:fill';
    return `<figure class="${className}"${canvasAttrs(page, 'image', 'page.imageId')}><img src="${attr(asset.data)}" data-hero-image="1" style="width:${width}%${aspect}${stretch}" alt="${attr(caption || asset.name || '题解插图')}">${caption ? `<figcaption${canvasAttrs(page, 'imageCaption', 'page.imageCaption', true)}>${esc(caption)}</figcaption>` : ''}</figure>`;
  }

  function solutionMarkup(project, page, pageNo, preview) {
    const problem = pageProblem(project, page);
    const layout = page.layout || 'split';
    const left = String(page.left || '').trim();
    const right = String(page.right || '').trim();
    const hasFigure = Boolean(page.imageId);
    let body = '';
    if (layout === 'visual') {
      const figure = hasFigure ? figureMarkup(project, page, 'hero-figure') : (preview ? `<div class="figure-placeholder"${canvasAttrs(page, 'image', 'page.imageId')}>在右侧放一张算法示意图、流程图或关键截图</div>` : '');
      body = `<div class="solution-layout visual-layout">
        ${prose(page.left, project, 'solution-copy', page, 'left', 'page.left')}
        <div class="figure-pane">${figure}</div>
      </div>`;
    } else if (layout === 'figure') {
      const figure = hasFigure ? figureMarkup(project, page, 'hero-figure full-figure') : (preview ? `<div class="figure-placeholder full-placeholder"${canvasAttrs(page, 'image', 'page.imageId')}>本页会以整页图片为主</div>` : '');
      body = `<div class="solution-layout figure-layout"><div class="figure-pane full-pane">${figure}</div></div>`;
    } else if (layout === 'single') {
      body = `<div class="solution-layout single-layout">${prose(page.left, project, 'solution-copy', page, 'left', 'page.left')}</div>`;
    } else {
      body = `<div class="solution-layout split-layout">
        ${prose(page.left, project, 'solution-copy', page, 'left', 'page.left')}
        ${prose(page.right, project, 'solution-copy solution-copy-right', page, 'right', 'page.right')}
      </div>`;
    }
    const emptyHint = preview && !left && !right && !hasFigure && layout !== 'figure'
      ? '<p class="empty-copy layout-hint">在左侧编辑器写这一页的讲解；支持 Markdown 与 TeX 公式。</p>'
      : '';
    return `<article class="slide-page solution-page layout-${attr(layout)}" style="--accent:${attr(project.meta.accent)}">
      ${headerMarkup(project, page)}
      <div class="slide-body solution-body">
        ${kickerMarkup(page.kicker || (page.type === 'solution' ? 'SOLUTION' : 'NOTE'), problem, TX.model.problemSequence(project, page), page, 'page.kicker')}
        <div class="solution-heading">${titleMarkup(problem ? problem.name : (page.title || '说明'), page, 'title', problem ? 'problem.name' : 'page.title')}${problem && page.title ? `<span class="section-title"${canvasAttrs(page, 'sectionTitle', 'page.title', true)}>${esc(page.title)}</span>` : ''}</div>
        <div class="solution-content">${body}${emptyHint}</div>
        ${String(page.complexity || '').trim() ? `<div class="slide-complexity"${canvasAttrs(page, 'complexity', 'page.complexity')}><span>COMPLEXITY</span>${TX.markdown.render(page.complexity, project)}</div>` : ''}
      </div>
      ${footerMarkup(project, page, pageNo)}
    </article>`;
  }

  R.pageMarkup = (project, page, pageNo, options = {}) => {
    const preview = Boolean(options.preview);
    if (page.type === 'cover') return coverMarkup(project, page, pageNo, preview);
    if (page.type === 'agenda') return agendaMarkup(project, page, pageNo, preview);
    if (page.type === 'thanks') return thanksMarkup(project, page, pageNo, preview);
    if (page.type === 'closing') return closingMarkup(project, page, pageNo, preview);
    if (page.type === 'problem') return problemMarkup(project, page, pageNo, preview);
    return solutionMarkup(project, page, pageNo, preview);
  };

  R.hydrate = (root, project) => {
    if (!root) return;
    root.querySelectorAll('.prose, .agenda-intro, .slide-complexity, .constraint-block, .thanks-intro, .thanks-copy, .thanks-outro, .closing-copy').forEach((element) => {
      // Markdown content was already rendered to HTML; only finish assets and math.
      TX.markdown.hydrate(element, project);
    });
  };

  R.renderPage = (project, page, pageNo, options = {}) => {
    const html = R.pageMarkup(project, page, pageNo, options);
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    const element = template.content.firstElementChild;
    R.hydrate(element, project);
    return element;
  };

  R.renderDeck = (project) => {
    const pages = project.pages || [];
    const html = pages.map((page, index) => `<div class="print-slide">${R.pageMarkup(project, page, index + 1, { preview: false })}</div>`).join('');
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    template.content.querySelectorAll('.print-slide').forEach((slide) => R.hydrate(slide, project));
    return template.content;
  };

  R.waitForImages = async (root) => {
    if (!root) return;
    const images = Array.from(root.querySelectorAll('img'));
    await Promise.all(images.map((image) => {
      if (image.complete && image.naturalWidth > 0) return Promise.resolve();
      if (image.complete) return Promise.resolve();
      return new Promise((resolve) => {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
        window.setTimeout(resolve, 3500);
      });
    }));
  };

  R.preparePrint = async (project, element) => {
    if (!element) return;
    element.innerHTML = '';
    element.appendChild(R.renderDeck(project));
    await R.waitForImages(element);
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch (_) { /* ignore */ }
    }
    await U.doubleFrame();
  };
})();
