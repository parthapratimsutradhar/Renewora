export function resolveCategoryName(categories, value) {
  if (!value) return "";
  return categories.find((category) => category.id === value || category.name === value)?.name ?? "";
}
