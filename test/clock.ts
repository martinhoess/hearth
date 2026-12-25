/** Stellt die Uhr der Seite, sie läuft von dort weiter. Sonst hinge die Prüfung am Wochentag und jedes Foto sähe anders aus. */
export function set_clock(start: Date) {
  const Real = Date, shift = +start - Real.now();
  (window as any).Date = class extends Real { constructor(...a: any[]) { super(...((a.length ? a : [Real.now() + shift]) as [number])); } static override now() { return Real.now() + shift; } };
}
