import { MAX_WIDTH, MIN_WIDTH, SMALL_WIDTH } from "../lib/useSidebar.js";

const KEY_STEP = 16;

// The right edge of the sidebar. Drag it, double-click it to reset, or use the arrow keys.
export function SidebarHandle({ sidebar, isDragging, setIsDragging }) {
  const { width, isSmall, resize, reset, toggle } = sidebar;

  function handleKeyDown(event) {
    if (event.key === "ArrowLeft") resize(width - KEY_STEP < MIN_WIDTH ? 0 : width - KEY_STEP);
    else if (event.key === "ArrowRight" && isSmall) toggle();
    else if (event.key === "ArrowRight") resize(width + KEY_STEP);
    else if (event.key === "Enter") toggle();
    else return;
    event.preventDefault();
  }

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuemin={SMALL_WIDTH}
      aria-valuemax={MAX_WIDTH}
      aria-valuenow={width}
      tabIndex={0}
      title="Drag to resize. Double-click to reset."
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        setIsDragging(true);
      }}
      onPointerMove={(event) => isDragging && resize(event.clientX)}
      onLostPointerCapture={() => setIsDragging(false)}
      onDoubleClick={reset}
      onKeyDown={handleKeyDown}
      className="group absolute inset-y-0 -right-1.5 z-10 w-3 cursor-col-resize touch-none max-md:hidden"
    >
      <span
        className={`absolute inset-y-0 left-1 w-0.75 transition-colors group-hover:bg-sage ${isDragging ? "bg-sage" : ""}`}
      />
    </div>
  );
}
