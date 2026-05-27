import React, { useCallback, useEffect, useRef, useState } from 'react';

const SOURCE_ATTRIBUTE = 'data-source-loc';
const CARD_WIDTH = 360;
const CARD_MAX_HEIGHT = 420;
const GAP = 12;

function findSourceElement(startElement) {
  let element = startElement;

  while (element && element !== document.documentElement) {
    if (element.hasAttribute?.(SOURCE_ATTRIBUTE)) {
      return element;
    }

    element = element.parentElement;
  }

  return null;
}

function parseSourceData(element) {
  try {
    return JSON.parse(element.getAttribute(SOURCE_ATTRIBUTE));
  } catch {
    return null;
  }
}

function getCardPosition(clickX, clickY) {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(CARD_WIDTH, viewportWidth - GAP * 2);
  const height = Math.min(CARD_MAX_HEIGHT, viewportHeight - GAP * 2);

  let left = clickX + GAP;
  let top = clickY + GAP;

  if (left + width > viewportWidth - GAP) {
    left = clickX - width - GAP;
  }

  if (top + height > viewportHeight - GAP) {
    top = clickY - height - GAP;
  }

  return {
    left: Math.max(GAP, left),
    top: Math.max(GAP, top),
    width
  };
}

function getDisplayName(source) {
  return source?.componentName ? `${source.componentName} 组件` : '未知组件';
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 2147483646,
    background: 'transparent'
  },
  card: {
    position: 'fixed',
    zIndex: 2147483647,
    maxHeight: CARD_MAX_HEIGHT,
    overflow: 'auto',
    borderRadius: 10,
    background: '#ffffff',
    boxShadow: '0 16px 48px rgba(15, 23, 42, 0.18), 0 4px 14px rgba(15, 23, 42, 0.12)',
    border: '1px solid rgba(148, 163, 184, 0.35)',
    color: '#0f172a',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '14px 14px 10px'
  },
  title: {
    minWidth: 0,
    margin: 0,
    fontSize: 15,
    lineHeight: '20px',
    fontWeight: 700,
    overflowWrap: 'anywhere'
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 6
  },
  iconButton: {
    width: 30,
    height: 30,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid #e2e8f0',
    borderRadius: 8,
    background: '#ffffff',
    color: '#334155',
    cursor: 'pointer',
    fontSize: 15,
    lineHeight: 1
  },
  body: {
    padding: '0 14px 14px'
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '88px minmax(0, 1fr)',
    gap: 10,
    marginTop: 8,
    fontSize: 13,
    lineHeight: '18px'
  },
  label: {
    color: '#64748b'
  },
  value: {
    minWidth: 0,
    overflowWrap: 'anywhere',
    color: '#0f172a'
  },
  code: {
    margin: '12px 0 0',
    padding: 12,
    maxHeight: 170,
    overflow: 'auto',
    borderRadius: 8,
    background: '#f8fafc',
    color: '#0f172a',
    border: '1px solid #e2e8f0',
    fontSize: 12,
    lineHeight: '18px',
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    whiteSpace: 'pre'
  }
};

export function SourceLocator() {
  const [popup, setPopup] = useState(null);
  const [copied, setCopied] = useState(false);
  const highlightedElementRef = useRef(null);
  const previousOutlineRef = useRef('');

  const clearHighlight = useCallback(() => {
    const element = highlightedElementRef.current;

    if (element) {
      element.style.outline = previousOutlineRef.current;
      element.style.outlineOffset = '';
    }

    highlightedElementRef.current = null;
    previousOutlineRef.current = '';
  }, []);

  const closePopup = useCallback(() => {
    clearHighlight();
    setPopup(null);
    setCopied(false);
  }, [clearHighlight]);

  const highlightElement = useCallback(
    (element) => {
      clearHighlight();
      previousOutlineRef.current = element.style.outline;
      highlightedElementRef.current = element;
      element.style.outline = '2px solid #2563eb';
      element.style.outlineOffset = '2px';
    },
    [clearHighlight]
  );

  useEffect(() => {
    function handleClick(event) {
      if (!event.altKey) {
        return;
      }

      const sourceElement = findSourceElement(event.target);
      const source = sourceElement ? parseSourceData(sourceElement) : null;

      if (!sourceElement || !source) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      highlightElement(sourceElement);

      setPopup({
        source,
        position: getCardPosition(event.clientX, event.clientY)
      });
      setCopied(false);
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        closePopup();
      }
    }

    document.addEventListener('click', handleClick, true);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('keydown', handleKeyDown);
      clearHighlight();
    };
  }, [clearHighlight, closePopup, highlightElement]);

  const copyPath = useCallback(async () => {
    if (!popup?.source?.filePath) {
      return;
    }

    await navigator.clipboard.writeText(popup.source.filePath);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  }, [popup]);

  if (!popup) {
    return null;
  }

  const { source, position } = popup;

  return (
    <>
      <div style={styles.overlay} onClick={closePopup} />
      <section
        role="dialog"
        aria-label="React source location"
        style={{ ...styles.card, ...position }}
        onClick={(event) => event.stopPropagation()}
      >
        <div style={styles.header}>
          <h2 style={styles.title}>{source.fileName || '未知文件'}</h2>
          <div style={styles.actions}>
            <button
              type="button"
              aria-label="复制完整文件路径"
              title="复制完整文件路径"
              style={styles.iconButton}
              onClick={copyPath}
            >
              {copied ? '✅' : '⧉'}
            </button>
            <button
              type="button"
              aria-label="关闭"
              title="关闭"
              style={styles.iconButton}
              onClick={closePopup}
            >
              ×
            </button>
          </div>
        </div>
        <div style={styles.body}>
          <div style={styles.row}>
            <span style={styles.label}>文件路径</span>
            <span style={styles.value}>{source.filePath || '未知路径'}</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>代码位置</span>
            <span style={styles.value}>第 {source.line || '?'} 行</span>
          </div>
          <div style={styles.row}>
            <span style={styles.label}>组件名称</span>
            <span style={styles.value}>{getDisplayName(source)}</span>
          </div>
          <pre style={styles.code}>{source.codePreview || '暂无代码预览'}</pre>
        </div>
      </section>
    </>
  );
}

