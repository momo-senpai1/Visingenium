/** Ask the pane with this id to open (e.g. the inspector, when a warning in the header is clicked). */
export const PANE_SHOW_EVENT = 'ts-pane-show';
export const showPane = (id: string) => window.dispatchEvent(new CustomEvent(PANE_SHOW_EVENT, { detail: id }));
