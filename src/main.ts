/** Starts the game in the page. */
import { App } from './app/app';
import { createErrorScreen } from './ui/screens/error';
import './ui/styles/index.css';

const sceneRoot = document.getElementById('scene')!;
const interfaceRoot = document.getElementById('interface')!;

// Safari shows pressed states only on pages that listen for touches.
document.addEventListener('touchstart', () => undefined, { passive: true });
// A pinch that starts on a button or panel would otherwise zoom the whole page.
document.addEventListener('gesturestart', (event) => event.preventDefault());

if (canDrawIn3D()) {
  new App(sceneRoot, interfaceRoot).showTitle();
} else {
  interfaceRoot.replaceChildren(createErrorScreen('Too dark to see',
    'This game draws its island with WebGL 2, which this browser does not offer or has switched off. A current version of Safari, Chrome, Edge or Firefox should show it.'));
}

function canDrawIn3D(): boolean {
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context !== null;
}
