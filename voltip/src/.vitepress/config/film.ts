/**
 * The home page's film (`home.film`) names files of `src/public/media/`, which are added here, not
 * in voltip, and may come later than the words. The build looks for them: without the film itself
 * the page has no film band and no link to it, without the upright cut a phone gets the wide one,
 * and without a poster the player shows the site's own picture of the keyboard. Every file that is
 * missing is named in the build's log.
 */
import { isV3, type Film } from '../theme/data/home-schema';

export function keepExistingFilm(page: string, home: unknown, exists: (path: string) => boolean, warn: (message: string) => void = console.warn): void {
  if (!isV3(home) || !home.film) return;
  const missing: string[] = [];
  const there = (path: string | undefined): path is string => {
    if (path === undefined || exists(path)) return path !== undefined;
    missing.push(path);
    return false;
  };
  const { poster, portrait, ...film } = home.film;
  if (there(film.src)) {
    const kept: Film = film;
    if (there(poster)) kept.poster = poster;
    if (portrait && there(portrait.src)) {
      kept.portrait = { src: portrait.src };
      if (there(portrait.poster)) kept.portrait.poster = portrait.poster;
    }
    home.film = kept;
  } else {
    delete home.film;
  }
  if (missing.length > 0) warn(`${page}: the film's files are not all in src/public yet: ${missing.join(', ')}`);
}
