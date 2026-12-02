const drawerActionClass =
  "grid min-h-16 place-items-center content-center gap-1 rounded-xl border border-border bg-transparent text-sm font-medium text-ink transition-colors duration-150 hover:bg-message focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-wait disabled:opacity-60";

export function Drawer({
  id,
  open,
  label,
  className = "",
  closeLabel = "Close drawer",
  headerContent = null,
  onClose,
  children,
}) {
  return (
    <aside
      id={id}
      className={`${open ? "flex" : "hidden"} h-full min-w-0 shrink-0 flex-col overflow-x-hidden overflow-y-auto border-l border-border bg-surface ${className}`}
      aria-label={label}
    >
      <header
        className={`flex min-h-14 shrink-0 items-center gap-3 px-4 py-3 ${headerContent ? "justify-between" : "justify-end"}`}
      >
        {headerContent}
        <button
          className="grid size-9 place-items-center rounded-full border-0 bg-transparent text-muted transition-colors duration-150 hover:bg-message hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        </button>
      </header>
      {children}
    </aside>
  );
}

export function DrawerAvatar({
  name,
  size = "size-16",
  textSize = "text-xl",
  className = "",
}) {
  return (
    <span
      className={`grid ${size} shrink-0 place-items-center rounded-full bg-[#24322f] ${textSize} font-semibold text-[#68D996] ${className}`.trim()}
      aria-hidden="true"
    >
      {name?.slice(0, 1).toUpperCase() ?? "?"}
    </span>
  );
}

export function DrawerAction({
  as = "button",
  wide = false,
  icon,
  className = "",
  children,
  ...props
}) {
  const Component = as;
  return (
    <Component
      className={`${drawerActionClass} ${wide ? "col-span-2" : ""} ${className}`.trim()}
      {...props}
    >
      {icon}
      {children}
    </Component>
  );
}
