export interface ActionState {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<string, string[]>>;
  /** Changes on every success so effects can tell two identical results apart. */
  at?: number;
}
export const idle: ActionState = { status: "idle" };
