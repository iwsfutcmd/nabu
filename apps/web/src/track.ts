/**
 * The course on the learner's track (ADR 0161): the path, sessions and the word list read the
 * track's units in its order. One object per load and track, so a session's grader keeps its course
 * across renders.
 */
import { MAIN_TRACK } from "@nabu/core/learner";
import { onTrack, type CourseView } from "@nabu/core/lesson";
import type { LoadedCourse } from "@nabu/ui/player";

const views = new WeakMap<LoadedCourse, Map<string, LoadedCourse>>();

export const onLearnersTrack = (loaded: LoadedCourse, track: string): LoadedCourse => {
  const course = onTrack(loaded.course, track);
  if (course === loaded.course) return loaded;
  let byTrack = views.get(loaded);
  if (byTrack === undefined) {
    byTrack = new Map();
    views.set(loaded, byTrack);
  }
  const known = byTrack.get(track);
  if (known !== undefined) return known;
  const view = { ...loaded, course };
  byTrack.set(track, view);
  return view;
};

/** The track a node is on (ADR 0161): `main`, a track's id, or undefined for a node the course does not have. */
export const trackOfNode = (course: CourseView, node: string): string | undefined => {
  const unit = (course.allUnits ?? course.units).find((u) => u.nodes.some((n) => n.id === node));
  return unit === undefined ? undefined : (unit.track ?? MAIN_TRACK);
};
