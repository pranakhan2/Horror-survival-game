/**
 * What the log says of an omen, when it says anything. Plain and particular, and it never
 * explains. The unreal ones can be told apart afterwards: they could not have been so.
 */
import type { OmenKind } from '../events';

export const OMEN_LINES: Readonly<Record<OmenKind, readonly string[]>> = {
  figure_in_fog: [
    'Someone was standing out there. You looked down at your feet, and then there was only the fog.',
    'A man, you thought, facing this way. It might have been a post.',
    'There was a person at the edge of the fog, quite still, with their arms at their sides.',
    'You raised a hand to whoever it was. They did not raise one back.',
  ],
  crossing: [
    'Something low and quick crossed the road ahead of you.',
    'Something went over the road in three strides. It was not a dog.',
    'It was across the road before you had properly seen it, and it did not look round.',
    'Something ran across, bent nearly double. The fog on the far side is still moving.',
  ],
  watcher_at_window: [
    'There was a face at the window. The curtain has not moved.',
    'Somebody was watching from the house. When you looked straight at the glass there was only the room.',
    'A pale face, close against the pane. There was no breath on the glass.',
  ],
  shape_in_water: [
    'Something long went by under the surface, in no hurry.',
    'The water rose a little and settled, as it does behind a boat. There was no boat.',
    'A shadow kept pace with you for a moment below the water, and then went deeper.',
  ],
  birds_rise: [
    'The birds all went up at once. You had not made a sound.',
    'Every bird in the place took wing together, and not one of them called.',
    'The birds went up, and flew inland.',
  ],
  lamps_flicker: [
    'The street lamps dipped, all of them, and came back.',
    'The lamps went down to a red thread, one breath, and recovered.',
    'The light failed along the road from the far end to this one, and then was as before.',
  ],
  door_slams: [
    'A door slammed. There is no wind.',
    'A door shut hard, close by, in a house with nobody in it.',
    'Someone has closed a door. You wait, but nobody opens it again.',
  ],
  distant_cry: [
    'A gull, a long way off. It went on rather longer than a gull does.',
    'Somebody called out, far away, twice. It was not a word.',
  ],
  bell_tolls: [
    'The church bell struck once. You waited for the second stroke.',
    'One stroke of the church bell. It is not the hour, nor the half.',
    'The bell rang, once, as a bell does when somebody has let go of the rope.',
  ],
  footsteps_behind: [
    'You stopped. The footsteps behind you stopped one pace later.',
    'You had taken the other footsteps for an echo.',
    'Somebody had been walking in time with you. They have stopped as well.',
  ],
  whisper_close: [],
};

/** Seen only when the mind is going: the uncle, whose funeral the player came for. */
export const UNCLE_LINES: readonly string[] = [
  'Your uncle was standing there with his hat in his hands. You had come for his funeral.',
  'It was your uncle. The fog had made everything wet, and he was quite dry.',
  'Your uncle nodded to you, as one does to family. He threw no shadow, and nor for a moment did you.',
  'Your uncle was there, in the clothes they buried him in, waiting for you to finish.',
];
