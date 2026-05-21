(() => {
    "use strict";
  
  // Korean Hangul syllables and jamo
  const KOREAN_SEQ_REGEX = /([\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]+)/g;
  const KOREAN_TEST_REGEX = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7AF]/;
  const BLUR_CLASS = "ko-blur-ext";
  
    function shouldSkipTextNode(textNode) {
      if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return true;
      const parent = textNode.parentElement;
      if (!parent) return true;
      if (parent.closest(`.${BLUR_CLASS}`)) return true;
      return false;
    }
  
    function blurTextNode(textNode) {
      if (shouldSkipTextNode(textNode)) return;
      const text = textNode.nodeValue;
    if (!text || !KOREAN_TEST_REGEX.test(text)) return;
  
      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
    KOREAN_SEQ_REGEX.lastIndex = 0;
  
      let match;
    while ((match = KOREAN_SEQ_REGEX.exec(text)) !== null) {
        const start = match.index;
        const end = start + match[0].length;
  
        if (start > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, start)));
        }
  
        const span = document.createElement("span");
        span.className = BLUR_CLASS;
        span.textContent = match[0];
        fragment.appendChild(span);
  
        lastIndex = end;
      }
  
      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }
  
      textNode.replaceWith(fragment);
    }
  
    function processRoot(root) {
      if (!root) return;
  
      if (root.nodeType === Node.TEXT_NODE) {
        blurTextNode(root);
        return;
      }
  
      const walker = document.createTreeWalker(
        root,
        NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (shouldSkipTextNode(node)) return NodeFilter.FILTER_REJECT;
          if (!node.nodeValue || !KOREAN_TEST_REGEX.test(node.nodeValue)) {
              return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
          }
        }
      );
  
      const toProcess = [];
      let current;
      while ((current = walker.nextNode())) {
        toProcess.push(current);
      }
  
      for (const textNode of toProcess) {
        blurTextNode(textNode);
      }
    }
  
    function startObserver() {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === "characterData") {
            processRoot(mutation.target);
            continue;
          }
  
          if (mutation.type === "childList") {
            for (const node of mutation.addedNodes) {
              processRoot(node);
            }
          }
        }
      });
  
      observer.observe(document.documentElement || document.body, {
        childList: true,
        subtree: true,
        characterData: true
      });
    }
  
    // Initial pass
    processRoot(document.body || document.documentElement);
    // Keep blurring dynamically added content
    startObserver();
  })();