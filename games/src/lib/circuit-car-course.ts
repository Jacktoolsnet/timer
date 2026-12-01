import {NEON_CIRCUIT} from './circuit-course.ts';
import {SPEEDWAY_COURSE} from './speedway-course.ts';
/** Keep per-car simulation snapshots plain/cloneable. Course functions live in
 * the immutable registry, never inside mutable car or recovery snapshots. */
export const carCourse=(car:{courseId?:string})=>car.courseId==='jacktools-speedway'?SPEEDWAY_COURSE:NEON_CIRCUIT;
