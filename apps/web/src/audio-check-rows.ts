/**
 * Rows of the audio check rendered at once, and added in each idle moment after (#402, #406). A course has
 * a thousand clips and more: rendering every row before the first appeared took seconds, and grew with the
 * course. Its own module so the e2e specs can read it without loading the page's components.
 */
export const ROWS_AT_ONCE = 60;
