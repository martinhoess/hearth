/** Wege im Pop-up als Stapel: „room/office“ → „device/fan.office“, dazu die bekannten Seiten wie „page/week“. Rein, ohne DOM. */
export function next_stack(stack: string[], hash: string, pages: string[] = []): string[] {
  const path = decodeURIComponent(hash.replace(/^#/, ""));
  if (!/^(room|device|battery|camera)[/]./.test(path) && !pages.some((p) => path === "page/" + p)) return [];
  const i = stack.lastIndexOf(path);
  return i >= 0 ? stack.slice(0, i + 1) : [path];
}
