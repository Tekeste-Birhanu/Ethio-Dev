import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDialogA11y } from "../hooks/useDialogA11y.js";

export function MobileSheetGrip({ className = "", ...props }) {
  return <button type="button" className={`mobile-sheet-grip ${className}`} {...props} />;
}

export function ActionSheet({ open, ...props }) {
  return open ? <OpenActionSheet {...props} /> : null;
}

function OpenActionSheet({ title, onClose, children }) {
  const sheetRef = useRef(null);
  const dragRef = useRef(null);
  const timerRef = useRef(null);
  const replayRef = useRef(false);
  const [visible, setVisible] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [offset, setOffset] = useState(0);

  useLayoutEffect(() => {
    let secondFrame;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => { if (timerRef.current === null) setVisible(true); });
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const requestClose = useCallback((action) => {
    if (timerRef.current !== null) return;
    setDragging(false);
    setVisible(false);
    const finish = () => {
      timerRef.current = null;
      if (action?.isConnected) {
        replayRef.current = true;
        action.click();
        replayRef.current = false;
      }
      onClose();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) finish();
    else timerRef.current = window.setTimeout(finish, 220);
  }, [onClose]);

  useDialogA11y(sheetRef, { open: true, onClose: () => requestClose() });

  function startDrag(event) {
    if (event.button !== 0 || timerRef.current !== null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { id: event.pointerId, y: event.clientY, time: performance.now(), offset: 0 };
    setDragging(true);
  }
  function moveDrag(event) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    drag.offset = Math.max(0, event.clientY - drag.y);
    setOffset(drag.offset);
  }
  function finishDrag(event) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    const velocity = drag.offset / Math.max(1, performance.now() - drag.time);
    if (drag.offset > 72 || (drag.offset > 36 && velocity > 0.65)) requestClose();
    else setOffset(0);
  }
  return createPortal(
    <div className="action-sheet-backdrop" data-visible={visible} onMouseDown={(event) => {
      if (event.target === event.currentTarget) requestClose();
    }}>
      <section ref={sheetRef} className="action-sheet mobile-sheet-surface" role="dialog" aria-modal="true" aria-label={title}
        data-visible={visible} data-dragging={dragging}
        style={{ "--sheet-offset": `${offset}px` }}>
        <MobileSheetGrip className="action-sheet-grip" tabIndex={-1} aria-hidden="true"
          onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={finishDrag}
          onPointerCancel={() => { dragRef.current = null; setDragging(false); setOffset(0); }}
          onClick={(event) => { if (event.detail === 0) requestClose(); }} />
        <div className="action-sheet-actions" onClickCapture={(event) => {
          const action = event.target.closest("button");
          if (!action || replayRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          requestClose(action);
        }}>{children}</div>
      </section>
    </div>, document.body,
  );
}
