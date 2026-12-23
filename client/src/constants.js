export const experienceOptions = [
  ["BEGINNER", "Beginner"],
  ["JUNIOR", "Junior"],
  ["INTERMEDIATE", "Intermediate"],
  ["SENIOR", "Senior"],
];

export const profileRoleOptions = [
  ["FRONTEND_DEVELOPER", "Frontend developer"],
  ["BACKEND_DEVELOPER", "Backend developer"],
  ["FULL_STACK_DEVELOPER", "Full-stack developer"],
  ["MOBILE_DEVELOPER", "Mobile developer"],
  ["WEB_DEVELOPER", "Web developer"],
  ["DATA_AI", "Data / AI"],
  ["UI_UX_DESIGNER", "UI/UX designer"],
  ["OTHER", "Other"],
];

export function getProfileRoleLabel(primaryRole, customRole) {
  if (primaryRole === "OTHER") return customRole || "Other";
  return profileRoleOptions.find(([value]) => value === primaryRole)?.[1] ?? "";
}

export const opportunityCategoryOptions = [
  ["WEB", "Web"],
  ["MOBILE", "Mobile"],
  ["DESKTOP", "Desktop"],
  ["DATA_AI", "Data/AI"],
  ["GAMES", "Games"],
  ["DEVELOPER_TOOLS_OPEN_SOURCE", "Dev Tools"],
  ["HARDWARE_IOT", "Hardware/IoT"],
  ["OTHER", "Other"],
];

export const emptyProfileFields = {
  primaryRole: "",
  customRole: "",
  city: "",
  experience: "",
  skills: "",
  description: "",
};
export const emptyOpportunityForm = {
  description: "",
  categories: [],
  skillsSought: [],
  experienceSought: "",
  city: "",
};
