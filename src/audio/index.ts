/** Public face of the audio system. Everything is synthesised; there are no audio files. */
export type { AudioConditions, TerrainUnderfoot } from './conditions';
export type { AudioVolumes } from './mixer';
export { createAudioDirector, type AudioDirector, type AudioDirectorOptions } from './director';
