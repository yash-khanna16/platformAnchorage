// True in the version to try out, see preview/.
declare const PREVIEW: boolean;
declare module "*.svg" {
  const text: string;
  export default text;
}
declare module "*.css" {
  const text: string;
  export default text;
}
