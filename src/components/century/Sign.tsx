/** The sign on the button of a film. */
export const Sign = ({ word }: { word: 'Play' | 'Pause' | 'Again' }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true">{word === 'Pause' ? <path d="M2 1h3v10H2zM7 1h3v10H7z" /> : word === 'Play' ? <path d="M2 .5 11 6 2 11.5z" /> : <path d="M6 1.2a4.8 4.8 0 1 0 4.8 4.8H9.3A3.3 3.3 0 1 1 6 2.7v1.9L9.4 2 6-.6z" />}</svg>
)
