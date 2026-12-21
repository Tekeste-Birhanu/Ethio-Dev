import { useEffect, useRef, useState } from "react";
import { useDialogA11y } from "../hooks/useDialogA11y.js";
import {
  Button,
  ModalCloseButton,
  ModalFooter,
  ModalHeader,
} from "../components/ui.jsx";

import { OpportunityCard } from "../components/opportunities.jsx";
import { OptionalProfileFields } from "../components/profiles.jsx";
import { experienceOptions, opportunityCategoryOptions } from "../constants.js";

export default function ProfilePage(props) {
  const {
    addOpportunitySkill,
    confirmDeleteOpportunity,
    deleteOpportunityError,
    editingOpportunityId,
    fieldErrors,
    handleAppNavigation,
    handleOpenOpportunityComposer,
    handleDeleteOpportunity,
    handleEditOpportunity,
    handleOpportunityStatusChange,
    handleOpportunityFormChange,
    handleOpportunitySubmit,
    handlePasswordChange,
    handlePasswordFormChange,
    handleProfileFormChange,
    handleProfileSave,
    handleSaveOpportunity,
    handleShareOpportunity,
    handleSignOut,
    handleToggleOpportunityComments,
    isDeletingOpportunity,
    isLoadingProfile,
    isOwnProfile,
    isSubmitting,
    message,
    myOpportunities,
    myOpportunitiesError,
    myOpportunitiesLoading,
    outgoingCollaborationRequests = [],
    outgoingCollaborationRequestsLoading,
    outgoingCollaborationRequestsError,
    opportunityForm,
    opportunityReturnPage,
    opportunitySkillDraft,
    page,
    passwordForm,
    pendingDeleteOpportunity,
    profileData,
    profileChatRequest,
    isSendingChatRequest,
    handleSendChatRequest,
    profileForm,
    profileTab,
    settingsSection,
    savedOpportunities,
    savedOpportunitiesError,
    savedOpportunitiesLoading,
    setActiveCommentsOpportunity,
    setEditingOpportunityId,
    setFieldErrors,
    setMessage,
    setMyOpportunitiesLoading,
    setOpportunityForm,
    setOpportunitySkillDraft,
    setPendingDeleteOpportunity,
    setProfileTab,
    shareCopiedOpportunityId,
    user,
  } = props;
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [isMobileSettingsNavOpen, setIsMobileSettingsNavOpen] = useState(false);
  const [isMobileSettingsNavMounted, setIsMobileSettingsNavMounted] =
    useState(false);
  const mobileSettingsNavCloseTimerRef = useRef(null);
  const mobileSettingsTriggerRef = useRef(null);
  const mobileSettingsCloseRef = useRef(null);
  const mobileSettingsDialogRef = useRef(null);
  const [inviteOptions, setInviteOptions] = useState({
    collabspaces: [],
  });
  const [inviteDestinationId, setInviteDestinationId] = useState("");
  const [inviteDropdownOpen, setInviteDropdownOpen] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [visiblePasswordFields, setVisiblePasswordFields] = useState({});
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [outgoingInvitations, setOutgoingInvitations] = useState([]);
  const [outgoingInvitationsError, setOutgoingInvitationsError] = useState("");

  function openMobileSettingsNav() {
    window.clearTimeout(mobileSettingsNavCloseTimerRef.current);
    setIsMobileSettingsNavMounted(true);
    window.requestAnimationFrame(() => setIsMobileSettingsNavOpen(true));
  }

  function closeMobileSettingsNav() {
    setIsMobileSettingsNavOpen(false);
    window.clearTimeout(mobileSettingsNavCloseTimerRef.current);
    mobileSettingsNavCloseTimerRef.current = window.setTimeout(() => {
      setIsMobileSettingsNavMounted(false);
    }, 220);
  }

  useDialogA11y(mobileSettingsDialogRef, {
    open: isMobileSettingsNavOpen,
    onClose: closeMobileSettingsNav,
    initialFocusRef: mobileSettingsCloseRef,
  });

  useEffect(
    () => () => window.clearTimeout(mobileSettingsNavCloseTimerRef.current),
    [],
  );

  useEffect(() => {
    if (!inviteDialogOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && !inviteSubmitting)
        setInviteDialogOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [inviteDialogOpen, inviteSubmitting]);

  useEffect(() => {
    if (!isOwnProfile || profileTab !== "requests" || !user) return undefined;
    let active = true;
    fetch("/api/invitations")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error?.message ?? "Could not load your invitations.",
          );
        if (active) {
          setOutgoingInvitations(result.invitations ?? []);
          setOutgoingInvitationsError("");
        }
      })
      .catch((error) => {
        if (active) setOutgoingInvitationsError(error.message);
      });
    return () => {
      active = false;
    };
  }, [isOwnProfile, profileTab, user]);

  async function openInviteDialog() {
    setInviteDialogOpen(true);
    setInviteLoading(true);
    setInviteError("");
    setInviteSuccess("");
    try {
      const response = await fetch("/api/invitations/options");
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not load invitation destinations.",
        );
      setInviteOptions({
        collabspaces: result.collabspaces ?? [],
      });
      setInviteDestinationId(result.collabspaces?.[0]?.id ?? "");
      setInviteDropdownOpen(false);
    } catch (error) {
      setInviteError(
        error.message || "Could not load invitation destinations.",
      );
    } finally {
      setInviteLoading(false);
    }
  }

  async function sendDeveloperInvitation(event) {
    event.preventDefault();
    if (inviteSubmitting || !profileData?.id || !inviteDestinationId) return;
    setInviteSubmitting(true);
    setInviteError("");
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientId: profileData.id,
          type: "COLLABSPACE_INVITATION",
          workspaceId: inviteDestinationId,
          message: inviteMessage,
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not send the invitation.",
        );
      setOutgoingInvitations((current) => [result.invitation, ...current]);
      setInviteSuccess("Invitation sent. They must accept before joining.");
      setInviteDialogOpen(false);
      setInviteMessage("");
    } catch (error) {
      setInviteError(error.message || "Could not reach the server. Try again.");
    } finally {
      setInviteSubmitting(false);
    }
  }

  async function withdrawInvitation(invitationId) {
    try {
      const response = await fetch(
        `/api/invitations/${encodeURIComponent(invitationId)}`,
        { method: "DELETE" },
      );
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok)
        throw new Error(
          result.error?.message ?? "Could not withdraw the invitation.",
        );
      setOutgoingInvitations((current) =>
        current.map((invitation) =>
          invitation.id === invitationId
            ? { ...invitation, status: "WITHDRAWN" }
            : invitation,
        ),
      );
    } catch (error) {
      setOutgoingInvitationsError(
        error.message || "Could not withdraw the invitation.",
      );
    }
  }
  const outgoingItems = [
    ...outgoingCollaborationRequests.map((request) => ({
      ...request,
      itemType: "COLLABORATION_REQUEST",
    })),
    ...outgoingInvitations.map((invitation) => ({
      ...invitation,
      itemType: invitation.type,
    })),
  ].sort(
    (first, second) => new Date(second.createdAt) - new Date(first.createdAt),
  );
  const hasLoadedChatRequest =
    profileChatRequest?.username === profileData?.username;
  const currentChatRequest = hasLoadedChatRequest
    ? profileChatRequest
    : { status: "NONE", direction: "" };

  return (
    <section
      className={`app-main-content mx-auto min-h-[100dvh] w-full max-w-[1200px] min-w-0 p-8 max-[760px]:px-4 max-[760px]:pt-2 max-[760px]:pb-[calc(104px+env(safe-area-inset-bottom))]${page === "profile" || page === "public-profile" ? " profile-main-content [padding-inline:24px] [padding-top:20px] max-[760px]:[padding-inline:12px] max-[760px]:[padding-top:12px]" : ""}`}
    >
      <section className="profile-shell mx-auto w-full max-w-[1440px] min-w-0">
        {page !== "profile" &&
          page !== "public-profile" &&
          page !== "settings" && (
            <button
              className="back-button [display:inline-flex] [min-height:42px] [align-items:center] [padding:0_15px] [border:1px_solid_#303a3e] [border-radius:10px] [background:#1b2327] [color:#edf3f4] [cursor:pointer] [font-weight:600] [text-decoration:none] hover:[border-color:#59696c] hover:[background:#222d31] [margin-bottom:18px]"
              type="button"
              onClick={() =>
                handleAppNavigation(
                  page === "create-opportunity"
                    ? opportunityReturnPage
                    : "profile",
                )
              }
            >
              {page === "settings"
                ? "Back to profile"
                : page === "create-opportunity" &&
                    opportunityReturnPage === "discover"
                  ? "Back to Discover"
                  : "Back to profile"}
            </button>
          )}

        {isLoadingProfile ? (
          <p className="session-loading [color:#c0cece] [text-align:center]">
            Loading profile...
          </p>
        ) : profileData ? (
          page === "create-opportunity" && user ? (
            <section
              className="profile-panel [padding:clamp(24px,_5vw,_48px)] [border:1px_solid_#252d31] [border-radius:20px] [background:#151C18]"
              aria-labelledby="create-opportunity-heading"
            >
              <h1
                className="[margin:0_0_28px] [color:#f4f7f7] [font-size:clamp(26px,_5vw,_36px)] [letter-spacing:-0.04em]"
                id="create-opportunity-heading"
              >
                {editingOpportunityId
                  ? "Edit opportunity"
                  : "Create opportunity"}
              </h1>
              <form
                className="opportunity-form [&_.form-field:last-of-type]:mb-0 [display:flex] [flex:1_1_auto] [flex-direction:column] [min-height:0]"
                onSubmit={handleOpportunitySubmit}
                noValidate
              >
                <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] opportunity-description-field [display:grid] [gap:8px] [margin-bottom:18px]">
                  <label
                    className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                    htmlFor="opportunity-description"
                  >
                    What are you building?
                  </label>
                  <textarea
                    className="[min-height:176px]"
                    id="opportunity-description"
                    name="description"
                    rows={5}
                    placeholder="Describe your project and who you'd like to collaborate with."
                    value={opportunityForm.description}
                    onChange={handleOpportunityFormChange}
                    aria-invalid={Boolean(fieldErrors.description)}
                    aria-describedby={
                      fieldErrors.description
                        ? "opportunity-description-error"
                        : undefined
                    }
                    required
                  />
                  {fieldErrors.description && (
                    <span
                      className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]"
                      id="opportunity-description-error"
                    >
                      {fieldErrors.description}
                    </span>
                  )}
                </div>

                <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] opportunity-skills-field [display:grid] [gap:8px] [margin-bottom:18px] [min-width:0] [margin:0]">
                  <label
                    className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                    htmlFor="opportunity-skills"
                  >
                    Skills
                  </label>
                  <p
                    className="field-hint [display:block] [margin:6px_0_10px] [color:#91a2a5] [font-size:13px] [line-height:1.5]"
                    id="opportunity-skills-hint"
                  >
                    Add skill tags to help developers find this opportunity.
                  </p>
                  <div className="opportunity-skill-entry [display:grid] [min-width:0] [grid-template-columns:minmax(0,_1fr)_auto] [align-items:center] [gap:8px] [grid-template-columns:minmax(0,_1fr)]">
                    <input
                      className="[width:100%] [min-width:0]"
                      id="opportunity-skills"
                      type="text"
                      maxLength={40}
                      placeholder="For example, React"
                      value={opportunitySkillDraft}
                      onChange={(event) => {
                        setOpportunitySkillDraft(event.target.value);
                        setFieldErrors((current) => ({
                          ...current,
                          skillsSought: undefined,
                        }));
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === ",") {
                          event.preventDefault();
                          addOpportunitySkill();
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.skillsSought)}
                      aria-describedby={
                        fieldErrors.skillsSought
                          ? "opportunity-skills-error"
                          : "opportunity-skills-hint"
                      }
                    />
                    <Button
                      variant="secondary"
                      className="[white-space:nowrap] max-[480px]:[justify-self:start]"
                      type="button"
                      onClick={addOpportunitySkill}
                    >
                      Add skill
                    </Button>
                  </div>
                  {opportunityForm.skillsSought.length > 0 && (
                    <ul
                      className="opportunity-skill-tags [display:flex] [flex-wrap:wrap] [gap:8px] [margin:12px_0_0] [padding:0] [list-style:none]"
                      aria-label="Skills needed"
                    >
                      {opportunityForm.skillsSought.map((skill) => (
                        <li key={skill}>
                          <span>{skill}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${skill} skill`}
                            onClick={() =>
                              setOpportunityForm((current) => ({
                                ...current,
                                skillsSought: current.skillsSought.filter(
                                  (item) => item !== skill,
                                ),
                              }))
                            }
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {fieldErrors.skillsSought && (
                    <span
                      className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]"
                      id="opportunity-skills-error"
                    >
                      {fieldErrors.skillsSought}
                    </span>
                  )}
                </div>

                <div className="opportunity-metadata [margin-top:20px] [padding-top:18px] [border-top:1px_solid_#303a3e]">
                  <fieldset className="opportunity-categories [min-width:0] [margin:0_0_20px] [padding:0] [border:0]">
                    <legend className="[margin-bottom:10px] [color:#d9e1e2] [font-size:14px] [font-weight:600]">
                      Categories
                    </legend>
                    <div className="opportunity-category-options [display:flex] [flex-wrap:wrap] [gap:8px]">
                      {opportunityCategoryOptions.map(([value, label]) => (
                        <label
                          className="opportunity-category-option [&:has(input:checked)]:border-[#28634f] [&:has(input:checked)]:bg-[#18231C] [&:has(input:checked)]:text-[#58CE87] [display:inline-flex] [min-height:38px] [align-items:center] [gap:8px] [padding:7px_11px] [border:1px_solid_#303a3e] [border-radius:999px] [background:#141A16] [color:#c7d2d3] [cursor:pointer] [font-size:13px]"
                          key={value}
                        >
                          <input
                            className="[width:15px] [height:15px] [margin:0] [accent-color:#55D188]"
                            type="checkbox"
                            name="categories"
                            value={value}
                            checked={opportunityForm.categories.includes(value)}
                            onChange={handleOpportunityFormChange}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.categories && (
                      <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                        {fieldErrors.categories}
                      </span>
                    )}
                  </fieldset>

                  <div className="opportunity-metadata-fields [display:grid] [grid-template-columns:repeat(2,_minmax(0,_1fr))] [align-items:start] [gap:0_16px] [grid-template-columns:minmax(0,_1fr)]">
                    <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px] [min-width:0] [align-content:start] [margin-bottom:0]">
                      <label
                        className="[color:#d9e1e2] [font-size:14px] [font-weight:600] [min-height:20px] [line-height:20px]"
                        htmlFor="opportunity-experience"
                      >
                        Experience sought
                      </label>
                      <select
                        className="[display:block] [width:100%] [height:48px] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease] [padding:0_40px_0_14px] [appearance:none] [background-color:#141A16] [background-image:url(data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='16'_height='16'_viewBox='0_0_16_16'_fill='none'%3E%3Cpath_d='m4_6_4_4_4-4'_stroke='%2391a2a5'_stroke-width='1.5'_stroke-linecap='round'_stroke-linejoin='round'/%3E%3C/svg%3E)] [background-position:right_14px_center] [background-repeat:no-repeat] [cursor:pointer] [line-height:1.2] focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)]"
                        id="opportunity-experience"
                        name="experienceSought"
                        value={opportunityForm.experienceSought}
                        onChange={handleOpportunityFormChange}
                        aria-invalid={Boolean(fieldErrors.experienceSought)}
                      >
                        <option value="">Any experience level</option>
                        {experienceOptions.map(([value, label]) => (
                          <option key={value} value={value}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.experienceSought && (
                        <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                          {fieldErrors.experienceSought}
                        </span>
                      )}
                    </div>

                    <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px] [min-width:0] [align-content:start] [margin-bottom:0]">
                      <label
                        className="[color:#d9e1e2] [font-size:14px] [font-weight:600] [min-height:20px] [line-height:20px]"
                        htmlFor="profile-opportunity-city"
                      >
                        City (optional)
                      </label>
                      <input
                        className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]"
                        id="profile-opportunity-city"
                        name="city"
                        type="text"
                        maxLength={100}
                        value={opportunityForm.city}
                        onChange={handleOpportunityFormChange}
                        aria-invalid={Boolean(fieldErrors.city)}
                        placeholder="For local collaboration"
                      />
                      {fieldErrors.city && (
                        <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                          {fieldErrors.city}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="opportunity-form-actions [display:flex] [flex-wrap:wrap] [gap:10px] [align-items:center] [justify-content:flex-end]">
                  <Button
                    variant="primary"
                    className="[width:auto] [flex:0_0_auto] [min-width:188px] max-[600px]:[min-width:0]"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? editingOpportunityId
                        ? "Saving..."
                        : "Publishing..."
                      : editingOpportunityId
                        ? "Save changes"
                        : "Publish opportunity"}
                  </Button>
                  <Button
                    variant="secondary"
                    type="button"
                    onClick={() => {
                      setEditingOpportunityId(null);
                      if (opportunityReturnPage === "profile")
                        setMyOpportunitiesLoading(true);
                      handleAppNavigation(opportunityReturnPage);
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
              {message && (
                <p
                  className="form-message [color:#ffaaaa] [font-size:13px] [line-height:1.45] [margin:18px_0_0]"
                  role="status"
                >
                  {message}
                </p>
              )}
            </section>
          ) : page === "settings" && isOwnProfile ? (
            <section className="w-full" aria-labelledby="settings-heading">
              <header className="mb-6 flex items-start gap-3 border-b border-border pb-4">
                <button
                  className="mt-0.5 grid size-8 shrink-0 place-items-center rounded border-0 bg-transparent p-0 text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                  type="button"
                  aria-label="Back to profile"
                  title="Back to profile"
                  onClick={() => handleAppNavigation("profile")}
                >
                  <svg
                    aria-hidden="true"
                    className="size-5"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6M9 12h12" />
                  </svg>
                </button>
                <div className="min-w-0">
                  <h1
                    className="m-0 text-3xl font-bold tracking-tight text-ink"
                    id="settings-heading"
                  >
                    Settings
                  </h1>
                </div>
              </header>
              <div className="grid grid-cols-[200px_minmax(0,1fr)] gap-8 max-[760px]:grid-cols-1 max-[760px]:gap-5">
                <div className="min-[761px]:hidden">
                  <button
                    className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface px-3 text-sm font-semibold text-ink hover:bg-[#171f23] focus-visible:outline-2 focus-visible:outline-focus"
                    type="button"
                    aria-label="Menu"
                    aria-controls="mobile-settings-sections"
                    aria-haspopup="dialog"
                    aria-expanded={isMobileSettingsNavOpen}
                    ref={mobileSettingsTriggerRef}
                    onClick={openMobileSettingsNav}
                  >
                    <svg
                      aria-hidden="true"
                      className="size-5 shrink-0 text-muted"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    >
                      <rect x="3.5" y="4" width="17" height="16" rx="2" />
                      <path d="M9 4v16" />
                    </svg>
                    Menu
                  </button>
                  {isMobileSettingsNavMounted && (
                    <div
                      className={`fixed inset-0 z-[80] bg-black/40 transition-opacity duration-200 ease-out motion-reduce:transition-none ${isMobileSettingsNavOpen ? "opacity-100" : "pointer-events-none opacity-0"}`}
                      onMouseDown={(event) => {
                        if (event.target === event.currentTarget)
                          closeMobileSettingsNav();
                      }}
                    >
                      <section
                        ref={mobileSettingsDialogRef}
                        className={`fixed inset-y-0 left-0 flex w-[min(84vw,320px)] flex-col border-r border-border bg-page px-5 py-4 shadow-[12px_0_32px_rgb(0_0_0_/_28%)] transition-transform duration-200 ease-out motion-reduce:transition-none ${isMobileSettingsNavOpen ? "translate-x-0" : "-translate-x-full"}`}
                        id="mobile-settings-sections"
                        role="dialog"
                        aria-modal="true"
                        aria-hidden={!isMobileSettingsNavOpen}
                        aria-labelledby="mobile-settings-nav-title"
                      >
                        <header className="mb-5 flex items-center justify-between border-b border-border pb-4">
                          <h2 className="m-0 text-base font-semibold text-ink" id="mobile-settings-nav-title">
                            Settings
                          </h2>
                          <button
                            className="grid size-10 place-items-center rounded-lg border border-border bg-surface text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                            type="button"
                            aria-label="Close Settings navigation"
                            ref={mobileSettingsCloseRef}
                            onClick={closeMobileSettingsNav}
                          >
                            <svg
                              aria-hidden="true"
                              className="size-5"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                            >
                              <path d="m6 6 12 12M18 6 6 18" />
                            </svg>
                          </button>
                        </header>
                        <nav className="grid gap-1" aria-label="Settings sections">
                          {[
                            ["account", "Account", "user"],
                            ["password", "Password", "lock"],
                          ].map(([key, label, icon]) => (
                            <button
                              className={`flex min-h-12 items-center gap-3 rounded-lg border-0 px-3 text-left text-sm font-semibold ${settingsSection === key ? "bg-selected text-accent-light" : "bg-transparent text-muted hover:bg-white/5 hover:text-ink"}`}
                              key={key}
                              type="button"
                              aria-current={
                                settingsSection === key ? "page" : undefined
                              }
                              onClick={() => {
                                closeMobileSettingsNav();
                                setFieldErrors({});
                                setMessage("");
                                handleAppNavigation(`settings:${key}`);
                              }}
                            >
                              <svg
                                aria-hidden="true"
                                className="size-[18px] shrink-0"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                {icon === "user" ? (
                                  <>
                                    <circle cx="12" cy="8" r="3.5" />
                                    <path d="M5 20a7 7 0 0 1 14 0" />
                                  </>
                                ) : (
                                  <>
                                    <rect x="4" y="10" width="16" height="11" rx="2" />
                                    <path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2" />
                                  </>
                                )}
                              </svg>
                              <span>{label}</span>
                            </button>
                          ))}
                        </nav>
                        <div className="mt-2 border-t border-border pt-2">
                          <button
                            className="flex min-h-11 w-full items-center gap-3 rounded-lg border-0 bg-transparent px-3 text-left text-sm font-semibold text-[#df9292] hover:bg-[#3a2024] hover:text-[#ffc1c1] focus-visible:outline-2 focus-visible:outline-focus"
                            type="button"
                            onClick={handleSignOut}
                            disabled={isSubmitting}
                          >
                            <svg
                              aria-hidden="true"
                              className="size-[18px] shrink-0"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M10 17l5-5-5-5m5 5H3" />
                              <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                            </svg>
                            Sign out
                          </button>
                        </div>
                      </section>
                    </div>
                  )}
                </div>
                <nav
                  className="grid content-start gap-1 max-[760px]:hidden"
                  aria-label="Settings sections"
                >
                  {[
                    ["account", "Account"],
                    ["password", "Password"],
                  ].map(([key, label]) => (
                    <button
                      className={`min-h-11 rounded-lg border-0 px-3 text-left text-sm font-semibold transition-colors ${settingsSection === key ? "bg-selected text-accent-light" : "bg-transparent text-muted hover:bg-white/5 hover:text-ink"}`}
                      key={key}
                      type="button"
                      aria-pressed={settingsSection === key}
                      onClick={() => {
                        setFieldErrors({});
                        setMessage("");
                        handleAppNavigation(`settings:${key}`);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                  <div className="my-2 border-t border-border" aria-hidden="true" />
                  <button
                    className="min-h-11 rounded-lg border-0 bg-transparent px-3 text-left text-sm font-semibold text-[#df9292] hover:bg-[#3a2024] hover:text-[#ffc1c1] focus-visible:outline-2 focus-visible:outline-focus"
                    type="button"
                    onClick={handleSignOut}
                    disabled={isSubmitting}
                  >
                    Sign out
                  </button>
                </nav>
                <section
                  className="min-w-0 rounded-2xl border border-border bg-surface p-6 max-[600px]:p-4"
                  aria-labelledby="settings-section-heading"
                >
                  {settingsSection === "password" ? (
                    <>
                      <h2
                        className="m-0 text-xl font-semibold text-ink"
                        id="settings-section-heading"
                      >
                        Password
                      </h2>
                      {!profileData.hasPassword && (
                        <p className="mb-5 mt-2 max-w-xl text-sm leading-relaxed text-muted">
                          Add a password so you can sign in with your email or username as well as Google.
                        </p>
                      )}
                      <form
                        className="grid max-w-xl gap-0"
                        onSubmit={handlePasswordChange}
                        noValidate
                      >
                        {(profileData.hasPassword
                          ? [
                              "currentPassword",
                              "newPassword",
                              "confirmPassword",
                            ]
                          : ["newPassword", "confirmPassword"]
                        ).map((fieldName) => {
                          const labels = {
                            currentPassword: "Current password",
                            newPassword: "New password",
                            confirmPassword: profileData.hasPassword
                              ? "Confirm new password"
                              : "Confirm password",
                          };
                          return (
                            <div
                              className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px]"
                              key={fieldName}
                            >
                              <label
                                className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                                htmlFor={`settings-${fieldName}`}
                              >
                                {labels[fieldName]}
                              </label>
                              <div className="relative">
                                <input
                                  className="pr-16"
                                  id={`settings-${fieldName}`}
                                  name={fieldName}
                                  type={
                                    visiblePasswordFields[fieldName]
                                      ? "text"
                                      : "password"
                                  }
                                  autoComplete={
                                    fieldName === "currentPassword"
                                      ? "current-password"
                                      : "new-password"
                                  }
                                  minLength={
                                    fieldName === "currentPassword"
                                      ? undefined
                                      : 8
                                  }
                                  maxLength={128}
                                  value={passwordForm[fieldName]}
                                  onChange={handlePasswordFormChange}
                                  required
                                  aria-invalid={Boolean(fieldErrors[fieldName])}
                                />
                                <button
                                  className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                                  type="button"
                                  aria-label={`${visiblePasswordFields[fieldName] ? "Hide" : "Show"} ${labels[fieldName].toLowerCase()}`}
                                  aria-pressed={Boolean(
                                    visiblePasswordFields[fieldName],
                                  )}
                                  onClick={() =>
                                    setVisiblePasswordFields((current) => ({
                                      ...current,
                                      [fieldName]: !current[fieldName],
                                    }))
                                  }
                                >
                                  <svg
                                    aria-hidden="true"
                                    className="size-5"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  >
                                    {visiblePasswordFields[fieldName] ? (
                                      <>
                                        <path d="m3 3 18 18" />
                                        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                                        <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a15.4 15.4 0 0 1-3.1 3.8" />
                                        <path d="M6.2 6.2C3.5 8 2 12 2 12s3.6 7 10 7a10.5 10.5 0 0 0 4.1-.8" />
                                      </>
                                    ) : (
                                      <>
                                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                                        <circle cx="12" cy="12" r="3" />
                                      </>
                                    )}
                                  </svg>
                                </button>
                              </div>
                              {fieldErrors[fieldName] && (
                                <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                                  {fieldErrors[fieldName]}
                                </span>
                              )}
                            </div>
                          );
                        })}
                        {message && (
                          <p className="m-0 text-sm text-muted" role="status">
                            {message}
                          </p>
                        )}
                        <Button
                          className="mt-3 w-auto"
                          variant="primary"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting
                            ? profileData.hasPassword
                              ? "Updating…"
                              : "Adding…"
                            : profileData.hasPassword
                              ? "Update password"
                              : "Add password"}
                        </Button>
                      </form>
                    </>
                  ) : (
                    <>
                      <h2
                        className="m-0 text-xl font-semibold text-ink"
                        id="settings-section-heading"
                      >
                        Account
                      </h2>
                      <form
                        className="grid max-w-2xl gap-0"
                        onSubmit={handleProfileSave}
                        noValidate
                      >
                        <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px]">
                          <label
                            className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                            htmlFor="settings-name"
                          >
                            Name
                          </label>
                          <input
                            id="settings-name"
                            name="name"
                            value={profileForm.name}
                            onChange={handleProfileFormChange}
                            maxLength={100}
                            required
                            aria-invalid={Boolean(fieldErrors.name)}
                          />
                          {fieldErrors.name && (
                            <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                              {fieldErrors.name}
                            </span>
                          )}
                        </div>
                        <div className="form-field [&_input::placeholder]:text-[#788588] [&_input[aria-invalid=true]]:border-[#f27a7a] [&_select[aria-invalid=true]]:border-[#f27a7a] [&_textarea[aria-invalid=true]]:border-[#f27a7a] [display:grid] [gap:8px] [margin-bottom:18px]">
                          <label
                            className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
                            htmlFor="settings-username"
                          >
                            Username
                          </label>
                          <input
                            id="settings-username"
                            name="username"
                            value={profileForm.username}
                            onChange={handleProfileFormChange}
                            minLength={4}
                            maxLength={20}
                            pattern="[A-Za-z0-9_]{4,20}"
                            required
                            aria-invalid={Boolean(fieldErrors.username)}
                          />
                          {fieldErrors.username && (
                            <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
                              {fieldErrors.username}
                            </span>
                          )}
                        </div>
                        <OptionalProfileFields
                          values={profileForm}
                          onChange={handleProfileFormChange}
                          errors={fieldErrors}
                          prefix="settings-profile"
                          showOptionalLabels={false}
                          skillsAsTags
                          experienceAsChips
                          autoGrowBio
                        />
                        {message && (
                          <p className="m-0 text-sm text-muted" role="status">
                            {message}
                          </p>
                        )}
                        <Button
                          className="mt-4 w-auto"
                          variant="primary"
                          type="submit"
                          disabled={isSubmitting}
                        >
                          {isSubmitting ? "Saving…" : "Save changes"}
                        </Button>
                      </form>
                    </>
                  )}
                </section>
              </div>
            </section>
          ) : (
            <>
              <article
                className="profile-panel public-profile w-full px-4 pb-4 pt-4 max-[760px]:px-3 max-[760px]:pb-3 max-[760px]:pt-3"
                aria-labelledby="profile-name"
              >
                <header
                  className="profile-header grid grid-cols-[88px_minmax(0,1fr)] items-center gap-x-5 gap-y-4 max-[760px]:grid-cols-[72px_minmax(0,1fr)]"
                >
                  <div
                    className="profile-avatar grid size-[88px] shrink-0 place-items-center rounded-full border-4 border-[#101512] bg-selected text-[30px] font-bold text-accent-light shadow-[0_0_0_1px_#28634f] max-[760px]:size-[72px] max-[760px]:text-[25px]"
                    aria-hidden="true"
                  >
                    {profileData.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="profile-identity min-w-0">
                    <h1
                      className="m-0 min-w-0 overflow-hidden text-ellipsis text-[32px] font-bold leading-tight tracking-[-0.04em] text-ink max-[760px]:text-[25px]"
                      id="profile-name"
                    >
                      {profileData.name}
                    </h1>
                    <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
                      <p className="m-0 text-[15px] text-muted">
                        @{profileData.username}
                      </p>
                      {isOwnProfile && (
                        <button
                          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-[#303a3e] bg-[#151c18] px-3 text-sm font-semibold text-ink hover:bg-[#20292d] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2"
                          type="button"
                          onClick={() => handleAppNavigation("settings:account")}
                        >
                          <svg
                            aria-hidden="true"
                            className="size-[18px]"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M9 2h6l.6 2.4c.55.18 1.08.49 1.55.87l2.36-.74 2.5 4.33-1.75 1.67c.12.6.12 1.23 0 1.83l1.75 1.67-2.5 4.33-2.36-.74c-.47.38-1 .69-1.55.87L15 21H9l-.6-2.49a6.9 6.9 0 0 1-1.55-.87l-2.36.74-2.5-4.33 1.75-1.67a7 7 0 0 1 0-1.83L1.99 8.88l2.5-4.33 2.36.74c.47-.38 1-.69 1.55-.87L9 2Z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          Settings
                        </button>
                      )}
                    </div>
                  </div>
                </header>
                {!isOwnProfile && user && (
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      variant={
                        currentChatRequest.status === "PENDING" &&
                        currentChatRequest.direction === "OUTGOING"
                          ? "secondary"
                          : "primary"
                      }
                      className="!w-auto"
                      disabled={Boolean(
                        !hasLoadedChatRequest ||
                        isSendingChatRequest ||
                        (currentChatRequest.status === "PENDING" &&
                          currentChatRequest.direction === "OUTGOING"),
                      )}
                      onClick={
                        currentChatRequest.status === "ACCEPTED"
                          ? () => handleAppNavigation("chat")
                          : currentChatRequest.status === "PENDING" &&
                              currentChatRequest.direction === "INCOMING"
                            ? () => handleAppNavigation("chat")
                            : handleSendChatRequest
                      }
                    >
                      {!hasLoadedChatRequest
                        ? "Checking request..."
                        : isSendingChatRequest
                          ? "Sending..."
                          : currentChatRequest.status === "PENDING"
                            ? currentChatRequest.direction === "INCOMING"
                              ? "Review chat request"
                              : "Request pending"
                            : currentChatRequest.status === "ACCEPTED"
                              ? "Open chat"
                              : "Send chat request"}
                    </Button>
                    {currentChatRequest.status === "DECLINED" && (
                      <span className="text-sm text-muted">
                        You can send another request.
                      </span>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      className="[width:auto]"
                      onClick={openInviteDialog}
                    >
                      Invite to collabspace
                    </Button>
                  </div>
                )}
                {inviteSuccess && (
                  <p className="mt-3 text-sm text-accent" role="status">
                    {inviteSuccess}
                  </p>
                )}
                {inviteDialogOpen && (
                  <div
                    className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[rgb(3_8_10_/_78%)] p-4"
                    onMouseDown={(event) => {
                      if (event.target === event.currentTarget)
                        setInviteDialogOpen(false);
                    }}
                  >
                    <section
                      className="grid w-full max-w-lg gap-0 overflow-hidden rounded-[18px] border border-[#303a3e] bg-[#151C18] shadow-2xl"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="invite-developer-heading"
                    >
                      <ModalHeader>
                        <div className="min-w-0">
                          <h2
                            className="m-0 text-xl font-bold text-ink"
                            id="invite-developer-heading"
                          >
                            Invite {profileData.name}
                          </h2>
                          <p className="mb-0 mt-1 text-sm text-muted">
                            They must accept before they can join your
                            Collabspace.
                          </p>
                        </div>
                        <ModalCloseButton
                          type="button"
                          label="Close invitation dialog"
                          onClick={() => setInviteDialogOpen(false)}
                        >
                          ×
                        </ModalCloseButton>
                      </ModalHeader>
                      {inviteLoading ? (
                        <p className="m-0 text-sm text-muted" role="status">
                          Loading destinations…
                        </p>
                      ) : (
                        <form
                          className="grid gap-4 p-5 sm:p-6"
                          onSubmit={sendDeveloperInvitation}
                        >
                          <label className="grid gap-2 text-sm font-semibold text-ink">
                            Collabspace
                            <div
                              className="relative"
                              onBlur={(event) => {
                                if (
                                  !event.currentTarget.contains(
                                    event.relatedTarget,
                                  )
                                )
                                  setInviteDropdownOpen(false);
                              }}
                              onKeyDown={(event) => {
                                if (
                                  event.key === "Escape" &&
                                  inviteDropdownOpen
                                ) {
                                  event.stopPropagation();
                                  setInviteDropdownOpen(false);
                                } else if (
                                  event.key === "ArrowDown" &&
                                  inviteOptions.collabspaces.length > 0
                                ) {
                                  event.preventDefault();
                                  setInviteDropdownOpen(true);
                                }
                              }}
                            >
                              <button
                                aria-expanded={inviteDropdownOpen}
                                aria-haspopup="listbox"
                                className="flex min-h-11 w-full items-center justify-between rounded-lg border border-[#354044] bg-[#141A16] px-3 text-left text-ink focus-visible:outline-2 focus-visible:outline-[#48C97B] disabled:cursor-not-allowed disabled:opacity-70"
                                disabled={
                                  inviteOptions.collabspaces.length === 0
                                }
                                type="button"
                                onClick={() =>
                                  setInviteDropdownOpen((open) => !open)
                                }
                              >
                                <span className="truncate">
                                  {inviteOptions.collabspaces.find(
                                    (destination) =>
                                      destination.id === inviteDestinationId,
                                  )?.name ??
                                    (inviteOptions.collabspaces.length > 0
                                      ? inviteOptions.collabspaces
                                          .find(
                                            (destination) =>
                                              destination.id ===
                                              inviteDestinationId,
                                          )
                                          ?.description.slice(0, 100)
                                      : "No Collabspaces available")}
                                </span>
                                <span
                                  aria-hidden="true"
                                  className="ml-3 size-2 shrink-0 rotate-45 border-b-2 border-r-2 border-current"
                                />
                              </button>
                              {inviteDropdownOpen && (
                                <div
                                  className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-lg border border-[#303a3e] bg-[#151C18] p-1 shadow-xl"
                                  role="listbox"
                                  aria-label="Choose a Collabspace"
                                >
                                  {inviteOptions.collabspaces.map(
                                    (destination) => {
                                      const isSelected =
                                        destination.id === inviteDestinationId;
                                      return (
                                        <button
                                          aria-selected={isSelected}
                                          className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-[#48C97B] ${isSelected ? "bg-[#20372a] text-[#48C97B]" : "bg-transparent text-[#e5ece8] hover:bg-[#20292d]"}`}
                                          key={destination.id}
                                          role="option"
                                          type="button"
                                          onClick={() => {
                                            setInviteDestinationId(
                                              destination.id,
                                            );
                                            setInviteDropdownOpen(false);
                                          }}
                                        >
                                          {destination.name ??
                                            destination.description.slice(
                                              0,
                                              100,
                                            )}
                                        </button>
                                      );
                                    },
                                  )}
                                </div>
                              )}
                            </div>
                            {inviteOptions.collabspaces.length === 0 && (
                              <span className="font-normal text-muted">
                                You need to own or administer a Collabspace
                                before you can invite someone.
                              </span>
                            )}
                          </label>
                          <label className="grid gap-2 text-sm font-semibold text-ink">
                            Optional message
                            <textarea
                              className="min-h-24 resize-none rounded-lg border border-[#354044] bg-[#141A16] p-3 text-ink"
                              maxLength={1000}
                              value={inviteMessage}
                              onChange={(event) =>
                                setInviteMessage(event.target.value)
                              }
                              placeholder="Add a short note (optional)"
                            />
                          </label>
                          {inviteError && (
                            <p
                              className="m-0 text-sm text-[#ffaaaa]"
                              role="alert"
                            >
                              {inviteError}
                            </p>
                          )}
                          <footer className="flex justify-end gap-2">
                            <button
                              className="min-h-10 cursor-pointer rounded-lg border border-[#303a3e] bg-transparent px-4 text-sm font-semibold text-ink hover:bg-[#222d31]"
                              type="button"
                              onClick={() => setInviteDialogOpen(false)}
                            >
                              Cancel
                            </button>
                            <button
                              className="min-h-10 cursor-pointer rounded-lg border-0 bg-button px-4 text-sm font-bold text-[#f4fff7] hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-50"
                              type="submit"
                              disabled={
                                inviteSubmitting ||
                                !inviteDestinationId ||
                                inviteOptions.collabspaces.length === 0
                              }
                            >
                              {inviteSubmitting
                                ? "Sending…"
                                : "Send invitation"}
                            </button>
                          </footer>
                        </form>
                      )}
                    </section>
                  </div>
                )}
                {profileData.description && (
                  <p className="profile-description mt-6 max-w-[72ch] whitespace-pre-wrap text-[16px] leading-[1.65] text-[#d9e1e2] [overflow-wrap:anywhere]">
                    {profileData.description}
                  </p>
                )}
                {(profileData.city ||
                  profileData.experience ||
                  profileData.skills.length > 0) && (
                  <div className="profile-facts mt-4 flex flex-wrap items-center gap-2 text-sm text-[#c7d2d3]">
                    {profileData.city && (
                      <span
                        className="[display:inline-flex] [align-items:center] [gap:6px]"
                        aria-label={`Location: ${profileData.city}`}
                      >
                        <svg
                          className="[width:16px] [height:16px] [fill:none] [stroke:#68D996] [stroke-width:1.8] [stroke-linecap:round] [stroke-linejoin:round]"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
                          <circle cx="12" cy="10" r="2.5" />
                        </svg>
                        {profileData.city}
                      </span>
                    )}
                    {profileData.city &&
                      (profileData.experience ||
                        profileData.skills.length > 0) && (
                        <span
                          className="[margin-inline:4px] [color:#59696c]"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    {profileData.experience && (
                      <span className="[display:inline-flex] [min-height:30px] [align-items:center] [padding:0_10px] [border:1px_solid_#28634f] [border-radius:999px] [background:#18231C] [color:#58CE87] [font-size:13px]">
                        {profileData.experience[0] +
                          profileData.experience.slice(1).toLowerCase()}
                      </span>
                    )}
                    {profileData.experience &&
                      profileData.skills.length > 0 && (
                        <span
                          className="[margin-inline:4px] [color:#59696c]"
                          aria-hidden="true"
                        >
                          |
                        </span>
                      )}
                    {profileData.skills.length > 0 && (
                      <ul
                        className="profile-skills m-0 flex max-w-full list-none flex-wrap gap-2 p-0"
                        aria-label="Skills"
                      >
                        {profileData.skills.map((skill) => (
                          <li
                            className="[display:inline-flex] [min-height:30px] [box-sizing:border-box] [align-items:center] [justify-content:center] [padding:0_12px] [border:1px_solid_#303a3e] [border-radius:999px] [background:#1f292c] [font-size:13px] [line-height:1] [color:#c7d2d3]"
                            key={skill}
                          >
                            <span className="[transform:translateY(-1px)]">
                              {skill}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                {message && (
                  <p
                    className="form-message [color:#ffaaaa] [font-size:13px] [line-height:1.45] [margin:18px_0_0]"
                    role="status"
                  >
                    {message}
                  </p>
                )}
              </article>
              {pendingDeleteOpportunity && (
                <div
                  className="profile-modal-backdrop [&::-webkit-scrollbar]:hidden confirmation-backdrop [position:fixed] [z-index:50] [inset:0] [display:grid] [place-items:center] [overflow:hidden] [padding:24px] [background:rgb(3_8_10_/_78%)] [scrollbar-width:none] [padding:0] [padding:16px]"
                  onMouseDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      !isDeletingOpportunity
                    )
                      setPendingDeleteOpportunity(null);
                  }}
                >
                  <section
                    className="profile-edit-modal confirmation-modal flex max-h-[80dvh] w-[min(100%,_420px)] flex-col overflow-hidden rounded-[18px] border border-[#303a3e] bg-[#151C18] p-0 shadow-[0_24px_80px_rgb(0_0_0_/_45%)] [&::-webkit-scrollbar]:hidden"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="delete-opportunity-heading"
                    aria-describedby="delete-opportunity-description"
                  >
                    <ModalHeader>
                      <h2
                        className="max-[600px]:[font-size:21px]"
                        id="delete-opportunity-heading"
                      >
                        Delete opportunity?
                      </h2>
                      <ModalCloseButton
                        type="button"
                        label="Close confirmation"
                        onClick={() => setPendingDeleteOpportunity(null)}
                        disabled={isDeletingOpportunity}
                      >
                        &times;
                      </ModalCloseButton>
                    </ModalHeader>
                    <div className="profile-modal-scroll [&::-webkit-scrollbar]:hidden confirmation-content [min-height:0] [flex:1_1_auto] [overflow-y:auto] [padding:20px_24px] [overscroll-behavior:contain] [scrollbar-width:none] [padding:16px]">
                      <p
                        className="[margin:0] [color:#c0cece] [line-height:1.6]"
                        id="delete-opportunity-description"
                      >
                        This will remove the opportunity from your profile and
                        Discover. This action can’t be undone.
                      </p>
                      {deleteOpportunityError && (
                        <p
                          className="form-message [color:#ffaaaa] [font-size:13px] [line-height:1.45] [margin:18px_0_0]"
                          role="alert"
                        >
                          {deleteOpportunityError}
                        </p>
                      )}
                    </div>
                    <ModalFooter>
                      <Button
                        variant="secondary"
                        type="button"
                        onClick={() => setPendingDeleteOpportunity(null)}
                        disabled={isDeletingOpportunity}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="danger"
                        className="[padding-inline:12px] [font-size:13px]"
                        type="button"
                        onClick={confirmDeleteOpportunity}
                        disabled={isDeletingOpportunity}
                      >
                        {isDeletingOpportunity
                          ? "Deleting..."
                          : "Delete opportunity"}
                      </Button>
                    </ModalFooter>
                  </section>
                </div>
              )}
              {(isOwnProfile || page === "public-profile") && (
                <>
                  <nav
                    className="profile-content-tabs mt-3 mb-[14px] flex gap-6 border-b border-[#252d31]"
                    aria-label={
                      isOwnProfile ? "Profile sections" : "Profile posts"
                    }
                  >
                    {isOwnProfile && (
                      <button
                        className="profile-tab [display:inline-flex] [align-items:center] [margin-bottom:-1px] [padding:10px_2px_12px] [border:0] [border-bottom:2px_solid_transparent] [background:transparent] [color:#9baeb3] [cursor:pointer] [font:inherit] [font-weight:600]"
                        type="button"
                        aria-pressed={profileTab === "requests"}
                        onClick={() => setProfileTab("requests")}
                      >
                        Requests
                      </button>
                    )}
                    <button
                      className="profile-tab [display:inline-flex] [align-items:center] [gap:8px] [margin-bottom:-1px] [padding:10px_2px_12px] [border:0] [border-bottom:2px_solid_transparent] [background:transparent] [color:#9baeb3] [cursor:pointer] [font:inherit] [font-weight:600]"
                      type="button"
                      aria-pressed={
                        !isOwnProfile || profileTab === "opportunities"
                      }
                      onClick={() => setProfileTab("opportunities")}
                    >
                      {isOwnProfile ? "My posts" : "Posts"}
                    </button>
                    {isOwnProfile && (
                      <button
                        className="profile-tab [display:inline-flex] [align-items:center] [gap:8px] [margin-bottom:-1px] [padding:10px_2px_12px] [border:0] [border-bottom:2px_solid_transparent] [background:transparent] [color:#9baeb3] [cursor:pointer] [font:inherit] [font-weight:600]"
                        type="button"
                        aria-pressed={profileTab === "saved"}
                        onClick={() => setProfileTab("saved")}
                      >
                        Saved
                      </button>
                    )}
                  </nav>
                  {(!isOwnProfile || profileTab === "opportunities") && (
                    <section
                      className="my-opportunities-section [margin-top:0]"
                      aria-label={
                        isOwnProfile ? "My opportunities" : "Opportunities"
                      }
                    >
                      {myOpportunitiesLoading ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="status"
                        >
                          Loading opportunities...
                        </p>
                      ) : myOpportunitiesError ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="alert"
                        >
                          {myOpportunitiesError}
                        </p>
                      ) : myOpportunities.length > 0 ? (
                        <div className="opportunity-feed grid gap-[14px]">
                          {myOpportunities.map((opportunity) => (
                            <OpportunityCard
                              key={opportunity.id}
                              opportunity={opportunity}
                              isOwner={isOwnProfile}
                              onEdit={handleEditOpportunity}
                              onDelete={handleDeleteOpportunity}
                              onStatusChange={handleOpportunityStatusChange}
                              onComments={setActiveCommentsOpportunity}
                              onToggleComments={handleToggleOpportunityComments}
                              isSaved={savedOpportunities.some(
                                (item) => item.id === opportunity.id,
                              )}
                              isLinkCopied={
                                shareCopiedOpportunityId === opportunity.id
                              }
                              onSave={handleSaveOpportunity}
                              onShare={handleShareOpportunity}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="discover-state grid justify-items-center gap-3 rounded-2xl border border-[#252d31] p-6 text-center text-muted">
                          <p className="m-0">
                            {isOwnProfile
                              ? "You have not posted any opportunities yet."
                              : "No opportunities yet."}
                          </p>
                          {isOwnProfile && (
                            <Button
                              variant="primary"
                              type="button"
                              className="!w-auto"
                              onClick={handleOpenOpportunityComposer}
                            >
                              Post an opportunity
                            </Button>
                          )}
                        </div>
                      )}
                    </section>
                  )}
                  {isOwnProfile && profileTab === "saved" && (
                    <section
                      className="my-opportunities-section [margin-top:0]"
                      aria-label="Saved opportunities"
                    >
                      {savedOpportunitiesLoading ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="status"
                        >
                          Loading saved opportunities...
                        </p>
                      ) : savedOpportunitiesError ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="alert"
                        >
                          {savedOpportunitiesError}
                        </p>
                      ) : savedOpportunities.length > 0 ? (
                        <div className="opportunity-feed grid gap-[14px]">
                          {savedOpportunities.map((opportunity) => (
                            <OpportunityCard
                              key={opportunity.id}
                              opportunity={opportunity}
                              isOwner={Boolean(
                                user && user.id === opportunity.owner.id,
                              )}
                              isSaved
                              isLinkCopied={
                                shareCopiedOpportunityId === opportunity.id
                              }
                              onEdit={handleEditOpportunity}
                              onDelete={handleDeleteOpportunity}
                              onStatusChange={handleOpportunityStatusChange}
                              onComments={setActiveCommentsOpportunity}
                              onToggleComments={handleToggleOpportunityComments}
                              onSave={handleSaveOpportunity}
                              onShare={handleShareOpportunity}
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="discover-state grid justify-items-center gap-3 rounded-2xl border border-[#252d31] p-6 text-center text-muted">
                          <p className="m-0">
                            You have not saved any opportunities yet.
                          </p>
                          <Button
                            variant="secondary"
                            type="button"
                            onClick={() => handleAppNavigation("discover")}
                          >
                            Browse opportunities
                          </Button>
                        </div>
                      )}
                    </section>
                  )}
                  {isOwnProfile && profileTab === "requests" && (
                    <section
                      className="my-opportunities-section [margin-top:0]"
                      aria-label="Sent collaboration requests"
                    >
                      {outgoingCollaborationRequestsLoading ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="status"
                        >
                          Loading sent requests...
                        </p>
                      ) : outgoingCollaborationRequestsError ||
                        outgoingInvitationsError ? (
                        <p
                          className="discover-state [padding:28px_20px] [border:1px_solid_#252d31] [border-radius:16px] [color:#aebabb] [text-align:center]"
                          role="alert"
                        >
                          {outgoingCollaborationRequestsError ||
                            outgoingInvitationsError}
                        </p>
                      ) : outgoingItems.length > 0 ? (
                        <ol className="grid list-none gap-3 p-0">
                          {outgoingItems.map((request) => (
                            <li
                              className="rounded-xl border border-[#252d31] bg-[#101512] p-4"
                              key={request.id}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <p className="m-0 font-semibold text-ink">
                                    To {request.recipient?.name ?? "Developer"}{" "}
                                    <span className="font-normal text-muted">
                                      @
                                      {request.recipient?.username ?? "unknown"}
                                    </span>
                                  </p>
                                  <p className="mb-0 mt-2 line-clamp-3 whitespace-pre-wrap text-sm text-[#c0cece]">
                                    {request.itemType === "CHAT_INVITATION"
                                      ? request.opportunity?.isDeleted
                                        ? "Opportunity was deleted"
                                        : (request.opportunity?.description ??
                                          "Private chat invitation")
                                      : request.itemType ===
                                          "COLLABSPACE_INVITATION"
                                        ? `Collabspace: ${request.workspace?.name ?? "Deleted Collabspace"}`
                                        : request.opportunity?.isDeleted
                                          ? "Opportunity was deleted"
                                          : (request.opportunity?.description ??
                                            "Opportunity unavailable")}
                                  </p>
                                </div>
                                <span className="rounded-full border border-[#354044] px-3 py-1 text-xs font-semibold text-[#c0cece]">
                                  {request.status === "PENDING"
                                    ? "Pending"
                                    : request.status === "ACCEPTED"
                                      ? "Accepted"
                                      : request.status === "DECLINED"
                                        ? "Declined"
                                        : request.status === "WITHDRAWN"
                                          ? "Withdrawn"
                                          : "Canceled"}
                                </span>
                              </div>
                              {request.message && (
                                <p className="mb-0 mt-3 border-l-2 border-[#354044] pl-3 text-sm italic text-muted">
                                  {request.message}
                                </p>
                              )}
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                                <time
                                  className="block text-xs text-muted"
                                  dateTime={request.createdAt}
                                >
                                  {new Date(request.createdAt).toLocaleString()}
                                </time>
                                {request.itemType !== "COLLABORATION_REQUEST" &&
                                  request.status === "PENDING" && (
                                    <button
                                      className="min-h-9 cursor-pointer rounded-lg border border-[#85434b] bg-transparent px-3 text-xs font-semibold text-[#ffb6be] hover:bg-[#382125]"
                                      type="button"
                                      onClick={() =>
                                        withdrawInvitation(request.id)
                                      }
                                    >
                                      Withdraw invitation
                                    </button>
                                  )}
                              </div>
                            </li>
                          ))}
                        </ol>
                      ) : (
                        <div className="discover-state grid justify-items-center gap-3 rounded-2xl border border-[#252d31] p-6 text-center text-muted">
                          <p className="m-0">
                            You have not sent any requests or invitations yet.
                          </p>
                          <Button
                            variant="secondary"
                            type="button"
                            onClick={() => handleAppNavigation("discover")}
                          >
                            Find a project
                          </Button>
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}
            </>
          )
        ) : (
          <p
            className="form-message [color:#ffaaaa] [font-size:13px] [line-height:1.45] [margin:18px_0_0]"
            role="status"
          >
            {message || "Could not load profile."}
          </p>
        )}
      </section>
    </section>
  );
}
