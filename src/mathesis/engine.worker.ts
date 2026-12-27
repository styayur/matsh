import {compute} from './compute';
self.postMessage('ready');
self.onmessage=({data})=>self.postMessage(compute(data));
