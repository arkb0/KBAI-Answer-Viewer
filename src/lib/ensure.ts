/**
 * Small guard used while validating user-supplied JSON and the bundled rubric.
 * It throws with a human-readable message instead of letting bad data reach the UI.
 */
export function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}
