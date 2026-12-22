import { useEffect, useRef, useState } from "react";

const navigationItems = [
  { id: "discover", label: "Discover", icon: "discover", requiresAuth: false },
  { id: "chat", label: "Messages", icon: "chat", requiresAuth: true },
  {
    id: "collabspaces",
    label: "Collabspaces",
    icon: "collabspaces",
    requiresAuth: true,
  },
  { id: "profile", label: "Profile", icon: "profile", requiresAuth: true },
  {
    id: "notifications",
    label: "Notifications",
    icon: "notifications",
    requiresAuth: true,
    mobileHidden: true,
  },
];

function NavigationIcon({ name }) {
  const commonProps = {
    className: "size-[21px] shrink-0",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
  };

  if (name === "discover") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2 5.2-2.4Z" />
      </svg>
    );
  }
  if (name === "chat") {
    return (
      <svg {...commonProps}>
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-2.5 2v-6A7.5 7.5 0 1 1 20 11.5Z" />
        <path d="M8 11h8M8 14h5" />
      </svg>
    );
  }
  if (name === "collabspaces") {
    return (
      <svg {...commonProps}>
        <rect x="3.5" y="4" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="4" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === "profile") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 20a7 7 0 0 1 14 0" />
      </svg>
    );
  }
  return (
    <svg {...commonProps}>
      <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
    </svg>
  );
}

function AppSidebar({
  user,
  activePage,
  onNavigate,
  onAuthRequired,
  onSignOut,
  onOpenOpportunityComposer,
}) {
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const accountMenuButtonRef = useRef(null);

  useEffect(() => {
    if (!isAccountMenuOpen) return undefined;

    const closeOnOutsidePointer = (event) => {
      if (!accountMenuRef.current?.contains(event.target))
        setIsAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setIsAccountMenuOpen(false);
        accountMenuButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isAccountMenuOpen]);

  return (
    <aside
      className="app-sidebar sticky top-0 flex h-dvh flex-col items-stretch bg-page px-[12px] py-6 max-[1024px]:items-center max-[1024px]:px-2 max-[760px]:static max-[760px]:grid max-[760px]:h-0 max-[760px]:w-full max-[760px]:min-w-0 max-[760px]:grid-cols-[minmax(0,1fr)] max-[760px]:items-center max-[760px]:gap-0 max-[760px]:border-b-0 max-[760px]:p-0 max-[760px]:has-[.app-account-menu]:p-0 max-[420px]:px-0"
      aria-label="Main navigation"
    >
      <a
        className="app-wordmark mb-[38px] ml-1 mt-0.5 text-xl font-semibold tracking-normal text-ink no-underline max-[1024px]:hidden"
        href="/discover"
        onClick={(event) => {
          event.preventDefault();
          onNavigate("discover");
        }}
      >
        Ethio<span className="text-[#68D996]">Dev</span>
      </a>
      <nav className="app-nav grid w-full gap-[7px] min-[761px]:max-[1024px]:w-14 max-[760px]:fixed max-[760px]:inset-x-0 max-[760px]:bottom-0 max-[760px]:z-[30] max-[760px]:flex max-[760px]:w-full max-[760px]:min-w-0 max-[760px]:justify-stretch max-[760px]:gap-1 max-[760px]:border-t max-[760px]:border-[#303a3e] max-[760px]:bg-[rgb(16_22_25_/_96%)] max-[760px]:px-2 max-[760px]:pb-[calc(8px+env(safe-area-inset-bottom))] max-[760px]:pt-2 max-[760px]:backdrop-blur-xl">
        {navigationItems.map((item) => {
          const isLocked = item.requiresAuth && !user;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              className={`app-nav-link relative flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-0 bg-transparent px-[8px] text-left font-semibold text-[#c0cece] outline-none transition-colors hover:bg-selected hover:text-navigation-active focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 max-[1024px]:justify-center max-[1024px]:gap-0 max-[1024px]:px-0 max-[760px]:min-w-0 max-[760px]:flex-1 max-[760px]:flex-col max-[760px]:justify-center max-[760px]:gap-0.5 max-[760px]:px-0 max-[760px]:py-1 max-[760px]:text-xs max-[420px]:min-h-12${isActive ? " is-active bg-selected text-navigation-active" : ""}${isLocked ? " cursor-pointer text-[#aebabb] hover:bg-selected hover:text-navigation-active" : ""}${item.mobileHidden ? " max-[760px]:hidden" : ""}`}
              type="button"
              onClick={() => {
                if (isLocked) {
                  onAuthRequired(item.id);
                  return;
                }
                onNavigate(item.id);
              }}
              aria-current={isActive ? "page" : undefined}
              aria-label={isLocked ? `${item.label}, sign in required` : item.label}
              title={isLocked ? `${item.label} — sign in required` : item.label}
            >
              <NavigationIcon name={item.icon} />
              <span className="min-[761px]:max-[1024px]:sr-only max-[760px]:whitespace-nowrap max-[760px]:text-xs">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
      {user && (
        <div className="hidden min-[761px]:block">
          <button
            className="app-sidebar-post-button mx-0 mt-6 flex min-h-11 w-fit cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-button px-3 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover min-[761px]:max-[1024px]:size-10 min-[761px]:max-[1024px]:min-h-10 min-[761px]:max-[1024px]:p-0"
            type="button"
            onClick={onOpenOpportunityComposer}
            aria-label="Post opportunity"
            title="Post opportunity"
          >
            <svg className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="min-[761px]:max-[1024px]:sr-only">Post opportunity</span>
          </button>
        </div>
      )}
      {user && (
        <div
          className="app-account-menu relative mt-auto w-full border-t border-[#252d31] pt-3 max-[1024px]:w-14 max-[760px]:hidden"
          ref={accountMenuRef}
        >
          <button
            className="app-sidebar-user flex min-h-12 w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-transparent px-2 py-1 text-left text-sm font-semibold text-ink hover:bg-[#171f23] focus-visible:outline-2 focus-visible:outline-focus max-[1024px]:size-11 max-[1024px]:min-h-11 max-[1024px]:justify-center max-[1024px]:px-0"
            type="button"
            aria-label={`Account menu for ${user.name}`}
            aria-expanded={isAccountMenuOpen}
            aria-controls="sidebar-account-actions"
            title="Account options"
            ref={accountMenuButtonRef}
            onClick={() => setIsAccountMenuOpen((open) => !open)}
          >
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#28634f] bg-[#1c5937] font-semibold text-[#55d188]" aria-hidden="true">
                {user.name?.trim()?.charAt(0)?.toUpperCase() || "U"}
              </span>
              <span className="app-account-identity grid min-w-0 gap-[3px] overflow-hidden text-ellipsis whitespace-nowrap max-[1024px]:sr-only">
                {user.name}
                <span className="text-xs font-normal text-muted">
                  @{user.username}
                </span>
              </span>
          </button>
          {isAccountMenuOpen && (
            <div
              id="sidebar-account-actions"
              className="absolute bottom-[calc(100%+8px)] left-0 z-20 grid w-48 gap-1 rounded-xl border border-[#303a3e] bg-[#171f23] p-1.5 shadow-[0_14px_32px_rgb(0_0_0_/_32%)] max-[1024px]:bottom-0 max-[1024px]:left-[calc(100%+8px)]"
            >
              <button
                className="min-h-11 w-full cursor-pointer rounded-lg border-0 bg-transparent px-3 text-left text-sm font-medium text-ink hover:bg-[#222d31] focus-visible:outline-2 focus-visible:outline-focus"
                type="button"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  onNavigate("settings:account");
                }}
              >
                Settings
              </button>
              <button
                className="min-h-11 w-full cursor-pointer rounded-lg border-0 bg-transparent px-3 text-left text-sm font-medium text-[#df9292] hover:bg-[#3a2024] hover:text-[#ffc1c1] focus-visible:outline-2 focus-visible:outline-focus"
                type="button"
                onClick={() => {
                  setIsAccountMenuOpen(false);
                  onSignOut();
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

export { AppSidebar };
