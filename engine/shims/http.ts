import { from, Observable } from 'rxjs';
// Every upstream `http.get('assets/...')` goes through a loader set by the host
// (fs in Node/Electron main, fetch in the renderer).
export type Loader = (path: string) => Promise<any>;
let loader: Loader = async () => { throw new Error('ZZZ engine: no data loader set'); };
export function setLoader(l: Loader) { loader = l; }
export class HttpClient {
  // Each engine instance keeps its own loader, so a test-load of new data can't affect the live one.
  constructor(private own?: Loader) {}
  get<T = any>(url: string): Observable<T> {
    const clean = url.split('?')[0].replace(/^\/+/, '');
    return from((this.own || loader)(clean)) as Observable<T>;
  }
}
