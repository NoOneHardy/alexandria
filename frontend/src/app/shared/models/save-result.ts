/** How a save ended for the form that sent it: the page says why nothing was saved, while a taken Title belongs on the form's Title field. */
export type SaveResult = 'saved' | 'title-taken' | 'not-saved'
