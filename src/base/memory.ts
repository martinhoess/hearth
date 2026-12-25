/** Was eine Seite beim Zurückgehen noch wissen soll. Beim Schließen des Pop-ups ist es vergessen. */
const blank = { query: "", all_batteries: false };
export const memory = { ...blank };
export const forget = () => { Object.assign(memory, blank); };
