import { useEffect, useRef, useState } from "react";
import { Bell, Plus, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "../components/ui.jsx";

import { DeveloperCard } from "../components/profiles.jsx";
import { OpportunityCard } from "../components/opportunities.jsx";
import { experienceOptions, profileRoleOptions } from "../constants.js";

export default function DiscoverPage(props) {
  const {
    activeDiscoverFilterCount,
    areDiscoverFiltersOpen,
    collaborationRequestStatuses,
    debouncedDiscoverQuery,
    developersError,
    developersLoadedQuery,
    developersLoading,
    discoverFilters,
    discoverQuery,
    discoverTab,
    getDiscoverRequestKey,
    handleAppNavigation,
    handleClearDiscoverFilters,
    handleDeleteOpportunity,
    handleDiscoverFilterChange,
    handleEditOpportunity,
    handleOpportunityStatusChange,
    handleLoadMoreDevelopers,
    handleLoadMoreOpportunities,
    handleOpenOpportunityComposer,
    handleSaveOpportunity,
    isCheckingSession,
    onAuthRequired,
    onSignIn,
    onJoin,
    handleSendCollaborationRequest,
    handleShareOpportunity,
    handleToggleOpportunityComments,
    hasMoreDevelopers,
    hasMoreOpportunities,
    isLoadingMoreDevelopers,
    isLoadingMoreOpportunities,
    latestDiscoverQuery: latestDiscoverQueryRef,
    loadMoreDevelopersError,
    loadMoreOpportunitiesError,
    message,
    opportunitiesError,
    opportunitiesLoadedQuery,
    opportunitiesLoading,
    sendingCollaborationOpportunityId,
    savedOpportunities,
    setActiveCommentsOpportunity,
    setAreDiscoverFiltersOpen,
    setDevelopersError,
    setDevelopersLoading,
    setDevelopersRetry,
    setDiscoverQuery,
    setDiscoverTab,
    setHasMoreDevelopers,
    setHasMoreOpportunities,
    setIsLoadingMoreDevelopers,
    setIsLoadingMoreOpportunities,
    setLoadMoreDevelopersError,
    setLoadMoreOpportunitiesError,
    setNextDeveloperCursor,
    setNextOpportunityCursor,
    setOpportunitiesError,
    setOpportunitiesLoading,
    setOpportunitiesRetry,
    shareCopiedOpportunityId,
    sharedOpportunity,
    sharedOpportunityError,
    sharedOpportunityId,
    sharedOpportunityLoading,
    setSharedOpportunity,
    setSharedOpportunityError,
    setSharedOpportunityLoading,
    setSharedOpportunityRetry,
    user,
    visibleDevelopers,
    visibleOpportunities,
    writeDiscoverUrlState,
  } = props;

  const discoverSearchLabel =
    discoverTab === "developers" ? "Search developers" : "Search opportunities";

  function handleDiscoverQueryChange(event) {
    const value = event.target.value;
    const requestKey = getDiscoverRequestKey(
      value.trim().slice(0, 100),
      discoverFilters,
    );
    latestDiscoverQueryRef.current = requestKey;

    if (discoverTab === "opportunities") {
      setOpportunitiesLoading(requestKey !== opportunitiesLoadedQuery);
      setOpportunitiesError("");
      if (requestKey !== opportunitiesLoadedQuery) {
        setNextOpportunityCursor(null);
        setHasMoreOpportunities(false);
      }
      setIsLoadingMoreOpportunities(false);
      setLoadMoreOpportunitiesError("");
    } else {
      setDevelopersLoading(requestKey !== developersLoadedQuery);
      setDevelopersError("");
      if (requestKey !== developersLoadedQuery) {
        setNextDeveloperCursor(null);
        setHasMoreDevelopers(false);
        setIsLoadingMoreDevelopers(false);
        setLoadMoreDevelopersError("");
      }
    }

    setDiscoverQuery(value);
  }

  const onOpportunitySave = handleSaveOpportunity;
  const onOpportunityComments = user
    ? setActiveCommentsOpportunity
    : (opportunity) => {
        if (window.matchMedia("(max-width: 760px)").matches) {
          onAuthRequired("comment");
        } else {
          setActiveCommentsOpportunity(opportunity);
        }
      };

  const mobileHeaderRef = useRef(null);
  const mobileSearchInputRef = useRef(null);
  const mobileSearchButtonRef = useRef(null);
  const mobileSearchScrollY = useRef(0);
  const lastScrollY = useRef(0);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

  function openMobileSearch() {
    mobileSearchScrollY.current = window.scrollY;
    setIsMobileSearchOpen(true);
  }

  function closeMobileSearch() {
    setIsMobileSearchOpen(false);
    requestAnimationFrame(() => {
      mobileSearchButtonRef.current?.focus({ preventScroll: true });
      window.scrollTo({ top: mobileSearchScrollY.current, behavior: "auto" });
    });
  }

  useEffect(() => {
    if (!isMobileSearchOpen) return;
    mobileSearchInputRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: mobileSearchScrollY.current, behavior: "auto" });
  }, [isMobileSearchOpen]);

  useEffect(() => {
    const header = mobileHeaderRef.current;
    if (!header) return;
    function onScroll() {
      const y = window.scrollY;
      const scrollDelta = y - lastScrollY.current;
      if (y <= 8 || Math.abs(scrollDelta) >= 6) {
        header.style.transform =
          scrollDelta > 0 && y > 8
            ? "translateY(-100%)"
            : "translateY(0)";
        lastScrollY.current = y;
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function selectDiscoverTab(nextTab) {
    if (discoverTab === nextTab) return;

    latestDiscoverQueryRef.current = getDiscoverRequestKey(
      discoverQuery.trim(),
      discoverFilters,
    );

    if (nextTab === "opportunities") {
      handleDiscoverFilterChange("role", "");
      setOpportunitiesLoading(
        opportunitiesLoadedQuery !==
          getDiscoverRequestKey(debouncedDiscoverQuery, discoverFilters),
      );
      setIsLoadingMoreOpportunities(false);
      setLoadMoreOpportunitiesError("");
    } else {
      setDevelopersLoading(
        developersLoadedQuery !==
          getDiscoverRequestKey(debouncedDiscoverQuery, discoverFilters),
      );
    }

    setDiscoverTab(nextTab);
    writeDiscoverUrlState(nextTab, "pushState");
  }

  function handleDiscoverTabKeyDown(event) {
    const tabOrder = ["opportunities", "developers"];
    const currentIndex = tabOrder.indexOf(discoverTab);
    let nextIndex;

    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % tabOrder.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex + tabOrder.length - 1) % tabOrder.length;
    }
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = tabOrder.length - 1;
    else return;

    event.preventDefault();
    const nextTab = tabOrder[nextIndex];
    selectDiscoverTab(nextTab);
    event.currentTarget.parentElement
      ?.querySelector(`[data-discover-tab="${nextTab}"]`)
      ?.focus();
  }

  return (
    <section
      className={`discover-content mx-auto min-h-[100dvh] w-full max-w-[1200px] min-w-0 p-8 max-[760px]:px-4 max-[760px]:pb-[calc(80px+env(safe-area-inset-bottom))] ${user ? "max-[760px]:pt-[68px]" : "max-[760px]:pt-4"}`}
      aria-label={sharedOpportunityId ? undefined : "Discover"}
      aria-labelledby={sharedOpportunityId ? "discover-heading" : undefined}
    >
      {user && (
        <div
          ref={mobileHeaderRef}
          className="discover-mobile-header fixed inset-x-0 top-0 z-30 hidden h-14 items-center justify-between bg-page px-4 transition-transform duration-200 max-[760px]:flex"
        >
          <button
            className="grid size-11 place-items-center rounded-full border-0 bg-transparent text-[#c0cece] hover:bg-[#20292d] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="button"
            aria-label="Create opportunity"
            onClick={handleOpenOpportunityComposer}
          >
            <Plus aria-hidden="true" className="size-6" />
          </button>
          <a
            className="app-wordmark absolute left-1/2 -translate-x-1/2 text-xl font-semibold tracking-normal text-ink no-underline"
            href="/"
            aria-label="EthioDev home"
            onClick={(event) => {
              event.preventDefault();
              handleAppNavigation("discover");
            }}
          >
            Ethio<span className="text-[#68D996]">Dev</span>
          </a>
          <button
            className="grid size-11 place-items-center rounded-full border-0 bg-transparent text-[#c0cece] hover:bg-[#20292d] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="button"
            aria-label="Notifications"
            onClick={() => handleAppNavigation("notifications")}
          >
            <Bell aria-hidden="true" className="size-[21px]" strokeWidth={1.8} />
          </button>
        </div>
      )}
      {!user && !isCheckingSession && (
        <div className="discover-auth-header [display:none] [align-items:center] [justify-content:space-between] [gap:8px] [margin-bottom:16px] max-[760px]:[display:flex] max-[760px]:sticky max-[760px]:top-0 max-[760px]:z-20 max-[760px]:-mx-4 max-[760px]:-mt-4 max-[760px]:mb-4 max-[760px]:border-b max-[760px]:border-[#263338] max-[760px]:bg-[#101719] max-[760px]:px-4 max-[760px]:py-2 max-[760px]:shadow-[0_6px_14px_-4px_rgb(0_0_0_/_38%)]">
          <a
            className="app-wordmark [font-size:20px] [font-weight:600] [letter-spacing:0] [color:#edf3f4] [text-decoration:none]"
            href="/"
            aria-label="EthioDev home"
            onClick={(event) => {
              event.preventDefault();
              handleAppNavigation("discover");
            }}
          >
            Ethio<span className="[color:#68D996]">Dev</span>
          </a>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              className="!min-h-11 !w-auto px-3 text-sm max-[380px]:px-2 max-[380px]:text-xs"
              type="button"
              onClick={onSignIn}
            >
              Sign in
            </Button>
            <Button
              variant="primary"
              className="!min-h-11 !w-auto min-w-16 px-3 text-sm max-[380px]:min-w-14 max-[380px]:px-2 max-[380px]:text-xs"
              type="button"
              onClick={onJoin}
            >
              Join
            </Button>
          </div>
        </div>
      )}
      <header
        className={`discover-header mb-[10px] flex items-center gap-3${sharedOpportunityId ? " is-shared mb-4 justify-between gap-4" : " mr-auto w-full max-w-[720px] min-[761px]:max-w-[calc(72ch+40px)] min-[761px]:px-5 max-[760px]:max-w-none max-[760px]:flex-wrap"} max-[760px]:mb-2`}
      >
        {sharedOpportunityId && (
          <h1
            className="m-0 text-3xl tracking-normal text-[#f4f7f7]"
            id="discover-heading"
          >
            Opportunity
          </h1>
        )}
        {!sharedOpportunityId && (
          <h1 className="sr-only" id="discover-page-heading">
            Discover
          </h1>
        )}
        {sharedOpportunityId && user && (
          <div className="ml-auto hidden max-[760px]:block">
            <button
              className="app-post-button m-0 min-h-[42px] cursor-pointer rounded-xl border-0 bg-button px-3.5 text-sm font-semibold text-[#f4fff7] hover:bg-button-hover"
              type="button"
              onClick={handleOpenOpportunityComposer}
            >
              Post opportunity
            </button>
          </div>
        )}
        {!sharedOpportunityId && (
          <label className="discover-search min-w-0 flex-1 max-[760px]:hidden">
            <span className="visually-hidden [position:absolute] [width:1px] [height:1px] [overflow:hidden] [clip:rect(0,_0,_0,_0)] [white-space:nowrap] [clip-path:inset(50%)]">
              {discoverSearchLabel}
            </span>
            <span className="relative block">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#748486]" />
              <input
                className="min-h-12 w-full rounded-xl border border-[#303b40] bg-[#141A16] py-[11px] pl-10 pr-[14px] text-ink placeholder:text-[#82969d] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                type="search"
                value={discoverQuery}
                onChange={handleDiscoverQueryChange}
                onKeyDown={(event) => {
                  if (event.key === "Escape") closeMobileSearch();
                }}
                placeholder={discoverSearchLabel}
                maxLength={100}
              />
            </span>
          </label>
        )}
        {!sharedOpportunityId && (
          <button
            className={`inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 max-[760px]:hidden ${activeDiscoverFilterCount ? "border-accent/50 bg-selected text-accent-light" : "border-[#303b40] bg-surface text-ink hover:bg-[#1b2529]"}`}
            type="button"
            aria-expanded={areDiscoverFiltersOpen}
            aria-controls={
              areDiscoverFiltersOpen ? "discover-filter-panel" : undefined
            }
            onClick={() => setAreDiscoverFiltersOpen((isOpen) => !isOpen)}
          >
            Filters
            {activeDiscoverFilterCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-selection text-xs font-semibold text-[#061d16]">
                {activeDiscoverFilterCount}
              </span>
            )}
          </button>
        )}
      </header>
      {!sharedOpportunityId && isMobileSearchOpen && (
        <div className="mb-2 flex items-center gap-2 min-[761px]:hidden">
          <label className="discover-search min-w-0 flex-1">
            <span className="visually-hidden [position:absolute] [width:1px] [height:1px] [overflow:hidden] [clip:rect(0,_0,_0,_0)] [white-space:nowrap] [clip-path:inset(50%)]">
              {discoverSearchLabel}
            </span>
            <span className="relative block">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-[#748486]" />
              <input
                ref={mobileSearchInputRef}
                className="min-h-11 w-full rounded-xl border border-[#303b40] bg-[#141A16] py-2.5 pl-10 pr-3 text-ink placeholder:text-[#82969d] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                type="search"
                value={discoverQuery}
                onChange={handleDiscoverQueryChange}
                placeholder={discoverSearchLabel}
                maxLength={100}
              />
            </span>
          </label>
          <button
            className={`inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 ${activeDiscoverFilterCount ? "border-accent/50 bg-selected text-accent-light" : "border-[#303b40] bg-surface text-ink"}`}
            type="button"
            aria-expanded={areDiscoverFiltersOpen}
            aria-controls={areDiscoverFiltersOpen ? "discover-filter-panel" : undefined}
            onClick={() => setAreDiscoverFiltersOpen((isOpen) => !isOpen)}
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" /> Filters
            {activeDiscoverFilterCount > 0 && (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-selection text-xs font-semibold text-[#061d16]">
                {activeDiscoverFilterCount}
              </span>
            )}
          </button>
          <button
            className="min-h-11 shrink-0 cursor-pointer border-0 bg-transparent px-1 text-sm font-semibold text-[#aab8ba] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            type="button"
            onClick={closeMobileSearch}
          >
            Cancel
          </button>
        </div>
      )}
      {!sharedOpportunityId && (
        <>
          {areDiscoverFiltersOpen && (
            <div
              className={`mb-3 ml-0 mr-auto grid w-full max-w-[720px] min-[761px]:ml-5 min-[761px]:max-w-[72ch] grid-cols-3 items-end gap-3 rounded-xl border border-border bg-surface p-4 max-[760px]:max-w-none max-[620px]:grid-cols-2 max-[380px]:grid-cols-1 ${isMobileSearchOpen ? "" : "max-[760px]:hidden"}`}
              id="discover-filter-panel"
            >
              <label className="grid gap-1.5 text-xs font-semibold text-[#aebabb]">
                Skill
                <input
                  className="min-h-10 w-full rounded-lg border border-[#303b40] bg-[#141A16] px-3 py-2 text-sm text-ink placeholder:text-[#82969d] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  type="search"
                  value={discoverFilters.skill}
                  onChange={(event) =>
                    handleDiscoverFilterChange(
                      "skill",
                      event.target.value.slice(0, 60),
                    )
                  }
                  placeholder="Filter by skill"
                  maxLength={60}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#aebabb]">
                City
                <input
                  className="min-h-10 w-full rounded-lg border border-[#303b40] bg-[#141A16] px-3 py-2 text-sm text-ink placeholder:text-[#82969d] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  type="search"
                  value={discoverFilters.city}
                  onChange={(event) =>
                    handleDiscoverFilterChange(
                      "city",
                      event.target.value.slice(0, 60),
                    )
                  }
                  placeholder="Filter by city"
                  maxLength={60}
                />
              </label>
              <label className="grid gap-1.5 text-xs font-semibold text-[#aebabb]">
                Experience
                <select
                  className="min-h-10 w-full rounded-lg border border-[#303b40] bg-[#141A16] px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                  value={discoverFilters.experience}
                  onChange={(event) =>
                    handleDiscoverFilterChange("experience", event.target.value)
                  }
                >
                  <option value="">Any experience</option>
                  {experienceOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              {discoverTab === "developers" && (
                <label className="grid gap-1.5 text-xs font-semibold text-[#aebabb]">
                  Role
                  <select
                    className="min-h-10 w-full rounded-lg border border-[#303b40] bg-[#141A16] px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
                    value={discoverFilters.role}
                    onChange={(event) =>
                      handleDiscoverFilterChange("role", event.target.value)
                    }
                  >
                    <option value="">Any role</option>
                    {profileRoleOptions.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {activeDiscoverFilterCount > 0 && (
                <button
                  className="min-h-10 w-fit cursor-pointer rounded-lg border-0 bg-transparent px-2 text-sm font-semibold text-accent-light hover:bg-[#1b2529] hover:text-accent max-[620px]:col-span-2 max-[380px]:col-span-1"
                  type="button"
                  onClick={handleClearDiscoverFilters}
                >
                  Clear all
                </button>
              )}
            </div>
          )}
          {activeDiscoverFilterCount > 0 && (
            <div
              className={`mb-3 flex flex-wrap items-center gap-2 ${isMobileSearchOpen ? "" : "max-[760px]:hidden"}`}
              aria-label="Active filters"
            >
              {[
                ["skill", "Skill", discoverFilters.skill],
                ["city", "City", discoverFilters.city],
                [
                  "experience",
                  "Experience",
                  experienceOptions.find(
                    ([value]) => value === discoverFilters.experience,
                  )?.[1],
                ],
                [
                  "role",
                  "Role",
                  profileRoleOptions.find(
                    ([value]) => value === discoverFilters.role,
                  )?.[1],
                ],
              ]
                .filter(([, , value]) => Boolean(value))
                .map(([key, label, value]) => (
                  <button
                    className="inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-full border border-[#344148] bg-[#182126] px-3 text-xs text-[#cbd7d9] hover:border-accent/60 hover:text-accent-light"
                    key={key}
                    type="button"
                    aria-label={`Remove ${label} filter: ${value}`}
                    onClick={() => handleDiscoverFilterChange(key, "")}
                  >
                    <span>
                      {label}: {value}
                    </span>
                    <span aria-hidden="true" className="text-[#91a2a5]">
                      ×
                    </span>
                  </button>
                ))}
            </div>
          )}
        </>
      )}
      {!sharedOpportunityId && (
        <div className="discover-controls mt-4 mb-6 flex w-full max-w-[calc(72ch+40px)] flex-nowrap items-stretch justify-between gap-3 px-5 max-[760px]:mt-2 max-[760px]:mb-2 max-[760px]:max-w-none max-[760px]:gap-2 max-[760px]:px-0">
          <nav
            className="discover-tabs relative grid h-11 w-full max-w-[320px] min-w-0 grid-cols-2 rounded-xl bg-[#141A16] p-1 max-[760px]:max-w-[calc(100vw-84px)]"
            role="tablist"
            aria-orientation="horizontal"
            aria-label="Discover content"
          >
            <span
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-[#263a2d] transition-transform duration-200 ease-out motion-reduce:transition-none ${discoverTab === "developers" ? "translate-x-full" : "translate-x-0"}`}
              aria-hidden="true"
            />
            <button
              className={`relative z-10 min-w-0 cursor-pointer whitespace-nowrap rounded-lg border-0 bg-transparent px-2 text-center text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-1 ${discoverTab === "opportunities" ? "is-active font-semibold text-[#d8f2df]" : "font-medium text-[#91a2a5] hover:text-ink"}`}
              type="button"
              role="tab"
              id="discover-tab-opportunities"
              data-discover-tab="opportunities"
              aria-selected={discoverTab === "opportunities"}
              aria-controls="discover-results-panel"
              tabIndex={discoverTab === "opportunities" ? 0 : -1}
              onKeyDown={handleDiscoverTabKeyDown}
              onClick={() => selectDiscoverTab("opportunities")}
            >
              Opportunities
            </button>
            <button
              className={`relative z-10 min-w-0 cursor-pointer whitespace-nowrap rounded-lg border-0 bg-transparent px-2 text-center text-sm transition-colors focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-1 ${discoverTab === "developers" ? "is-active font-semibold text-[#d8f2df]" : "font-medium text-[#91a2a5] hover:text-ink"}`}
              type="button"
              role="tab"
              id="discover-tab-developers"
              data-discover-tab="developers"
              aria-selected={discoverTab === "developers"}
              aria-controls="discover-results-panel"
              tabIndex={discoverTab === "developers" ? 0 : -1}
              onKeyDown={handleDiscoverTabKeyDown}
              onClick={() => selectDiscoverTab("developers")}
            >
              Developers
            </button>
          </nav>
          {!isMobileSearchOpen && (
            <button
              ref={mobileSearchButtonRef}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 self-center rounded-full border-0 bg-transparent px-2 text-[#aab8ba] hover:bg-[#182126] hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent min-[761px]:hidden"
              type="button"
              aria-label={`Open ${discoverSearchLabel.toLowerCase()}`}
              onClick={openMobileSearch}
            >
              <Search aria-hidden="true" className="size-[21px]" />
            </button>
          )}
        </div>
      )}
      {message && (
        <p
          className="form-message [color:#ffaaaa] [font-size:14px] leading-normal [margin:18px_0_0]"
          role="status"
        >
          {message}
        </p>
      )}
      {sharedOpportunityId && sharedOpportunityLoading && (
        <p
          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
          role="status"
        >
          Loading opportunity...
        </p>
      )}
      {sharedOpportunityId && sharedOpportunityError && (
        <div
          className="discover-state grid justify-items-center gap-4 [padding:28px_20px] [border:1px_solid_#85434b] [border-radius:16px] [color:#ffb6be] [text-align:center]"
          role="alert"
        >
          <p className="m-0">{sharedOpportunityError}</p>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setSharedOpportunity(null);
              setSharedOpportunityError("");
              setSharedOpportunityLoading(true);
              setSharedOpportunityRetry((attempt) => attempt + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}
      {sharedOpportunity && (
        <div className="shared-opportunity-card [margin-bottom:16px]">
          <OpportunityCard
            key={sharedOpportunity.id}
            opportunity={sharedOpportunity}
            isOwner={Boolean(user && user.id === sharedOpportunity.owner.id)}
            isSaved={savedOpportunities.some(
              (item) => item.id === sharedOpportunity.id,
            )}
            isLinkCopied={shareCopiedOpportunityId === sharedOpportunity.id}
            onEdit={handleEditOpportunity}
            onDelete={handleDeleteOpportunity}
            onStatusChange={handleOpportunityStatusChange}
            onComments={onOpportunityComments}
            onToggleComments={handleToggleOpportunityComments}
            onSave={onOpportunitySave}
            onShare={handleShareOpportunity}
            onRequest={
              user?.name && user?.username
                ? handleSendCollaborationRequest
                : undefined
            }
            requestStatus={collaborationRequestStatuses?.get(
              sharedOpportunity.id,
            )}
            isSendingRequest={
              sendingCollaborationOpportunityId === sharedOpportunity.id
            }
          />
        </div>
      )}
      {!sharedOpportunityId && (
        <div
          id="discover-results-panel"
          role="tabpanel"
          aria-labelledby={`discover-tab-${discoverTab}`}
          tabIndex={0}
        >
      {discoverTab === "developers" ? (
        developersLoading ? (
          <p
            className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
            role="status"
          >
            Loading developers...
          </p>
        ) : developersError ? (
          <div
            className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
            role="alert"
          >
            <p className="[margin:0_0_16px]">{developersError}</p>
            <Button
              variant="secondary"
              type="button"
              onClick={() => {
                setDevelopersLoading(true);
                setDevelopersRetry((retry) => retry + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          <>
            {visibleDevelopers.length > 0 ? (
              <div className="developer-grid -mx-4 grid grid-cols-1 gap-0 min-[761px]:mx-0">
                {visibleDevelopers.map((developer) => (
                  <DeveloperCard key={developer.id} developer={developer} />
                ))}
              </div>
            ) : (
              <div className="discover-empty-state [display:grid] [justify-items:center] [gap:14px] [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]">
                <p className="[margin:0]">
                  {hasMoreDevelopers
                    ? "More developer profiles are available."
                    : debouncedDiscoverQuery && activeDiscoverFilterCount
                      ? "No developers match your search and filters."
                      : debouncedDiscoverQuery
                        ? "No developers match your search."
                        : activeDiscoverFilterCount
                          ? "No developers match your filters."
                          : "No developer profiles to show yet."}
                </p>
                {(debouncedDiscoverQuery || activeDiscoverFilterCount > 0) && (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      setDiscoverQuery("");
                      handleClearDiscoverFilters();
                    }}
                  >
                    Clear search and filters
                  </Button>
                )}
              </div>
            )}
            {loadMoreDevelopersError && (
              <div
                className="discover-state [margin-top:16px] [padding:20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                role="alert"
              >
                <p className="[margin:0_0_14px]">{loadMoreDevelopersError}</p>
                <Button
                  variant="secondary"
                  type="button"
                  onClick={handleLoadMoreDevelopers}
                >
                  Try again
                </Button>
              </div>
            )}
            {hasMoreDevelopers && !loadMoreDevelopersError && (
              <div className="[display:flex] [justify-content:center] [padding:20px_0]">
                <Button
                  variant="secondary"
                  type="button"
                  disabled={isLoadingMoreDevelopers}
                  onClick={handleLoadMoreDevelopers}
                >
                  {isLoadingMoreDevelopers
                    ? "Loading developers..."
                    : "Load more developers"}
                </Button>
              </div>
            )}
          </>
        )
      ) : opportunitiesLoading ? (
        <p
          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
          role="status"
        >
          Loading opportunities...
        </p>
      ) : opportunitiesError ? (
        <div
          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
          role="alert"
        >
          <p className="[margin:0_0_16px]">{opportunitiesError}</p>
          <Button
            variant="secondary"
            type="button"
            onClick={() => {
              setOpportunitiesLoading(true);
              setOpportunitiesRetry((retry) => retry + 1);
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <>
          {visibleOpportunities.length > 0 && (
            <div className="opportunity-feed grid gap-0 max-[760px]:-mx-4">
              {visibleOpportunities.map((opportunity) => (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  isOwner={Boolean(user && user.id === opportunity.owner.id)}
                  onEdit={handleEditOpportunity}
                  onDelete={handleDeleteOpportunity}
                  onStatusChange={handleOpportunityStatusChange}
                  onComments={onOpportunityComments}
                  onToggleComments={handleToggleOpportunityComments}
                  isSaved={savedOpportunities.some(
                    (item) => item.id === opportunity.id,
                  )}
                  isLinkCopied={shareCopiedOpportunityId === opportunity.id}
                  onSave={onOpportunitySave}
                  onShare={handleShareOpportunity}
                  onRequest={
                    user?.name && user?.username
                      ? handleSendCollaborationRequest
                      : undefined
                  }
                  requestStatus={collaborationRequestStatuses?.get(
                    opportunity.id,
                  )}
                  isSendingRequest={
                    sendingCollaborationOpportunityId === opportunity.id
                  }
                />
              ))}
            </div>
          )}
          {visibleOpportunities.length === 0 && !hasMoreOpportunities && (
            <div className="discover-empty-state [display:grid] [justify-items:center] [gap:14px] [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]">
              <p className="[margin:0]">
                {sharedOpportunityId
                  ? "No other opportunities to show yet."
                  : debouncedDiscoverQuery && activeDiscoverFilterCount
                    ? "No opportunities match your search and filters."
                    : debouncedDiscoverQuery
                      ? "No opportunities match your search."
                      : activeDiscoverFilterCount
                        ? "No opportunities match your filters."
                        : "No opportunities yet. Be the first to share one."}
              </p>
              {!sharedOpportunityId &&
                (debouncedDiscoverQuery || activeDiscoverFilterCount > 0) && (
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      setDiscoverQuery("");
                      handleClearDiscoverFilters();
                    }}
                  >
                    Clear search and filters
                  </Button>
                )}
            </div>
          )}
          {loadMoreOpportunitiesError && (
            <div
              className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
              role="alert"
            >
              <p className="[margin:0_0_16px]">{loadMoreOpportunitiesError}</p>
              <Button
                variant="secondary"
                type="button"
                onClick={handleLoadMoreOpportunities}
                disabled={isLoadingMoreOpportunities}
              >
                Try again
              </Button>
            </div>
          )}
          {hasMoreOpportunities && !loadMoreOpportunitiesError && (
            <div className="discover-load-more [display:flex] [justify-content:center] [padding:8px_0_20px]">
              <Button
                variant="secondary"
                type="button"
                onClick={handleLoadMoreOpportunities}
                disabled={isLoadingMoreOpportunities}
              >
                {isLoadingMoreOpportunities
                  ? "Loading more..."
                  : "Load more opportunities"}
              </Button>
            </div>
          )}
        </>
      )}
        </div>
      )}
    </section>
  );
}
