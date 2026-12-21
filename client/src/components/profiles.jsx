import { useLayoutEffect, useRef, useState } from "react";
import { FormField } from "./ui.jsx";
import { experienceOptions } from "../constants.js";
import { SKILL_CATALOG } from "../skillCatalog.js";

function ProfileSkillsField({ values, onChange, error, prefix }) {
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
    if (!skills.some((existing) => existing.toLowerCase() === normalized.toLowerCase())) {
      updateSkills([...skills, normalized]);
    }
    setDraft("");
    setShowSuggestions(false);
  }

  return (
    <FormField className="[position:relative]">
      <label
        className="[color:#d9e1e2] [font-size:14px] [font-weight:600]"
        htmlFor={`${prefix}-skills`}
      >
        Skills <span className="[color:#91a2a5] [font-weight:400]">(optional)</span>
      </label>
      <div className="[position:relative] [min-width:0]">
        <input
          className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]"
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
        className="[margin:0] [color:#91a2a5] [font-size:12px] [line-height:1.4]"
        id={`${prefix}-skills-help`}
      >
        Press Enter to add a skill.
      </p>
      {skills.length > 0 && (
        <ul
          className="opportunity-skill-tags [&_li]:inline-flex [&_li]:min-h-8 [&_li]:items-center [&_li]:gap-2 [&_li]:rounded-full [&_li]:border [&_li]:border-[#28634f] [&_li]:bg-[#18231C] [&_li]:px-3 [&_li]:text-[13px] [&_li]:text-[#58CE87] [&_button]:rounded-full [&_button]:border-0 [&_button]:bg-transparent [&_button]:px-1 [&_button]:text-[#91a2a5] [&_button]:hover:text-white [display:flex] [flex-wrap:wrap] [gap:8px] [margin:4px_0_0] [padding:0] [list-style:none]"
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
          className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]"
          id={`${prefix}-skills-error`}
        >
          {error}
        </span>
      )}
    </FormField>
  );
}

function ProfileExperienceField({ values, onChange, error, prefix }) {
  return (
    <fieldset
      className="[min-width:0] [margin:0_0_18px] [padding:0] [border:0]"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${prefix}-experience-error` : undefined}
    >
      <legend className="[margin-bottom:8px] [color:#d9e1e2] [font-size:14px] [font-weight:600]">
        Experience
      </legend>
      <div className="[display:flex] [flex-wrap:wrap] [gap:4px]">
        {experienceOptions.map(([value, label]) => (
          <label
            className="[&:has(input:checked)]:border-[#28634f] [&:has(input:checked)]:bg-[#18231C] [&:has(input:checked)]:text-[#58CE87] [display:inline-flex] [height:40px] [min-height:40px] [align-items:center] [padding:0_8px] [border:1px_solid_#303a3e] [border-radius:999px] [background:#141A16] [color:#c7d2d3] [cursor:pointer] [font-size:13px] focus-within:[outline:2px_solid_#48C97B] focus-within:[outline-offset:2px]"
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
          className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]"
          id={`${prefix}-experience-error`}
        >
          {error}
        </span>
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
}) {
  const bioRef = useRef(null);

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
      <FormField className="[align-content:start]">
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
          className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [height:40px] [min-height:40px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]"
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
          <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
            {errors.city}
          </span>
        )}
      </FormField>
      {experienceAsChips ? (
        <ProfileExperienceField
          values={values}
          onChange={onChange}
          error={errors.experience}
          prefix={prefix}
        />
      ) : (
      <FormField>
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
          className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease] [height:48px] [padding:0_40px_0_14px] [appearance:none] [background-color:#141A16] [background-image:url(data:image/svg+xml,%3Csvg_xmlns='http://www.w3.org/2000/svg'_width='16'_height='16'_viewBox='0_0_16_16'_fill='none'%3E%3Cpath_d='m4_6_4_4_4-4'_stroke='%2391a2a5'_stroke-width='1.5'_stroke-linecap='round'_stroke-linejoin='round'/%3E%3C/svg%3E)] [background-position:right_14px_center] [background-repeat:no-repeat] [cursor:pointer] [line-height:1.2]"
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
          <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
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
        />
      ) : (
      <FormField>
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
          className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:48px] [padding:0_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease]"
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
          <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
            {errors.skills}
          </span>
        )}
      </FormField>
      )}
      <FormField>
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
          className="focus:[border-color:#48C97B] focus:[box-shadow:0_0_0_3px_rgb(72_201_123_/_15%)] [width:100%] [min-height:92px] [padding:12px_14px] [border:1px_solid_#303a3e] [border-radius:12px] [outline:none] [background:#141A16] [color:#f4f7f7] [transition:border-color_120ms_ease,_box-shadow_120ms_ease] [resize:none] [overflow-y:hidden] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
          <span className="field-error [color:#ffaaaa] [font-size:13px] [line-height:1.45]">
            {errors.description}
          </span>
        )}
      </FormField>
    </>
  );
}

function DeveloperCard({ developer }) {
  const experience = developer.experience
    ? developer.experience[0] + developer.experience.slice(1).toLowerCase()
    : null;
  const hasProfileDetails = Boolean(
    developer.city ||
      experience ||
      developer.description ||
      developer.skills.length,
  );
  const cardClassName = hasProfileDetails ? "" : "[align-self:flex-start]";
  const linkClassName = hasProfileDetails ? "[margin-top:auto]" : "";

  return (
    <article
      className={`developer-card [display:flex] [min-width:0] [flex-direction:column] [padding:18px] [border:1px_solid_#252d31] [border-radius:16px] [background:#151C18] ${cardClassName}`}
    >
      <header className="developer-card-header [display:flex] [min-width:0] [align-items:center] [gap:12px]">
        <div
          className="developer-card-avatar [display:grid] [width:44px] [height:44px] [flex:0_0_auto] [place-items:center] [border:1px_solid_#28634f] [border-radius:50%] [background:#18231C] [color:#58CE87] [font-weight:700]"
          aria-hidden="true"
        >
          {developer.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="developer-card-identity [min-width:0]">
          <h2 className="[overflow:hidden] [margin:0_0_3px] [color:#edf3f4] [font-size:16px] [text-overflow:ellipsis] [white-space:nowrap]">
            {developer.name}
          </h2>
          <span className="[color:#91a2a5] [font-size:13px]">
            @{developer.username}
          </span>
        </div>
      </header>
      {(developer.city || experience) && (
        <p className="developer-card-details [display:flex] [flex-wrap:wrap] [gap:8px] [margin:16px_0_0] [color:#91a2a5] [font-size:13px]">
          {developer.city && <span>{developer.city}</span>}
          {developer.city && experience && <span aria-hidden="true">·</span>}
          {experience && <span>{experience}</span>}
        </p>
      )}
      {developer.description && (
        <p className="developer-card-bio [display:-webkit-box] [overflow:hidden] [margin:14px_0_0] [color:#d9e1e2] [line-height:1.55] [overflow-wrap:anywhere] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">
          {developer.description}
        </p>
      )}
      {developer.skills.length > 0 && (
        <ul
          className="developer-card-skills [display:flex] [flex-wrap:wrap] [gap:7px] [margin:15px_0_0] [padding:0] [list-style:none]"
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
      {!hasProfileDetails && (
        <p className="developer-card-empty [margin:16px_0_0] [color:#91a2a5] [font-size:13px] [line-height:1.5]">
          Profile details haven’t been added yet.
        </p>
      )}
      <a
        className={`developer-card-link [align-self:flex-start] [padding-top:18px] [color:#58CE87] [font-size:13px] [font-weight:650] [text-decoration:none] hover:[color:#9af1d0] hover:[text-decoration:underline] ${linkClassName}`}
        href={`/profile/${encodeURIComponent(developer.username)}`}
      >
        View profile
      </a>
    </article>
  );
}

export { DeveloperCard, OptionalProfileFields };
