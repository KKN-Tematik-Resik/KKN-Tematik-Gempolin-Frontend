// Utilitas DOM translator ringan (ID <-> EN) tanpa membungkus node React
export type DomLang = "id" | "en";

export type TextTranslator = (raw: string) => string;

interface OriginalCache {
  text: WeakMap<Text, string>;
  placeholder: WeakMap<HTMLInputElement | HTMLTextAreaElement, string>;
  title: WeakMap<HTMLElement, string>;
}

export function createTranslatorCache(): OriginalCache {
  return {
    text: new WeakMap(),
    placeholder: new WeakMap(),
    title: new WeakMap(),
  };
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "CODE", "NOSCRIPT"]);

export function attachDomTranslator(
  root: HTMLElement,
  targetLang: DomLang,
  translateFn: TextTranslator,
  cache: OriginalCache = createTranslatorCache(),
): () => void {
  let isApplying = false;

  const apply = (lang: DomLang) => {
    isApplying = true;
    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode();
      while (node) {
        const textNode = node as Text;
        const parent = textNode.parentElement;
        if (
          parent &&
          !SKIP_TAGS.has(parent.tagName) &&
          !parent.closest("[data-no-translate='true']")
        ) {
          const current = textNode.nodeValue ?? "";
          if (lang === "en") {
            if (!cache.text.has(textNode)) {
              cache.text.set(textNode, current);
            }
            const baseText = cache.text.get(textNode) ?? current;
            const translated = translateFn(baseText);
            if (current !== translated) {
              textNode.nodeValue = translated;
            }
          } else {
            const original = cache.text.get(textNode);
            if (original !== undefined && current !== original) {
              textNode.nodeValue = original;
            }
          }
        }
        node = walker.nextNode();
      }

      const fields = root.querySelectorAll<
        HTMLInputElement | HTMLTextAreaElement
      >("input[placeholder], textarea[placeholder]");
      for (const field of fields) {
        if (field.closest("[data-no-translate='true']")) continue;
        if (lang === "en") {
          if (!cache.placeholder.has(field)) {
            cache.placeholder.set(field, field.placeholder);
          }
          const base = cache.placeholder.get(field) ?? field.placeholder;
          const translated = translateFn(base);
          if (field.placeholder !== translated) {
            field.placeholder = translated;
          }
        } else {
          const original = cache.placeholder.get(field);
          if (original !== undefined && field.placeholder !== original) {
            field.placeholder = original;
          }
        }
      }

      const titled = root.querySelectorAll<HTMLElement>("[title]");
      for (const el of titled) {
        if (el.closest("[data-no-translate='true']")) continue;
        if (lang === "en") {
          if (!cache.title.has(el)) {
            cache.title.set(el, el.title);
          }
          const base = cache.title.get(el) ?? el.title;
          const translated = translateFn(base);
          if (el.title !== translated) {
            el.title = translated;
          }
        } else {
          const original = cache.title.get(el);
          if (original !== undefined && el.title !== original) {
            el.title = original;
          }
        }
      }
    } finally {
      isApplying = false;
    }
  };

  apply(targetLang);

  if (targetLang !== "en") {
    return () => {
      apply("id");
    };
  }

  const observer = new MutationObserver((mutations) => {
    if (!isApplying) {
      for (const m of mutations) {
        if (m.type === "characterData" && m.target.nodeType === Node.TEXT_NODE) {
          const textNode = m.target as Text;
          cache.text.set(textNode, textNode.nodeValue ?? "");
        }
      }
      apply("en");
    }
  });

  observer.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  return () => {
    observer.disconnect();
    apply("id");
  };
}
