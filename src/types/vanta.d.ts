declare module 'vanta/dist/vanta.*' {
  type VantaInstance = { setOptions?: (o: any) => void; resize?: () => void; destroy?: () => void };
  const init: (opts: any) => VantaInstance;
  export default init;
}

