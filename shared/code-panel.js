(function () {
  'use strict';

  const KEYWORDS = new Set([
    'def', 'for', 'in', 'while', 'if', 'elif', 'else', 'return',
    'and', 'or', 'not', 'break', 'continue', 'None', 'True', 'False', 'pass'
  ]);

  const BUILTINS = new Set(['len', 'range', 'max', 'min', 'int', 'list', 'enumerate']);

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function highlightPythonLine(rawLine) {
    // Split trailing comment outside strings (simple, safe for algorithm snippets)
    let codePart = rawLine;
    let commentPart = '';
    const hashIdx = rawLine.indexOf('#');
    if (hashIdx !== -1) {
      codePart = rawLine.slice(0, hashIdx);
      commentPart = rawLine.slice(hashIdx);
    }

    const escapedCode = escapeHtml(codePart);
    // Single-pass tokenizer so HTML tags never collide with replacements
    const tokenRe = /('[^']*'|"[^"]*")|\b([A-Za-z_][A-Za-z0-9_]*)\b|\b(\d+)\b/g;
    const highlightedCode = escapedCode.replace(tokenRe, function (match, strTok, identTok, numTok) {
      if (strTok) return '<span class="dsa-py-str">' + strTok + '</span>';
      if (numTok) return '<span class="dsa-py-num">' + numTok + '</span>';
      if (identTok) {
        if (KEYWORDS.has(identTok)) return '<span class="dsa-py-kw">' + identTok + '</span>';
        if (BUILTINS.has(identTok)) return '<span class="dsa-py-fn">' + identTok + '</span>';
      }
      return match;
    });

    const highlightedComment = commentPart
      ? '<span class="dsa-py-com">' + escapeHtml(commentPart) + '</span>'
      : '';

    return highlightedCode + highlightedComment;
  }

  const ICON_COPY =
    '<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
    '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>' +
    '</svg>';

  const ICON_CHECK =
    '<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">' +
    '<path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>' +
    '</svg>';

  function create(mountEl) {
    if (!mountEl) return null;

    let rawLines = [];
    let activeLineEl = null;

    mountEl.innerHTML =
      '<div class="dsa-code-shell">' +
      '  <div class="dsa-code-head">' +
      '    <div class="dsa-code-head-left">' +
      '      <span class="dsa-code-lang">Python</span>' +
      '      <span class="dsa-code-title" data-role="title"></span>' +
      '    </div>' +
      '    <button type="button" class="dsa-code-copy" data-role="copy" aria-label="Sao chép mã Python">' +
      ICON_COPY +
      '      <span>Sao chép</span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="dsa-var-watch" data-role="vars" aria-live="polite">' +
      '    <span class="dsa-var-empty">Biến trực tiếp sẽ cập nhật khi chạy từng bước.</span>' +
      '  </div>' +
      '  <div class="dsa-code-body" data-role="scroll">' +
      '    <ol class="dsa-code-lines" data-role="lines"></ol>' +
      '  </div>' +
      '</div>';

    const titleEl = mountEl.querySelector('[data-role="title"]');
    const copyBtn = mountEl.querySelector('[data-role="copy"]');
    const varsEl = mountEl.querySelector('[data-role="vars"]');
    const scrollEl = mountEl.querySelector('[data-role="scroll"]');
    const linesEl = mountEl.querySelector('[data-role="lines"]');

    let copyResetTimer = null;
    copyBtn.addEventListener('click', function () {
      const text = rawLines.join('\n');
      if (!text) return;
      const done = function () {
        copyBtn.innerHTML = ICON_CHECK + '<span>Đã chép</span>';
        copyBtn.classList.add('is-copied');
        clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(function () {
          copyBtn.innerHTML = ICON_COPY + '<span>Sao chép</span>';
          copyBtn.classList.remove('is-copied');
        }, 1600);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(done);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (_) {}
        document.body.removeChild(ta);
        done();
      }
    });

    function setCode(title, lines) {
      rawLines = Array.isArray(lines) ? lines : [];
      titleEl.textContent = title || 'algorithm.py';
      activeLineEl = null;

      linesEl.innerHTML = rawLines
        .map(function (line, idx) {
          const lineNo = idx + 1;
          return (
            '<li class="dsa-code-line" data-line="' + lineNo + '">' +
            '  <span class="dsa-code-ln" aria-hidden="true">' + lineNo + '</span>' +
            '  <code class="dsa-code-src">' + (highlightPythonLine(line) || ' ') + '</code>' +
            '</li>'
          );
        })
        .join('');
    }

    function update(state) {
      const s = state || {};

      // 1. Active line highlight
      if (activeLineEl) {
        activeLineEl.classList.remove(
          'is-active',
          'tone-default',
          'tone-compare',
          'tone-swap',
          'tone-done',
          'tone-pivot'
        );
        activeLineEl = null;
      }

      if (typeof s.line === 'number' && s.line >= 1) {
        const target = linesEl.querySelector('[data-line="' + s.line + '"]');
        if (target) {
          const tone = s.tone || 'default';
          target.classList.add('is-active', 'tone-' + tone);
          activeLineEl = target;

          // Keep active line visible inside internal scroll box only (no outer page scroll)
          const elTop = target.offsetTop;
          const elBottom = elTop + target.offsetHeight;
          const viewTop = scrollEl.scrollTop;
          const viewBottom = viewTop + scrollEl.clientHeight;
          if (elTop < viewTop + 12) {
            scrollEl.scrollTop = Math.max(0, elTop - 16);
          } else if (elBottom > viewBottom - 12) {
            scrollEl.scrollTop = elBottom - scrollEl.clientHeight + 16;
          }
        }
      }

      // 2. Variable Watch chips
      const vars = s.vars;
      const entries = vars
        ? (Array.isArray(vars) ? vars : Object.keys(vars).map(function (k) { return [k, vars[k]]; }))
        : [];

      if (!entries.length) {
        varsEl.innerHTML = '<span class="dsa-var-empty">Biến trực tiếp sẽ cập nhật khi chạy từng bước.</span>';
      } else {
        varsEl.innerHTML = entries
          .map(function (pair) {
            return (
              '<span class="dsa-var-chip">' +
              '<span class="dsa-var-k">' + escapeHtml(pair[0]) + '</span>' +
              '<span class="dsa-var-eq">=</span>' +
              '<span class="dsa-var-v">' + escapeHtml(pair[1]) + '</span>' +
              '</span>'
            );
          })
          .join('');
      }
    }

    return { setCode: setCode, update: update };
  }

  window.DSACodePanel = { create: create };
})();
