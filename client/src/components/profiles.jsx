import { useLayoutEffect, useRef, useState } from "react";
import { useDialogA11y } from "../hooks/useDialogA11y.js";
import { Button, FormField, ModalCloseButton } from "./ui.jsx";
import {
  experienceOptions,
  getProfileRoleLabel,
  profileRoleOptions,
} from "../constants.js";
import { SKILL_CATALOG } from "../skillCatalog.js";

function ProfileSkillsField({
  values,
  onChange,
  error,
  prefix,
  showOptionalLabel = true,
  compact = false,
}) {
  const [draft, setDraft] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const skills = values.skills
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
  const query = draft.trim().toLowerCase();
  const suggestions = query
    ? SKILL_CATALOG.filter(
        (skill) =>
          skill.toLowerCase().includes(query) &&
          !skills.some((added) => added.toLowerCase() === skill.toLowerCase()),
      )
        .sort((first, second) => {
          const firstStarts = first.toLowerCase().startsWith(query);
          const secondStarts = second.toLowerCase().startsWith(query);
          if (firstStarts !== secondStarts) return firstStarts ? -1 : 1;
          return first.localeCompare(second);
        })
        .slice(0, 5)
    : [];

  function updateSkills(nextSkills) {
    onChange({
      target: { name: "skills", value: nextSkills.join(", ") },
    });
  }

  function addSkill(skill = draft) {
    const normalized = skill.trim();
    if (!normalized) return;
    if (
      !skills.some(
        (existing) => existing.toLowerCase() === normalized.toLowerCase(),
      )
    ) {
      updateSkills([...skills, normalized]);
    }
    setDraft("");
    setShowSuggestions(false);
  }

  return (
    <FormField
      className={`[position:relative] ${compact ? "[margin-bottom:12px] [gap:6px]" : ""}`}
    >
      <label
        className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
        htmlFor={`${prefix}-skills`}
      >
        Skills{" "}
        {showOptionalLabel && (
          <span className="[color:#91a2a5] [font-weight:400]">(optional)</span>
        )}
      </label>
      <div className="[position:relative] [min-width:0]">
        <input
          className={`focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] ${compact ? "[height:44px] [min-height:44px]" : "[min-height:48px]"} [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]`}
          id={`${prefix}-skills`}
          name="skillDraft"
          type="text"
          maxLength={100}
          autoComplete="off"
          placeholder="Type a skill, e.g. React"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            setShowSuggestions(true);
          }}
          onFocus={() => setShowSuggestions(Boolean(draft.trim()))}
          onBlur={() => setShowSuggestions(false)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              const exact = suggestions.find(
                (skill) => skill.toLowerCase() === query,
              );
              addSkill(exact || draft);
            }
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${prefix}-skills-error` : `${prefix}-skills-help`
          }
          aria-autocomplete="list"
          aria-expanded={showSuggestions && suggestions.length > 0}
          aria-controls={`${prefix}-skill-suggestions`}
        />
        {showSuggestions && suggestions.length > 0 && (
          <ul
            className="[position:absolute] [z-index:20] [top:100%] [right:0] [left:0] [&::-webkit-scrollbar]:hidden [display:grid] [max-height:200px] [overflow-y:auto] [margin:4px_0_0] [padding:4px] [border:1px_solid_#303a3e] [border-radius:12px] [background:#101512] [list-style:none] [scrollbar-width:none]"
            id={`${prefix}-skill-suggestions`}
            role="listbox"
            aria-label="Common skills"
          >
            {suggestions.map((skill) => (
              <li key={skill}>
                <button
                  className="[display:block] [width:100%] [padding:8px_10px] [border:0] [border-radius:8px] [background:transparent] [color:#d9e1e2] [text-align:left] [cursor:pointer] hover:[background:#18231C] focus-visible:[outline:2px_solid_#48C97B]"
                  type="button"
                  role="option"
                  aria-selected="false"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => addSkill(skill)}
                >
                  {skill}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p
        className="[margin:0] [color:#91a2a5] [font-size:12px] leading-normal"
        id={`${prefix}-skills-help`}
      >
        Press Enter to add a skill.
      </p>
      {skills.length > 0 && (
        <ul
          className="opportunity-skill-tags [&_li]:inline-flex [&_li]:min-h-8 [&_li]:items-center [&_li]:gap-2 [&_li]:rounded-full [&_li]:border [&_li]:border-[#28634f] [&_li]:bg-[#18231C] [&_li]:px-3 [&_li]:text-xs [&_li]:text-[#58CE87] [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-1 [&_button]:text-[#91a2a5] [&_button]:hover:text-white [display:flex] [flex-wrap:wrap] [gap:8px] [margin:4px_0_0] [padding:0] [list-style:none]"
          aria-label="Profile skills"
        >
          {skills.map((skill) => (
            <li key={skill}>
              <span>{skill}</span>
              <button
                type="button"
                aria-label={`Remove ${skill} skill`}
                onClick={() =>
                  updateSkills(skills.filter((item) => item !== skill))
                }
              >
                &times;
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <span
          className="field-error [color:#ffaaaa] [font-size:14px] leading-normal"
          id={`${prefix}-skills-error`}
        >
          {error}
        </span>
      )}
    </FormField>
  );
}

function ProfileExperienceField({
  values,
  onChange,
  error,
  prefix,
  compact = false,
}) {
  return (
    <fieldset
      className={`[min-width:0] [padding:0] [border:0] ${compact ? "[margin:0_0_12px]" : "[margin:0_0_18px]"}`}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${prefix}-experience-error` : undefined}
    >
      <legend className="[margin-bottom:8px] [color:#d9e1e2] [font-size:14px] [font-weight:600]">
        Experience
      </legend>
      <div
        className={`[display:flex] [flex-wrap:wrap] ${compact ? "[gap:4px]" : "[gap:8px]"}`}
      >
        {experienceOptions.map(([value, label]) => (
          <label
            className="[&:has(input:checked)]:border-[#28634f] [&:has(input:checked)]:bg-[#18231C] [&:has(input:checked)]:text-[#58CE87] [display:inline-flex] [height:40px] [min-height:40px] [align-items:center] [padding:0_8px] [border:1px_solid_#303a3e] [border-radius:999px] [background:#141A16] [color:#c7d2d3] [cursor:pointer] [font-size:14px] focus-within:[outline:2px_solid_#48C97B] focus-within:[outline-offset:2px]"
            key={value}
          >
            <input
              className="sr-only"
              type="radio"
              name="experience"
              value={value}
              checked={values.experience === value}
              onChange={onChange}
            />
            {label}
          </label>
        ))}
      </div>
      {error && (
        <span
          className="field-error [color:#ffaaaa] [font-size:14px] leading-normal"
          id={`${prefix}-experience-error`}
        >
          {error}
        </span>
      )}
    </fieldset>
  );
}

function ProfileRoleIcon({ role, compact = false }) {
  const shared = {
    className: `${compact ? "size-3.5" : "size-4"} shrink-0 text-current opacity-75`,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  switch (role) {
    case "WEB_DEVELOPER":
      return <svg {...shared}><path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" /></svg>;
    case "MOBILE_DEVELOPER":
      return <svg {...shared}><rect x="6.5" y="2.5" width="11" height="19" rx="2" /><path d="M10 5h4M11 18.5h2" /></svg>;
    case "FRONTEND_DEVELOPER":
      return <svg {...shared}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 8h18M7 6h.01M10 6h.01M8 12l-2 2 2 2M16 12l2 2-2 2" /></svg>;
    case "BACKEND_DEVELOPER":
      return <svg {...shared}><rect x="4" y="3" width="16" height="8" rx="2" /><rect x="4" y="13" width="16" height="8" rx="2" /><path d="M8 7h.01M8 17h.01M12 7h4M12 17h4" /></svg>;
    case "FULL_STACK_DEVELOPER":
      return <svg {...shared}><path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5" /></svg>;
    case "DATA_AI":
      return <svg {...shared}><path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-7" /><path d="M16 6h3v3" /></svg>;
    case "UI_UX_DESIGNER":
      return <svg {...shared}><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /><path d="m14 6 4 4" /></svg>;
    default:
      return <svg {...shared}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
  }
}

function ProfileRoleField({ values, onChange, errors, prefix, compact = false }) {
  return (
    <fieldset
      className={`[min-width:0] [padding:0] [border:0] ${compact ? "[margin:0_0_12px]" : "[margin:0_0_18px]"}`}
      aria-describedby={errors.primaryRole ? `${prefix}-role-error` : undefined}
    >
      <legend className="mb-2 text-sm font-semibold text-[#d9e1e2]">
        What best describes your work?
      </legend>
      <div className="flex flex-wrap gap-2">
        {profileRoleOptions.map(([value, label]) => (
          <label
            className={`inline-flex cursor-pointer items-center rounded-full border transition-colors focus-within:outline-2 focus-within:outline-focus focus-within:outline-offset-2 ${compact ? "min-h-9 gap-1.5 px-2.5 text-[13px]" : "min-h-10 gap-2 px-3 text-sm"} ${values.primaryRole === value ? "border-[#28634f] bg-[#18231c] text-[#58ce87]" : "border-[#303a3e] bg-[#141a16] text-[#c7d2d3] hover:border-[#59696c]"}`}
            key={value}
          >
            <input
              className="sr-only"
              type="radio"
              name="primaryRole"
              value={value}
              checked={values.primaryRole === value}
              onChange={onChange}
            />
            <ProfileRoleIcon role={value} compact={compact} />
            {label}
          </label>
        ))}
      </div>
      {errors.primaryRole && (
        <span
          className="mt-2 block text-xs leading-normal text-[#ffaaaa]"
          id={`${prefix}-role-error`}
          role="alert"
        >
          {errors.primaryRole}
        </span>
      )}
      {values.primaryRole === "OTHER" && (
        <div className="mt-3 grid gap-2">
          <label className="text-sm font-medium text-[#d9e1e2]" htmlFor={`${prefix}-custom-role`}>
            What’s your role?
          </label>
          <input
            className="min-h-11 w-full rounded-xl border border-[#303a3e] bg-[#141a16] px-3 text-sm text-ink outline-none placeholder:text-[#788588] focus:border-[#48c97b] focus:shadow-[0_0_0_3px_rgb(72_201_123_/_15%)] aria-[invalid=true]:border-[#f27a7a]"
            id={`${prefix}-custom-role`}
            name="customRole"
            type="text"
            maxLength={80}
            value={values.customRole}
            onChange={onChange}
            placeholder="e.g. Product designer"
            aria-invalid={Boolean(errors.customRole)}
            aria-describedby={errors.customRole ? `${prefix}-custom-role-error` : undefined}
            required
          />
          {errors.customRole && (
            <span
              className="text-xs leading-normal text-[#ffaaaa]"
              id={`${prefix}-custom-role-error`}
              role="alert"
            >
              {errors.customRole}
            </span>
          )}
        </div>
      )}
    </fieldset>
  );
}

function OptionalProfileFields({
  values,
  onChange,
  errors,
  prefix,
  showOptionalLabels = true,
  skillsAsTags = false,
  experienceAsChips = false,
  autoGrowBio = false,
  showBio = true,
  compact = false,
}) {
  const bioRef = useRef(null);
  const fieldClassName = compact ? "[margin-bottom:12px] [gap:6px]" : "";
  const cityControlSize = compact
    ? "[height:44px] [min-height:44px]"
    : "[height:40px] [min-height:40px]";
  const standardControlSize = compact
    ? "[height:44px] [min-height:44px]"
    : "[height:48px] [min-height:48px]";

  useLayoutEffect(() => {
    if (!autoGrowBio || !bioRef.current) return;
    const bio = bioRef.current;
    const resizeBio = () => {
      bio.style.height = "auto";
      const maxHeight = window.matchMedia("(max-width: 800px)").matches
        ? 160
        : 240;
      const contentHeight = bio.scrollHeight;
      bio.style.height = `${Math.min(contentHeight, maxHeight)}px`;
      bio.style.overflowY = contentHeight > maxHeight ? "auto" : "hidden";
    };

    resizeBio();
    window.addEventListener("resize", resizeBio);
    return () => window.removeEventListener("resize", resizeBio);
  }, [autoGrowBio, values.description]);

  return (
    <>
      <ProfileRoleField
        values={values}
        onChange={onChange}
        errors={errors}
        prefix={prefix}
        compact={compact}
      />
      {experienceAsChips ? (
        <ProfileExperienceField
          values={values}
          onChange={onChange}
          error={errors.experience}
          prefix={prefix}
          compact={compact}
        />
      ) : (
        <FormField className={fieldClassName}>
          <label
            className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
            htmlFor={`${prefix}-experience`}
          >
            Experience{" "}
            {showOptionalLabels && (
              <span className="[color:#91a2a5] [font-weight:400]">
                (optional)
              </span>
            )}
          </label>
          <select
            className={`focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] ${standardControlSize} [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease] [padding:0_40px_0_14px] [appearance:none] [background-color:#141A16] [background-image:url(data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='16'_height='16'_viewBox='0_0_16_16'_fill='none'%3E%3Cpath_d='m4_6_4_4_4-4'_stroke='%2391a2a5'_stroke-width='1.5'_stroke-linecap='round'_stroke-linejoin='round'/%3E%3C/svg%3E)] [background-position:right_14px_center] [background-repeat:no-repeat] [cursor:pointer] [line-height:1.2]`}
            id={`${prefix}-experience`}
            name="experience"
            value={values.experience}
            onChange={onChange}
            aria-invalid={Boolean(errors.experience)}
          >
            <option
              className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)]"
              value=""
            >
              Choose a level
            </option>
            {experienceOptions.map(([value, label]) => (
              <option
                className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)]"
                key={value}
                value={value}
              >
                {label}
              </option>
            ))}
          </select>
          {errors.experience && (
            <span className="field-error [color:#ffaaaa] [font-size:14px] leading-normal">
              {errors.experience}
            </span>
          )}
        </FormField>
      )}
      {skillsAsTags ? (
        <ProfileSkillsField
          values={values}
          onChange={onChange}
          error={errors.skills}
          prefix={prefix}
          showOptionalLabel={showOptionalLabels}
          compact={compact}
        />
      ) : (
        <FormField className={fieldClassName}>
          <label
            className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
            htmlFor={`${prefix}-skills`}
          >
            Skills{" "}
            <span className="[color:#91a2a5] [font-weight:400]">
              ({showOptionalLabels ? "optional, " : ""}comma-separated)
            </span>
          </label>
          <input
            className={`focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] ${standardControlSize} [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]`}
            id={`${prefix}-skills`}
            name="skills"
            type="text"
            maxLength={1000}
            placeholder="JavaScript, React, PostgreSQL"
            value={values.skills}
            onChange={onChange}
            aria-invalid={Boolean(errors.skills)}
          />
          {errors.skills && (
            <span className="field-error [color:#ffaaaa] [font-size:14px] leading-normal">
              {errors.skills}
            </span>
          )}
        </FormField>
      )}
      <FormField className={`[align-content:start] ${fieldClassName}`}>
        <label
          className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
          htmlFor={`${prefix}-city`}
        >
          City{" "}
          {showOptionalLabels && (
            <span className="[color:#91a2a5] [font-weight:400]">
              (optional)
            </span>
          )}
        </label>
        <input
          className={`focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] ${cityControlSize} [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]`}
          id={`${prefix}-city`}
          name="city"
          type="text"
          maxLength={100}
          autoComplete="address-level2"
          value={values.city}
          onChange={onChange}
          aria-invalid={Boolean(errors.city)}
        />
        {errors.city && (
          <span className="field-error [color:#ffaaaa] [font-size:14px] leading-normal">
            {errors.city}
          </span>
        )}
      </FormField>
      {showBio && (
        <FormField className={fieldClassName}>
          <label
            className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
            htmlFor={`${prefix}-description`}
          >
            Bio{" "}
            {showOptionalLabels && (
              <span className="[color:#91a2a5] [font-weight:400]">
                (optional)
              </span>
            )}
          </label>
          <textarea
            className={`focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:92px] [padding:12px_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease] [resize:none] [overflow-y:hidden] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${compact ? "[height:88px]" : ""}`}
            ref={bioRef}
            id={`${prefix}-description`}
            name="description"
            maxLength={2000}
            rows={3}
            value={values.description}
            onChange={onChange}
            aria-invalid={Boolean(errors.description)}
          />
          {errors.description && (
            <span className="field-error [color:#ffaaaa] [font-size:14px] leading-normal">
              {errors.description}
            </span>
          )}
        </FormField>
      )}
    </>
  );
}

export function ProfileOnboardingDialog({
  open,
  userName,
  values,
  onChange,
  errors,
  message,
  isSubmitting,
  onSubmit,
  onSkip,
}) {
  const dialogRef = useRef(null);
  const firstName = userName?.trim().split(/\s+/)[0] || "there";

  useDialogA11y(dialogRef, {
    open,
    onClose: () => {
      if (!isSubmitting) onSkip();
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center overflow-y-auto bg-[rgb(5_9_7_/_72%)] p-4 backdrop-blur-[2px] max-[600px]:items-stretch max-[600px]:p-0">
      <section
        ref={dialogRef}
        className="relative flex max-h-[min(90dvh,_860px)] w-[min(100%,_680px)] flex-col overflow-hidden rounded-2xl border border-[#303a3e] bg-[#151c18] shadow-[0_24px_72px_rgb(0_0_0_/_36%)] max-[600px]:min-h-dvh max-[600px]:max-h-dvh max-[600px]:rounded-none max-[600px]:border-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-onboarding-title"
        aria-describedby="profile-onboarding-description"
      >
        <ModalCloseButton
          className="absolute right-4 top-3 z-10 size-9 rounded-lg border-0 text-xl"
          label="Skip profile setup"
          onClick={onSkip}
          disabled={isSubmitting}
        >
          <svg
            className="size-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </ModalCloseButton>

        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={onSubmit}
          noValidate
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-7 sm:py-7">
            <div className="mb-4 flex items-center gap-3 pr-11">
              <span
                className="grid size-11 flex-none place-items-center rounded-full border border-[#28634f] bg-[#18231c] text-base font-semibold text-[#58ce87]"
                aria-hidden="true"
              >
                {firstName.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0">
                <h2
                  className="m-0 text-xl font-semibold leading-tight text-ink sm:text-2xl"
                  id="profile-onboarding-title"
                >
                  Welcome, {firstName}
                </h2>
                <p
                  className="mb-0 mt-1 text-sm leading-relaxed text-[#aebabb]"
                  id="profile-onboarding-description"
                >
                  Add a few details so collaborators can find you
                </p>
              </div>
            </div>

            <OptionalProfileFields
              values={values}
              onChange={onChange}
              errors={errors}
              prefix="profile-details"
              showOptionalLabels={false}
              skillsAsTags
              experienceAsChips
              showBio={false}
            />
            {message && (
              <p className="mb-0 mt-2 text-sm text-[#ffaaaa]" role="alert">
                {message}
              </p>
            )}
          </div>

          <footer className="flex flex-none flex-col-reverse gap-2 border-t border-[#252d31] bg-[#151c18] px-5 py-3 sm:flex-row sm:items-center sm:justify-end sm:px-7">
            <button
              className="min-h-11 cursor-pointer rounded-xl border border-transparent px-4 text-sm font-medium text-[#aebabb] transition-colors hover:enabled:text-ink focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
              type="button"
              onClick={onSkip}
              disabled={isSubmitting}
            >
              Skip for now
            </button>
            <Button
              className="sm:!w-auto sm:min-w-44"
              variant="primary"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Saving..." : "Save and continue"}
            </Button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function DeveloperCard({ developer }) {
  const role = getProfileRoleLabel(developer.primaryRole, developer.customRole);
  const experience = developer.experience
    ? developer.experience[0] + developer.experience.slice(1).toLowerCase()
    : null;
  return (
    <a
      className="developer-card relative flex min-w-0 flex-col px-5 py-5 text-inherit no-underline transition-colors hover:bg-[#101512] focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2 after:absolute after:bottom-0 after:left-5 after:h-px after:w-[min(72ch,calc(100%-40px))] after:bg-[#252d31] after:content-[''] last:after:hidden max-[760px]:px-4 max-[760px]:py-4 max-[760px]:after:left-4 max-[760px]:after:w-[min(72ch,calc(100%-32px))]"
      href={`/profile/${encodeURIComponent(developer.username)}`}
      aria-label={`View ${developer.name}'s profile`}
    >
      <header className="developer-card-header [display:flex] [min-width:0] [align-items:center] [gap:12px]">
        <div
          className="developer-card-avatar [display:grid] [width:44px] [height:44px] [flex:0_0_auto] [place-items:center] [border:1px_solid_#28634f] [border-radius:50%] [background:#18231C] [color:#58CE87] [font-weight:600]"
          aria-hidden="true"
        >
          {developer.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="developer-card-identity min-w-0">
          <h2 className="m-0 mb-1 overflow-hidden text-ellipsis whitespace-nowrap text-base font-semibold text-ink">
            {developer.name}
          </h2>
          <p className="m-0 flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
            <span>@{developer.username}</span>
            {role && (
              <>
                <span aria-hidden="true">·</span>
                <span>{role}</span>
              </>
            )}
            {developer.city && (
              <>
                <span aria-hidden="true">·</span>
                <span>{developer.city}</span>
              </>
            )}
            {experience && (
              <>
                <span aria-hidden="true">·</span>
                <span>{experience}</span>
              </>
            )}
          </p>
        </div>
      </header>
      {developer.description && (
        <p className="developer-card-bio [display:-webkit-box] [max-width:72ch] [overflow:hidden] [margin:10px_0_0] [color:#d9e1e2] [font-size:15px] [font-weight:400] [line-height:1.6] [overflow-wrap:anywhere] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
          {developer.description}
        </p>
      )}
      {developer.skills.length > 0 && (
        <ul
          className="developer-card-skills [display:flex] [flex-wrap:wrap] [gap:7px] [margin:12px_0_0] [padding:0] [list-style:none]"
          aria-label={`${developer.name}'s skills`}
        >
          {developer.skills.map((skill) => (
            <li
              className="[padding:5px_9px] [border:1px_solid_#303a3e] [border-radius:999px] [background:#1b2428] [color:#c0cece] [font-size:12px]"
              key={skill}
            >
              {skill}
            </li>
          ))}
        </ul>
      )}
    </a>
  );
}

export { DeveloperCard, OptionalProfileFields };
