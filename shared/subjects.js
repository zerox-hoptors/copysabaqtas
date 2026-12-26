// A teacher often teaches several subjects. They are kept in one text field, separated by commas, so old profiles stay valid.
export const MAX_SUBJECTS = 4;
export const splitSubjects = v => [...new Set(String(v ?? '').split(',').map(x => x.trim().slice(0, 60)).filter(Boolean))].slice(0, MAX_SUBJECTS);
export const joinSubjects = v => splitSubjects(v).join(', ');
