import { createElement, useMemo, useRef, type ReactNode } from 'react';
const tags = new Set([
  'p',
  'strong',
  'em',
  'ol',
  'ul',
  'li',
  'h2',
  'h3',
  'pre',
  'code',
  'br',
  'blockquote',
]);
export function LessonText({ value }: { value: string }) {
  const nodes = useMemo(() => {
    function render(n: Node, i: number): ReactNode {
      if (n.nodeType === Node.TEXT_NODE) return n.textContent;
      if (!(n instanceof Element)) return null;
      const tag = n.tagName.toLowerCase();
      if (!tags.has(tag)) return n.textContent;
      return createElement(
        tag,
        { key: i },
        ...(tag === 'br' ? [] : Array.from(n.childNodes).map(render)),
      );
    }
    return Array.from(new DOMParser().parseFromString(value, 'text/html').body.childNodes).map(
      render,
    );
  }, [value]);
  return <div className="lesson-text">{nodes}</div>;
}
export function RichEditor({
  name,
  defaultValue,
  required,
}: {
  name: string;
  defaultValue?: string;
  required?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function wrap(tag: string) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    el.setRangeText(
      '<' + tag + '>' + el.value.slice(start, end) + '</' + tag + '>',
      start,
      end,
      'select',
    );
    el.focus();
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  return (
    <span className="stack">
      <span className="toolbar">
        {Object.entries({
          strong: 'Bold',
          em: 'Italic',
          h2: 'Heading',
          blockquote: 'Quote',
          code: 'Code',
        }).map(([tag, label]) => (
          <button key={tag} className="ghost" type="button" onClick={() => wrap(tag)}>
            {label}
          </button>
        ))}
      </span>
      <textarea name={name} ref={ref} required={required} defaultValue={defaultValue} />
    </span>
  );
}
