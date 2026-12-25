export const kartingResources = {
  fr: {
    calibration: {
      sectionLabel: 'Calage télémétrie',
      effectiveOffset: 'Décalage effectif',
      automaticOffset: (seconds: number) =>
        `Décalage automatique : ${seconds.toFixed(1).replace('.', ',')} s`,
      alignTarget: 'Aligner la télémétrie sur',
      start: 'Début GPX / CSV',
      end: 'Fin GPX / CSV',
      alignStart: 'Aligner le début',
      alignEnd: 'Aligner la fin',
      unavailable: '—',
      adjustOffset: (delta: number) =>
        `Ajuster le décalage de ${delta > 0 ? '+' : ''}${delta} seconde${Math.abs(delta) === 1 ? '' : 's'}`,
    },
  },
} as const;
