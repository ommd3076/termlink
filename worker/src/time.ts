/** Current time as UNIX seconds, the unit used by every timestamp column. */
export function nowSeconds(): number {
  return Math.floor(Date.now() / 1000);
}
