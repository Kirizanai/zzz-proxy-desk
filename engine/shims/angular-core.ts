// Minimal stand-ins so the upstream Angular services run outside Angular.
export function Injectable(_opts?: any) { return (target: any) => target; }
export function Inject(_token?: any) { return (_t: any, _k: any, _i?: any) => {}; }
export const PLATFORM_ID = 'PLATFORM_ID';
